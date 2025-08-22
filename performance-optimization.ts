// 前端性能优化工具集

// 1. 性能监控系统
class PerformanceMonitor {
  private metrics: Map<string, number[]> = new Map();
  private observer: PerformanceObserver | null = null;

  constructor() {
    this.initializeObservers();
    this.measureWebVitals();
  }

  // 初始化性能观察器
  private initializeObservers() {
    if ('PerformanceObserver' in window) {
      // 监控长任务
      this.observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.entryType === 'longtask') {
            this.recordMetric('longTask', entry.duration);
          }
          
          if (entry.entryType === 'navigation') {
            const navigation = entry as PerformanceNavigationTiming;
            this.recordMetric('domContentLoaded', navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart);
            this.recordMetric('loadComplete', navigation.loadEventEnd - navigation.loadEventStart);
          }
        }
      });

      this.observer.observe({ 
        entryTypes: ['longtask', 'navigation', 'resource', 'paint'] 
      });
    }
  }

  // 测量 Web Vitals
  private measureWebVitals() {
    // FCP (First Contentful Paint)
    this.measureFCP();
    
    // LCP (Largest Contentful Paint)
    this.measureLCP();
    
    // CLS (Cumulative Layout Shift)
    this.measureCLS();
    
    // FID (First Input Delay) - 需要用户交互
    this.measureFID();
  }

  private measureFCP() {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === 'first-contentful-paint') {
          this.recordMetric('FCP', entry.startTime);
        }
      }
    });
    observer.observe({ entryTypes: ['paint'] });
  }

  private measureLCP() {
    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      this.recordMetric('LCP', lastEntry.startTime);
    });
    observer.observe({ entryTypes: ['largest-contentful-paint'] });
  }

  private measureCLS() {
    let clsValue = 0;
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) {
          clsValue += entry.value;
        }
      }
      this.recordMetric('CLS', clsValue);
    });
    observer.observe({ entryTypes: ['layout-shift'] });
  }

  private measureFID() {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        this.recordMetric('FID', entry.processingStart - entry.startTime);
      }
    });
    observer.observe({ entryTypes: ['first-input'] });
  }

  // 记录自定义性能指标
  public measureCustom(name: string, fn: () => Promise<any> | any) {
    const start = performance.now();
    
    const result = fn();
    
    if (result instanceof Promise) {
      return result.finally(() => {
        this.recordMetric(name, performance.now() - start);
      });
    } else {
      this.recordMetric(name, performance.now() - start);
      return result;
    }
  }

  private recordMetric(name: string, value: number) {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    this.metrics.get(name)!.push(value);
    
    // 发送到监控服务
    this.sendToAnalytics(name, value);
  }

  private sendToAnalytics(name: string, value: number) {
    // 防抖发送，避免频繁请求
    if ('requestIdleCallback' in window) {
      requestIdleCallback(() => {
        navigator.sendBeacon('/api/analytics', JSON.stringify({
          metric: name,
          value,
          timestamp: Date.now(),
          url: location.href,
          userAgent: navigator.userAgent
        }));
      });
    }
  }

  // 获取性能报告
  public getReport() {
    const report: Record<string, any> = {};
    
    for (const [name, values] of this.metrics) {
      report[name] = {
        count: values.length,
        avg: values.reduce((a, b) => a + b, 0) / values.length,
        min: Math.min(...values),
        max: Math.max(...values),
        p95: this.percentile(values, 95),
        p99: this.percentile(values, 99)
      };
    }
    
    return report;
  }

  private percentile(values: number[], p: number): number {
    const sorted = values.slice().sort((a, b) => a - b);
    const index = Math.ceil((p / 100) * sorted.length) - 1;
    return sorted[index];
  }
}

// 2. 资源预加载和懒加载
class ResourceOptimizer {
  private preloadedResources = new Set<string>();
  private imageCache = new Map<string, HTMLImageElement>();
  
  // 关键资源预加载
  public preloadCriticalResources(resources: Array<{url: string, type: 'script' | 'style' | 'font' | 'image'}>) {
    resources.forEach(({ url, type }) => {
      if (this.preloadedResources.has(url)) return;
      
      const link = document.createElement('link');
      link.rel = 'preload';
      link.href = url;
      
      switch (type) {
        case 'script':
          link.as = 'script';
          break;
        case 'style':
          link.as = 'style';
          break;
        case 'font':
          link.as = 'font';
          link.crossOrigin = 'anonymous';
          break;
        case 'image':
          link.as = 'image';
          break;
      }
      
      document.head.appendChild(link);
      this.preloadedResources.add(url);
    });
  }

