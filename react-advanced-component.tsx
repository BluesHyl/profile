// React 高级组件示例 - Hooks、性能优化和现代模式
import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useReducer,
  useContext,
  createContext,
  memo,
  forwardRef,
  useImperativeHandle,
  useDeferredValue,
  useTransition,
  useSyncExternalStore,
  useId,
  Suspense,
  startTransition,
  Fragment
} from 'react';

// 1. 高级Context和状态管理
interface AppState {
  user: User | null;
  theme: 'light' | 'dark';
  loading: boolean;
  error: string | null;
}

type AppAction = 
  | { type: 'SET_USER'; payload: User }
  | { type: 'SET_THEME'; payload: 'light' | 'dark' }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null };

const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload, loading: false };
    case 'SET_THEME':
      return { ...state, theme: action.payload };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false };
    default:
      return state;
  }
};

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
} | null>(null);

// 2. 自定义Hooks
function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return context;
}

// 高级数据获取Hook
function useAsyncData<T>(
  fetcher: () => Promise<T>,
  dependencies: React.DependencyList = []
) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);
  const abortControllerRef = useRef<AbortController>();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // 取消之前的请求
      abortControllerRef.current?.abort();
      abortControllerRef.current = new AbortController();
      
      const result = await fetcher();
      setData(result);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err instanceof Error ? err : new Error('Unknown error'));
      }
    } finally {
      setLoading(false);
    }
  }, dependencies);

  useEffect(() => {
    fetchData();
    
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchData]);

  return { data, error, loading, refetch: fetchData };
}

// 防抖Hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// 本地存储Hook
function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((val: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  const setValue = useCallback((value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  }, [key, storedValue]);

  return [storedValue, setValue];
}

// 3. 高性能组件设计
interface VirtualListProps {
  items: any[];
  itemHeight: number;
  containerHeight: number;
  renderItem: (item: any, index: number) => React.ReactNode;
}

const VirtualList = memo<VirtualListProps>(({ 
  items, 
  itemHeight, 
  containerHeight, 
  renderItem 
}) => {
  const [scrollTop, setScrollTop] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // 计算可见范围
  const visibleRange = useMemo(() => {
    const startIndex = Math.floor(scrollTop / itemHeight);
    const endIndex = Math.min(
      startIndex + Math.ceil(containerHeight / itemHeight) + 1,
      items.length
    );
    return { startIndex, endIndex };
  }, [scrollTop, itemHeight, containerHeight, items.length]);

  // 使用deferred value优化滚动性能
  const deferredScrollTop = useDeferredValue(scrollTop);
  
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const visibleItems = useMemo(() => {
    return items.slice(visibleRange.startIndex, visibleRange.endIndex);
  }, [items, visibleRange]);

  return (
    <div
      ref={containerRef}
      style={{ height: containerHeight, overflow: 'auto' }}
      onScroll={handleScroll}
    >
      <div style={{ height: items.length * itemHeight, position: 'relative' }}>
        {visibleItems.map((item, index) => (
          <div
            key={visibleRange.startIndex + index}
            style={{
              position: 'absolute',
              top: (visibleRange.startIndex + index) * itemHeight,
              width: '100%',
              height: itemHeight,
            }}
          >
            {renderItem(item, visibleRange.startIndex + index)}
          </div>
        ))}
      </div>
    </div>
  );
});

// 4. 高级表单处理
interface FormField {
  name: string;
  value: any;
  error?: string;
  touched?: boolean;
}

function useForm<T extends Record<string, any>>(
  initialValues: T,
  validationSchema?: (values: T) => Partial<Record<keyof T, string>>
) {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateField = useCallback((name: keyof T, value: any) => {
    if (validationSchema) {
      const fieldErrors = validationSchema({ ...values, [name]: value });
      setErrors(prev => ({ ...prev, [name]: fieldErrors[name] }));
    }
  }, [values, validationSchema]);

  const handleChange = useCallback((name: keyof T, value: any) => {
    setValues(prev => ({ ...prev, [name]: value }));
    validateField(name, value);
  }, [validateField]);

  const handleBlur = useCallback((name: keyof T) => {
    setTouched(prev => ({ ...prev, [name]: true }));
    validateField(name, values[name]);
  }, [validateField, values]);

  const handleSubmit = useCallback(async (
    onSubmit: (values: T) => Promise<void> | void
  ) => {
    setIsSubmitting(true);
    
    // 标记所有字段为touched
    setTouched(
      Object.keys(values).reduce((acc, key) => ({ ...acc, [key]: true }), {})
    );

    // 验证所有字段
    if (validationSchema) {
      const allErrors = validationSchema(values);
      setErrors(allErrors);
      
      if (Object.keys(allErrors).length > 0) {
        setIsSubmitting(false);
        return;
      }
    }

    try {
      await onSubmit(values);
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  }, [values, validationSchema]);

  return {
    values,
    errors,
    touched,
    isSubmitting,
    handleChange,
    handleBlur,
    handleSubmit,
    setValues,
    setErrors
  };
}

// 5. 错误边界组件
interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends React.Component<
  React.PropsWithChildren<{ fallback?: React.ComponentType<{ error: Error }> }>,
  ErrorBoundaryState
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    // 这里可以发送错误报告到监控服务
  }

  render() {
    if (this.state.hasError) {
      const FallbackComponent = this.props.fallback;
      return FallbackComponent ? (
        <FallbackComponent error={this.state.error!} />
      ) : (
        <div>Something went wrong.</div>
      );
    }

    return this.props.children;
  }
}

