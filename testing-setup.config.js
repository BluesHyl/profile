// 自动化测试体系配置

// jest.config.js - Jest 单元测试配置
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  
  // 测试文件匹配模式
  testMatch: [
    '**/__tests__/**/*.(test|spec).(ts|tsx|js)',
    '**/*.(test|spec).(ts|tsx|js)'
  ],
  
  // 覆盖率配置
  collectCoverage: true,
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.stories.{ts,tsx}',
    '!src/main.tsx',
    '!src/vite-env.d.ts'
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html', 'json'],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  },

  // 模块解析
  moduleNameMapping: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@components/(.*)$': '<rootDir>/src/components/$1',
    '^@utils/(.*)$': '<rootDir>/src/utils/$1',
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy'
  },

  // 测试环境设置
  setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
  
  // 转换配置
  transform: {
    '^.+\\.(ts|tsx)$': 'ts-jest',
    '^.+\\.(js|jsx)$': 'babel-jest'
  },
  
  // 忽略转换的模块
  transformIgnorePatterns: [
    'node_modules/(?!(lodash-es|@testing-library)/)'
  ],

  // 全局变量
  globals: {
    'ts-jest': {
      tsconfig: 'tsconfig.json'
    }
  },

  // 测试超时
  testTimeout: 10000,
  
  // 并行执行
  maxWorkers: '50%',
  
  // 报告器
  reporters: [
    'default',
    ['jest-junit', {
      outputDirectory: 'test-results',
      outputName: 'junit.xml'
    }],
    ['jest-html-reporters', {
      publicPath: './test-results',
      filename: 'report.html'
    }]
  ]
};

// test-setup.ts - 测试环境设置
import '@testing-library/jest-dom';
import { configure } from '@testing-library/react';
import { server } from './mocks/server';

// 配置测试库
configure({
  testIdAttribute: 'data-testid',
});

// 模拟全局对象
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// 模拟 IntersectionObserver
global.IntersectionObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// 模拟 ResizeObserver
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// MSW 服务器设置
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// 全局错误处理
const originalError = console.error;
beforeAll(() => {
  console.error = (...args) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('Warning: ReactDOM.render is no longer supported')
    ) {
      return;
    }
    originalError.call(console, ...args);
  };
});

afterAll(() => {
  console.error = originalError;
});

// vitest.config.ts - Vitest 配置（更快的替代方案）
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
    
    // 覆盖率配置
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'src/test-setup.ts',
        '**/*.d.ts',
        '**/*.stories.{ts,tsx}',
      ],
      threshold: {
        global: {
          branches: 80,
          functions: 80,
          lines: 80,
          statements: 80
        }
      }
    },
    
    // 并行执行
    pool: 'threads',
    poolOptions: {
      threads: {
        maxThreads: 4,
        minThreads: 1
      }
    }
  },
  
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@components': resolve(__dirname, './src/components'),
      '@utils': resolve(__dirname, './src/utils'),
    }
  }
});

// cypress.config.ts - E2E 测试配置
import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    specPattern: 'cypress/e2e/**/*.cy.{js,jsx,ts,tsx}',
    supportFile: 'cypress/support/e2e.ts',
    
    // 视窗设置
    viewportWidth: 1280,
    viewportHeight: 720,
    
    // 超时设置
    defaultCommandTimeout: 10000,
    requestTimeout: 10000,
    responseTimeout: 10000,
    
    // 重试配置
    retries: {
      runMode: 2,
      openMode: 0
    },
    
    // 视频和截图
    video: true,
    videosFolder: 'cypress/videos',
    screenshotsFolder: 'cypress/screenshots',
    
    // 实验性功能
    experimentalStudio: true,
    
    setupNodeEvents(on, config) {
      // 任务注册
      on('task', {
        log(message) {
          console.log(message);
          return null;
        },
        
        // 数据库操作任务
        'db:seed': () => {
          // 种子数据逻辑
          return null;
        },
        
        'db:clean': () => {
          // 清理数据库逻辑
          return null;
        }
      });
      
      // 代码覆盖率
      require('@cypress/code-coverage/task')(on, config);
      
      return config;
    }
  },
  
  component: {
    devServer: {
      framework: 'react',
      bundler: 'vite',
    },
    specPattern: 'src/**/*.cy.{js,jsx,ts,tsx}',
    supportFile: 'cypress/support/component.ts'
  }
});