  // 图片懒加载
  public setupImageLazyLoading() {
    if ('IntersectionObserver' in window) {
      const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const img = entry.target as HTMLImageElement;
            this.loadImage(img);
            observer.unobserve(img);
          }
        });
      }, {
        rootMargin: '50px 0px',
        threshold: 0.01
      });

      // 观察所有带有 data-src 的图片
      document.querySelectorAll('img[data-src]').forEach(img => {
        imageObserver.observe(img);
      });
    }
  }

  private async loadImage(img: HTMLImageElement) {
    const src = img.dataset.src;
    if (!src) return;

    try {
      // 使用缓存
      let image = this.imageCache.get(src);
      if (!image) {
        image = new Image();
        image.src = src;
        await new Promise((resolve, reject) => {
          image!.onload = resolve;
          image!.onerror = reject;
        });
        this.imageCache.set(src, image);
      }

      img.src = src;
      img.classList.add('loaded');
    } catch (error) {
      console.error('Failed to load image:', src, error);
      img.classList.add('error');
    }
  }

  // 模块懒加载
  public async loadModule<T>(moduleFactory: () => Promise<T>): Promise<T> {
    try {
      return await moduleFactory();
    } catch (error) {
      console.error('Failed to load module:', error);
      throw error;
    }
  }
}

// 3. 缓存策略
class CacheManager {
  private cache: Map<string, { data: any; timestamp: number; ttl: number }> = new Map();
  private readonly STORAGE_KEY = 'app_cache';

  constructor() {
    this.loadFromStorage();
    this.setupPeriodicCleanup();
  }

  // 内存缓存
  public set(key: string, data: any, ttl: number = 5 * 60 * 1000) {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
    this.saveToStorage();
  }

  public get(key: string): any | null {
    const item = this.cache.get(key);
    if (!item) return null;

    if (Date.now() - item.timestamp > item.ttl) {
      this.cache.delete(key);
      return null;
    }

    return item.data;
  }

  // HTTP 缓存策略
  public async fetchWithCache(url: string, options: RequestInit = {}, ttl: number = 5 * 60 * 1000) {
    const cacheKey = `fetch_${url}_${JSON.stringify(options)}`;
    
    // 检查缓存
    const cached = this.get(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          ...options.headers,
          'Cache-Control': 'max-age=300', // 5分钟
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      this.set(cacheKey, data, ttl);
      return data;
    } catch (error) {
      console.error('Fetch error:', error);
      throw error;
    }
  }

  // Service Worker 缓存
  public async setupServiceWorkerCache() {
    if ('serviceWorker' in navigator && 'caches' in window) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js');
        console.log('ServiceWorker registered:', registration);
        
        // 更新缓存策略
        this.updateCacheStrategy();
      } catch (error) {
        console.error('ServiceWorker registration failed:', error);
      }
    }
  }

  private updateCacheStrategy() {
    navigator.serviceWorker.ready.then(registration => {
      registration.active?.postMessage({
        type: 'UPDATE_CACHE_STRATEGY',
        strategy: {
          static: 'cache-first',
          api: 'network-first',
          images: 'cache-first'
        }
      });
    });
  }

  private loadFromStorage() {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        this.cache = new Map(Object.entries(data));
      }
    } catch (error) {
      console.error('Failed to load cache from storage:', error);
    }
  }

  private saveToStorage() {
    try {
      const data = Object.fromEntries(this.cache);
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Failed to save cache to storage:', error);
    }
  }

  private setupPeriodicCleanup() {
    setInterval(() => {
      const now = Date.now();
      for (const [key, item] of this.cache) {
        if (now - item.timestamp > item.ttl) {
          this.cache.delete(key);
        }
      }
      this.saveToStorage();
    }, 60000); // 每分钟清理一次
  }
}

// 4. 代码分割和动态导入
class ModuleLoader {
  private loadedModules = new Map<string, Promise<any>>();
  
  // 智能代码分割
  public async loadModuleWithRetry(
    moduleFactory: () => Promise<any>,
    moduleName: string,
    maxRetries: number = 3
  ) {
    if (this.loadedModules.has(moduleName)) {
      return this.loadedModules.get(moduleName);
    }

    const loadPromise = this.retryLoad(moduleFactory, maxRetries);
    this.loadedModules.set(moduleName, loadPromise);
    
    return loadPromise;
  }