// 6. 主组件示例
interface User {
  id: string;
  name: string;
  email: string;
}

const AdvancedComponent: React.FC = () => {
  const { state, dispatch } = useAppContext();
  const [isPending, startTransition] = useTransition();
  const searchInputId = useId();
  
  // 搜索功能
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  
  // 主题设置
  const [theme, setTheme] = useLocalStorage('theme', 'light');
  
  // 数据获取
  const { data: users, loading, error, refetch } = useAsyncData(
    () => fetch(`/api/users?search=${debouncedSearchTerm}`).then(res => res.json()),
    [debouncedSearchTerm]
  );

  // 表单处理
  const form = useForm(
    { name: '', email: '' },
    (values) => {
      const errors: any = {};
      if (!values.name) errors.name = 'Name is required';
      if (!values.email) errors.email = 'Email is required';
      else if (!/\S+@\S+\.\S+/.test(values.email)) {
        errors.email = 'Email is invalid';
      }
      return errors;
    }
  );

  // 处理主题切换
  const handleThemeChange = useCallback(() => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    startTransition(() => {
      dispatch({ type: 'SET_THEME', payload: newTheme });
    });
  }, [theme, setTheme, dispatch]);

  // 处理搜索
  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    startTransition(() => {
      setSearchTerm(value);
    });
  }, []);

  // 渲染用户项
  const renderUserItem = useCallback((user: User, index: number) => (
    <div key={user.id} className="user-item">
      <h3>{user.name}</h3>
      <p>{user.email}</p>
    </div>
  ), []);

  if (error) {
    return <div>Error: {error.message}</div>;
  }

  return (
    <div className={`app-container theme-${state.theme}`}>
      <header>
        <button onClick={handleThemeChange}>
          Toggle Theme {isPending && '(updating...)'}
        </button>
        
        <div className="search-container">
          <label htmlFor={searchInputId}>Search Users:</label>
          <input
            id={searchInputId}
            type="text"
            value={searchTerm}
            onChange={handleSearchChange}
            placeholder="Search by name or email..."
          />
        </div>
      </header>

      <main>
        <ErrorBoundary fallback={({ error }) => <div>Error: {error.message}</div>}>
          <Suspense fallback={<div>Loading users...</div>}>
            {loading ? (
              <div>Loading...</div>
            ) : users ? (
              <VirtualList
                items={users}
                itemHeight={80}
                containerHeight={400}
                renderItem={renderUserItem}
              />
            ) : null}
          </Suspense>
        </ErrorBoundary>

        <section className="form-section">
          <h2>Add User</h2>
          <form onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit(async (values) => {
              await fetch('/api/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(values)
              });
              refetch();
            });
          }}>
            <div>
              <input
                type="text"
                placeholder="Name"
                value={form.values.name}
                onChange={(e) => form.handleChange('name', e.target.value)}
                onBlur={() => form.handleBlur('name')}
              />
              {form.touched.name && form.errors.name && (
                <span className="error">{form.errors.name}</span>
              )}
            </div>
            
            <div>
              <input
                type="email"
                placeholder="Email"
                value={form.values.email}
                onChange={(e) => form.handleChange('email', e.target.value)}
                onBlur={() => form.handleBlur('email')}
              />
              {form.touched.email && form.errors.email && (
                <span className="error">{form.errors.email}</span>
              )}
            </div>
            
            <button type="submit" disabled={form.isSubmitting}>
              {form.isSubmitting ? 'Adding...' : 'Add User'}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};

// 7. 应用提供者
const AppProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, {
    user: null,
    theme: 'light',
    loading: false,
    error: null
  });

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
};

export default AdvancedComponent;
export { AppProvider, useAppContext, useAsyncData, useDebounce, useLocalStorage, useForm };