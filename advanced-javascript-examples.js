// 高级JavaScript示例 - 现代ES特性和性能优化

// 1. 高级异步编程模式
class AsyncOperationManager {
  constructor() {
    this.pendingOperations = new Map();
    this.maxConcurrency = 5;
  }

  // 并发控制的异步操作
  async executeWithConcurrencyLimit(operations) {
    const semaphore = new Semaphore(this.maxConcurrency);
    
    const results = await Promise.allSettled(
      operations.map(async (operation, index) => {
        await semaphore.acquire();
        try {
          return await operation();
        } finally {
          semaphore.release();
        }
      })
    );
    
    return results;
  }

  // 可取消的异步操作
  async executeWithCancellation(operation, signal) {
    if (signal?.aborted) {
      throw new DOMException('Operation was aborted', 'AbortError');
    }

    return new Promise((resolve, reject) => {
      const abortHandler = () => {
        reject(new DOMException('Operation was aborted', 'AbortError'));
      };

      signal?.addEventListener('abort', abortHandler, { once: true });

      operation()
        .then(resolve)
        .catch(reject)
        .finally(() => {
          signal?.removeEventListener('abort', abortHandler);
        });
    });
  }
}

// 2. 高性能数据结构和算法
class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.cache = new Map();
  }

  get(key) {
    if (this.cache.has(key)) {
      // 将访问的项移到最后（最近使用）
      const value = this.cache.get(key);
      this.cache.delete(key);
      this.cache.set(key, value);
      return value;
    }
    return -1;
  }

  put(key, value) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.capacity) {
      // 删除最久未使用的项（第一个）
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    this.cache.set(key, value);
  }
}

// 3. 现代JavaScript设计模式
class EventEmitter {
  constructor() {
    this.events = new Map();
  }

  on(event, callback) {
    if (!this.events.has(event)) {
      this.events.set(event, new Set());
    }
    this.events.get(event).add(callback);
    
    // 返回取消订阅函数
    return () => this.off(event, callback);
  }

  off(event, callback) {
    const callbacks = this.events.get(event);
    if (callbacks) {
      callbacks.delete(callback);
      if (callbacks.size === 0) {
        this.events.delete(event);
      }
    }
  }

  emit(event, ...args) {
    const callbacks = this.events.get(event);
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(...args);
        } catch (error) {
          console.error(`Error in event handler for ${event}:`, error);
        }
      });
    }
  }

  once(event, callback) {
    const onceWrapper = (...args) => {
      callback(...args);
      this.off(event, onceWrapper);
    };
    return this.on(event, onceWrapper);
  }
}

// 4. 高级函数式编程技巧
const FunctionalUtils = {
  // 函数组合
  pipe: (...fns) => (value) => fns.reduce((acc, fn) => fn(acc), value),
  
  // 柯里化
  curry: (fn) => {
    return function curried(...args) {
      if (args.length >= fn.length) {
        return fn.apply(this, args);
      } else {
        return function(...args2) {
          return curried.apply(this, args.concat(args2));
        };
      }
    };
  },

  // 防抖（带立即执行选项）
  debounce: (func, wait, immediate = false) => {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        timeout = null;
        if (!immediate) func(...args);
      };
      const callNow = immediate && !timeout;
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
      if (callNow) func(...args);
    };
  },

  // 节流
  throttle: (func, limit) => {
    let inThrottle;
    return function(...args) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }
};

// 5. 内存优化和性能监控
class PerformanceMonitor {
  constructor() {
    this.metrics = new Map();
  }

  // 性能测量装饰器
  measure(name) {
    return function(target, propertyKey, descriptor) {
      const originalMethod = descriptor.value;
      
      descriptor.value = async function(...args) {
        const start = performance.now();
        try {
          const result = await originalMethod.apply(this, args);
          return result;
        } finally {
          const end = performance.now();
          console.log(`${name || propertyKey} took ${end - start} milliseconds`);
        }
      };
      
      return descriptor;
    };
  }

  // 内存使用监控
  trackMemoryUsage() {
    if ('memory' in performance) {
      const memory = performance.memory;
      return {
        usedJSHeapSize: memory.usedJSHeapSize,
        totalJSHeapSize: memory.totalJSHeapSize,
        jsHeapSizeLimit: memory.jsHeapSizeLimit
      };
    }
    return null;
  }

  // 长任务监控
  observeLongTasks() {
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          console.warn(`Long task detected: ${entry.duration}ms`);
        }
      });
      observer.observe({ entryTypes: ['longtask'] });
    }
  }
}

// 6. Web Workers 通信封装
class WorkerManager {
  constructor(workerScript) {
    this.worker = new Worker(workerScript);
    this.pendingTasks = new Map();
    this.taskId = 0;
    
    this.worker.onmessage = (event) => {
      const { id, result, error } = event.data;
      const task = this.pendingTasks.get(id);
      
      if (task) {
        this.pendingTasks.delete(id);
        if (error) {
          task.reject(new Error(error));
        } else {
          task.resolve(result);
        }
      }
    };
  }

  async execute(data, transferable = []) {
    return new Promise((resolve, reject) => {
      const id = ++this.taskId;
      this.pendingTasks.set(id, { resolve, reject });
      
      this.worker.postMessage({ id, data }, transferable);
    });
  }

  terminate() {
    this.worker.terminate();
    // 拒绝所有待处理的任务
    this.pendingTasks.forEach(({ reject }) => {
      reject(new Error('Worker terminated'));
    });
    this.pendingTasks.clear();
  }
}

// 7. 现代浏览器API封装
class ModernBrowserAPIs {
  // Intersection Observer 封装
  static createIntersectionObserver(callback, options = {}) {
    const defaultOptions = {
      root: null,
      rootMargin: '0px',
      threshold: 0.1
    };
    
    return new IntersectionObserver(callback, { ...defaultOptions, ...options });
  }

  // Resize Observer 封装
  static observeResize(element, callback) {
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(callback);
      observer.observe(element);
      return () => observer.disconnect();
    }
    
    // 降级方案
    const handleResize = () => callback([{ target: element }]);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }

  // Web Vitals 监控
  static measureWebVitals() {
    // FCP (First Contentful Paint)
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === 'first-contentful-paint') {
          console.log('FCP:', entry.startTime);
        }
      }
    });
    observer.observe({ entryTypes: ['paint'] });
  }
}

// 使用示例
const asyncManager = new AsyncOperationManager();
const cache = new LRUCache(100);
const eventBus = new EventEmitter();
const perfMonitor = new PerformanceMonitor();

// 导出模块
export {
  AsyncOperationManager,
  LRUCache,
  EventEmitter,
  FunctionalUtils,
  PerformanceMonitor,
  WorkerManager,
  ModernBrowserAPIs
};