  private async retryLoad(moduleFactory: () => Promise<any>, maxRetries: number) {
    let lastError: Error;
    
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await moduleFactory();
      } catch (error) {
        lastError = error as Error;
        
        // 指数退避
        if (i < maxRetries - 1) {
          await this.delay(Math.pow(2, i) * 1000);
        }
      }
    }
    
    throw lastError!;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // 预加载关键模块
  public preloadCriticalModules() {
    const criticalModules = [
      () => import('./components/Header'),
      () => import('./components/Navigation'),
      () => import('./utils/api'),
    ];

    criticalModules.forEach((moduleFactory, index) => {
      // 使用 requestIdleCallback 在空闲时预加载
      if ('requestIdleCallback' in window) {
        requestIdleCallback(() => {
          this.loadModuleWithRetry(moduleFactory, `critical_${index}`);
        });
      }
    });
  }
}

// 5. 渲染优化
class RenderOptimizer {
  private rafId: number | null = null;
  private pendingUpdates: (() => void)[] = [];

  // 批量DOM更新
  public batchDOMUpdates(updates: (() => void)[]) {
    this.pendingUpdates.push(...updates);
    
    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(() => {
        // 使用DocumentFragment减少重排
        const fragment = document.createDocumentFragment();
        
        this.pendingUpdates.forEach(update => {
          try {
            update();
          } catch (error) {
            console.error('DOM update failed:', error);
          }
        });
        
        this.pendingUpdates.length = 0;
        this.rafId = null;
      });
    }
  }

  // 虚拟滚动优化
  public setupVirtualScrolling(
    container: HTMLElement,
    itemHeight: number,
    data: any[],
    renderItem: (item: any, index: number) => HTMLElement
  ) {
    const containerHeight = container.clientHeight;
    const visibleCount = Math.ceil(containerHeight / itemHeight);
    const buffer = 5; // 缓冲区
    
    let startIndex = 0;
    let endIndex = Math.min(visibleCount + buffer, data.length);

    const updateVisibleItems = () => {
      const scrollTop = container.scrollTop;
      const newStartIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
      const newEndIndex = Math.min(
        newStartIndex + visibleCount + buffer * 2,
        data.length
      );

      if (newStartIndex !== startIndex || newEndIndex !== endIndex) {
        startIndex = newStartIndex;
        endIndex = newEndIndex;
        
        this.renderVisibleItems(container, data, startIndex, endIndex, renderItem, itemHeight);
      }
    };

    // 使用节流优化滚动性能
    const throttledUpdate = this.throttle(updateVisibleItems, 16); // 60fps
    container.addEventListener('scroll', throttledUpdate, { passive: true });

    // 初始渲染
    updateVisibleItems();
  }

  private renderVisibleItems(
    container: HTMLElement,
    data: any[],
    startIndex: number,
    endIndex: number,
    renderItem: (item: any, index: number) => HTMLElement,
    itemHeight: number
  ) {
    // 清空容器
    container.innerHTML = '';
    
    // 创建占位符
    const totalHeight = data.length * itemHeight;
    const topSpacer = document.createElement('div');
    topSpacer.style.height = `${startIndex * itemHeight}px`;
    
    const bottomSpacer = document.createElement('div');
    bottomSpacer.style.height = `${(data.length - endIndex) * itemHeight}px`;
    
    container.appendChild(topSpacer);
    
    // 渲染可见项
    for (let i = startIndex; i < endIndex; i++) {
      const item = renderItem(data[i], i);
      container.appendChild(item);
    }
    
    container.appendChild(bottomSpacer);
  }

  private throttle(func: Function, limit: number) {
    let inThrottle: boolean;
    return function(this: any, ...args: any[]) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }
}

// 使用示例和导出
const performanceMonitor = new PerformanceMonitor();
const resourceOptimizer = new ResourceOptimizer();
const cacheManager = new CacheManager();
const moduleLoader = new ModuleLoader();
const renderOptimizer = new RenderOptimizer();

// 全局初始化
function initializePerformanceOptimizations() {
  // 预加载关键资源
  resourceOptimizer.preloadCriticalResources([
    { url: '/fonts/main.woff2', type: 'font' },
    { url: '/css/critical.css', type: 'style' },
    { url: '/js/vendor.js', type: 'script' }
  ]);

  // 设置图片懒加载
  resourceOptimizer.setupImageLazyLoading();
  
  // 预加载关键模块
  moduleLoader.preloadCriticalModules();
  
  // 设置Service Worker缓存
  cacheManager.setupServiceWorkerCache();
}

// 自动初始化
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializePerformanceOptimizations);
} else {
  initializePerformanceOptimizations();
}

export {
  PerformanceMonitor,
  ResourceOptimizer,
  CacheManager,
  ModuleLoader,
  RenderOptimizer,
  initializePerformanceOptimizations
};