// playwright.config.ts - Playwright E2E 配置
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  
  // 并行执行
  fullyParallel: true,
  
  // 失败重试
  retries: process.env.CI ? 2 : 0,
  
  // 工作进程数
  workers: process.env.CI ? 1 : undefined,
  
  // 报告器
  reporter: [
    ['html'],
    ['junit', { outputFile: 'test-results/junit.xml' }],
    ['json', { outputFile: 'test-results/results.json' }]
  ],
  
  use: {
    baseURL: 'http://localhost:3000',
    
    // 追踪
    trace: 'on-first-retry',
    
    // 截图
    screenshot: 'only-on-failure',
    
    // 视频录制
    video: 'retain-on-failure',
    
    // 浏览器上下文
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
  },
  
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    
    // 移动端测试
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
    
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] },
    },
  ],
  
  // 本地开发服务器
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});

// 测试工具类
class TestUtils {
  // 模拟API响应
  static mockApiResponse(url: string, response: any, status: number = 200) {
    return jest.fn().mockResolvedValue({
      ok: status >= 200 && status < 300,
      status,
      json: () => Promise.resolve(response),
      text: () => Promise.resolve(JSON.stringify(response)),
    });
  }

  // 创建测试组件包装器
  static createWrapper(Component: React.ComponentType, props: any = {}) {
    const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
      return (
        <ThemeProvider theme={theme}>
          <Router>
            <QueryClient client={queryClient}>
              {children}
            </QueryClient>
          </Router>
        </ThemeProvider>
      );
    };
    
    return render(<Component {...props} />, { wrapper: AllTheProviders });
  }

  // 等待异步操作
  static async waitForAsyncOperation(fn: () => Promise<any>, timeout: number = 5000) {
    const start = Date.now();
    
    while (Date.now() - start < timeout) {
      try {
        return await fn();
      } catch (error) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
    
    throw new Error(`Async operation timed out after ${timeout}ms`);
  }

  // 模拟用户交互
  static async simulateUserInteraction(element: HTMLElement, action: 'click' | 'type' | 'select', value?: string) {
    const user = userEvent.setup();
    
    switch (action) {
      case 'click':
        await user.click(element);
        break;
      case 'type':
        await user.type(element, value || '');
        break;
      case 'select':
        await user.selectOptions(element, value || '');
        break;
    }
  }

  // 性能测试
  static measureRenderTime(renderFn: () => void): number {
    const start = performance.now();
    renderFn();
    return performance.now() - start;
  }

  // 内存泄漏检测
  static checkMemoryLeaks(componentFactory: () => React.ReactElement) {
    const initialHeap = (performance as any).memory?.usedJSHeapSize || 0;
    
    // 创建并销毁组件多次
    for (let i = 0; i < 100; i++) {
      const { unmount } = render(componentFactory());
      unmount();
    }
    
    // 强制垃圾回收（仅在支持的环境中）
    if (global.gc) {
      global.gc();
    }
    
    const finalHeap = (performance as any).memory?.usedJSHeapSize || 0;
    const leakage = finalHeap - initialHeap;
    
    // 如果内存增长超过阈值，可能存在内存泄漏
    if (leakage > 1024 * 1024) { // 1MB
      console.warn(`Potential memory leak detected: ${leakage} bytes`);
    }
    
    return leakage;
  }
}

// 自定义测试钩子
function useTestHooks() {
  const [renderCount, setRenderCount] = useState(0);
  
  useEffect(() => {
    setRenderCount(prev => prev + 1);
  });
  
  return { renderCount };
}

// 可访问性测试辅助
async function checkAccessibility(container: HTMLElement) {
  const { axe, toHaveNoViolations } = await import('@axe-core/jest');
  expect.extend(toHaveNoViolations);
  
  const results = await axe(container);
  expect(results).toHaveNoViolations();
}

export {
  TestUtils,
  useTestHooks,
  checkAccessibility
};