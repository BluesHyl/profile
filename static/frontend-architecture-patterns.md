# 前端架构设计模式

## 目录
1. [MVC/MVP/MVVM模式](#mvcmvpmvvm模式)
2. [组件化架构](#组件化架构)
3. [微前端架构](#微前端架构)
4. [状态管理模式](#状态管理模式)
5. [模块化设计](#模块化设计)

## MVC/MVP/MVVM模式

### MVC模式
```javascript
// Model - 数据层
class UserModel {
  constructor() {
    this.users = [];
  }
  
  async fetchUsers() {
    const response = await fetch('/api/users');
    this.users = await response.json();
    return this.users;
  }
  
  addUser(user) {
    this.users.push(user);
  }
}

// View - 视图层
class UserView {
  constructor() {
    this.container = document.getElementById('users');
  }
  
  render(users) {
    this.container.innerHTML = users.map(user => `
      <div class="user-item">
        <h3>${user.name}</h3>
        <p>${user.email}</p>
      </div>
    `).join('');
  }
  
  bindAddUser(handler) {
    const form = document.getElementById('user-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(form);
      handler(Object.fromEntries(formData));
    });
  }
}

// Controller - 控制层
class UserController {
  constructor(model, view) {
    this.model = model;
    this.view = view;
    
    this.init();
  }
  
  async init() {
    const users = await this.model.fetchUsers();
    this.view.render(users);
    this.view.bindAddUser(this.handleAddUser.bind(this));
  }
  
  handleAddUser(userData) {
    this.model.addUser(userData);
    this.view.render(this.model.users);
  }
}

// 使用
const app = new UserController(new UserModel(), new UserView());
```

### MVVM模式 (Vue示例)
```javascript
// ViewModel - Vue组件
export default {
  data() {
    return {
      // Model
      users: [],
      newUser: {
        name: '',
        email: ''
      }
    };
  },
  
  computed: {
    userCount() {
      return this.users.length;
    }
  },
  
  methods: {
    async fetchUsers() {
      const response = await fetch('/api/users');
      this.users = await response.json();
    },
    
    addUser() {
      this.users.push({ ...this.newUser });
      this.newUser = { name: '', email: '' };
    }
  },
  
  async created() {
    await this.fetchUsers();
  }
};
```

## 组件化架构

### 基础组件设计
```javascript
// 基础按钮组件
class Button {
  constructor(options) {
    this.type = options.type || 'default';
    this.size = options.size || 'medium';
    this.disabled = options.disabled || false;
    this.onClick = options.onClick || (() => {});
    
    this.element = this.render();
  }
  
  render() {
    const button = document.createElement('button');
    button.className = `btn btn-${this.type} btn-${this.size}`;
    button.disabled = this.disabled;
    button.addEventListener('click', this.onClick);
    
    return button;
  }
  
  setText(text) {
    this.element.textContent = text;
  }
  
  setDisabled(disabled) {
    this.disabled = disabled;
    this.element.disabled = disabled;
  }
}

// 复合组件
class Modal {
  constructor(options) {
    this.title = options.title || '';
    this.content = options.content || '';
    this.onClose = options.onClose || (() => {});
    
    this.element = this.render();
  }
  
  render() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    
    modal.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-content">
          <div class="modal-header">
            <h2>${this.title}</h2>
            <button class="modal-close">&times;</button>
          </div>
          <div class="modal-body">
            ${this.content}
          </div>
          <div class="modal-footer">
            <button class="btn btn-primary">确认</button>
            <button class="btn btn-default">取消</button>
          </div>
        </div>
      </div>
    `;
    
    // 绑定事件
    modal.querySelector('.modal-close').addEventListener('click', () => {
      this.close();
    });
    
    modal.querySelector('.modal-backdrop').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        this.close();
      }
    });
    
    return modal;
  }
  
  show() {
    document.body.appendChild(this.element);
    this.element.style.display = 'block';
  }
  
  close() {
    this.element.style.display = 'none';
    document.body.removeChild(this.element);
    this.onClose();
  }
}
```

### 组件通信机制
```javascript
// 事件总线
class EventBus {
  constructor() {
    this.events = {};
  }
  
  on(event, callback) {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(callback);
  }
  
  off(event, callback) {
    if (!this.events[event]) return;
    
    const index = this.events[event].indexOf(callback);
    if (index > -1) {
      this.events[event].splice(index, 1);
    }
  }
  
  emit(event, ...args) {
    if (!this.events[event]) return;
    
    this.events[event].forEach(callback => {
      callback(...args);
    });
  }
}

// 全局事件总线实例
const globalBus = new EventBus();

// 组件间通信示例
class ComponentA {
  constructor() {
    this.data = { count: 0 };
    globalBus.on('increment', this.handleIncrement.bind(this));
  }
  
  handleIncrement() {
    this.data.count++;
    console.log('ComponentA count:', this.data.count);
  }
}

class ComponentB {
  increment() {
    globalBus.emit('increment');
  }
}
```

## 微前端架构

### Single-SPA基础实现
```javascript
// 微前端注册中心
class MicroFrontendRegistry {
  constructor() {
    this.apps = new Map();
    this.currentApp = null;
  }
  
  registerApp(name, loadApp, activeWhen, customProps = {}) {
    this.apps.set(name, {
      name,
      loadApp,
      activeWhen,
      customProps,
      status: 'NOT_LOADED'
    });
  }
  
  async loadApp(name) {
    const app = this.apps.get(name);
    if (!app) {
      throw new Error(`App ${name} not found`);
    }
    
    if (app.status === 'NOT_LOADED') {
      const appModule = await app.loadApp();
      app.bootstrap = appModule.bootstrap;
      app.mount = appModule.mount;
      app.unmount = appModule.unmount;
      app.status = 'LOADED';
    }
    
    return app;
  }
  
  async mountApp(name, container) {
    const app = await this.loadApp(name);
    
    if (app.bootstrap) {
      await app.bootstrap();
    }
    
    await app.mount({
      container,
      ...app.customProps
    });
    
    app.status = 'MOUNTED';
    this.currentApp = app;
  }
  
  async unmountApp(name) {
    const app = this.apps.get(name);
    if (app && app.status === 'MOUNTED') {
      await app.unmount();
      app.status = 'LOADED';
    }
  }
  
  // 路由监听
  start() {
    window.addEventListener('popstate', this.handleRouteChange.bind(this));
    this.handleRouteChange();
  }
  
  async handleRouteChange() {
    const currentPath = window.location.pathname;
    
    for (const [name, app] of this.apps) {
      if (app.activeWhen(currentPath)) {
        if (this.currentApp && this.currentApp.name !== name) {
          await this.unmountApp(this.currentApp.name);
        }
        
        if (app.status !== 'MOUNTED') {
          await this.mountApp(name, document.getElementById('app-container'));
        }
        break;
      }
    }
  }
}

// 使用示例
const registry = new MicroFrontendRegistry();

registry.registerApp(
  'app1',
  () => import('./apps/app1/main.js'),
  (location) => location.startsWith('/app1')
);

registry.registerApp(
  'app2',
  () => import('./apps/app2/main.js'),
  (location) => location.startsWith('/app2')
);

registry.start();
```

## 状态管理模式

### Flux/Redux模式
```javascript
// Action
const ActionTypes = {
  ADD_TODO: 'ADD_TODO',
  TOGGLE_TODO: 'TOGGLE_TODO',
  DELETE_TODO: 'DELETE_TODO'
};

const addTodo = (text) => ({
  type: ActionTypes.ADD_TODO,
  payload: { text }
});

// Reducer
const todoReducer = (state = { todos: [] }, action) => {
  switch (action.type) {
    case ActionTypes.ADD_TODO:
      return {
        ...state,
        todos: [...state.todos, {
          id: Date.now(),
          text: action.payload.text,
          completed: false
        }]
      };
      
    case ActionTypes.TOGGLE_TODO:
      return {
        ...state,
        todos: state.todos.map(todo =>
          todo.id === action.payload.id
            ? { ...todo, completed: !todo.completed }
            : todo
        )
      };
      
    default:
      return state;
  }
};

// Store
class Store {
  constructor(reducer, initialState) {
    this.reducer = reducer;
    this.state = initialState;
    this.listeners = [];
  }
  
  getState() {
    return this.state;
  }
  
  dispatch(action) {
    this.state = this.reducer(this.state, action);
    this.listeners.forEach(listener => listener());
  }
  
  subscribe(listener) {
    this.listeners.push(listener);
    
    return () => {
      const index = this.listeners.indexOf(listener);
      this.listeners.splice(index, 1);
    };
  }
}

const store = new Store(todoReducer, { todos: [] });
```

### 观察者模式状态管理
```javascript
class Observable {
  constructor(initialValue) {
    this.value = initialValue;
    this.observers = [];
  }
  
  subscribe(observer) {
    this.observers.push(observer);
    
    return () => {
      const index = this.observers.indexOf(observer);
      this.observers.splice(index, 1);
    };
  }
  
  next(newValue) {
    this.value = newValue;
    this.observers.forEach(observer => observer(newValue));
  }
  
  map(fn) {
    const mapped = new Observable(fn(this.value));
    
    this.subscribe(value => {
      mapped.next(fn(value));
    });
    
    return mapped;
  }
}

// 状态管理器
class StateManager {
  constructor() {
    this.state = new Observable({});
  }
  
  setState(updater) {
    const newState = typeof updater === 'function' 
      ? updater(this.state.value)
      : { ...this.state.value, ...updater };
    
    this.state.next(newState);
  }
  
  getState() {
    return this.state.value;
  }
  
  subscribe(selector, callback) {
    let previousValue = selector(this.state.value);
    
    return this.state.subscribe(newState => {
      const newValue = selector(newState);
      if (newValue !== previousValue) {
        previousValue = newValue;
        callback(newValue);
      }
    });
  }
}
```

## 模块化设计

### AMD/CMD/ES6模块
```javascript
// AMD模块 (RequireJS)
define(['jquery', 'underscore'], function($, _) {
  return {
    render: function(data) {
      return _.template($('#template').html())(data);
    }
  };
});

// CMD模块 (SeaJS)
define(function(require, exports, module) {
  const $ = require('jquery');
  const _ = require('underscore');
  
  exports.render = function(data) {
    return _.template($('#template').html())(data);
  };
});

// ES6模块
export const config = {
  apiUrl: 'https://api.example.com'
};

export function fetchData(url) {
  return fetch(config.apiUrl + url)
    .then(response => response.json());
}

export default class ApiClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
  }
  
  async get(endpoint) {
    return fetchData(endpoint);
  }
}
```

### 依赖注入模式
```javascript
class DIContainer {
  constructor() {
    this.services = new Map();
    this.singletons = new Map();
  }
  
  register(name, factory, options = {}) {
    this.services.set(name, {
      factory,
      singleton: options.singleton || false,
      dependencies: options.dependencies || []
    });
  }
  
  resolve(name) {
    const service = this.services.get(name);
    if (!service) {
      throw new Error(`Service ${name} not found`);
    }
    
    if (service.singleton && this.singletons.has(name)) {
      return this.singletons.get(name);
    }
    
    // 解析依赖
    const dependencies = service.dependencies.map(dep => this.resolve(dep));
    const instance = service.factory(...dependencies);
    
    if (service.singleton) {
      this.singletons.set(name, instance);
    }
    
    return instance;
  }
}

// 使用示例
const container = new DIContainer();

container.register('httpClient', () => new HttpClient(), { singleton: true });
container.register('apiService', (httpClient) => new ApiService(httpClient), {
  dependencies: ['httpClient']
});

const api = container.resolve('apiService');
```

## 架构最佳实践

### 分层架构
```javascript
// 展示层
class PresentationLayer {
  constructor(businessLayer) {
    this.businessLayer = businessLayer;
  }
  
  async handleUserAction(action, data) {
    try {
      const result = await this.businessLayer.processAction(action, data);
      this.updateView(result);
    } catch (error) {
      this.showError(error);
    }
  }
}

// 业务逻辑层
class BusinessLayer {
  constructor(dataLayer) {
    this.dataLayer = dataLayer;
  }
  
  async processAction(action, data) {
    // 业务规则验证
    this.validateBusinessRules(data);
    
    // 调用数据层
    return await this.dataLayer.execute(action, data);
  }
}

// 数据访问层
class DataLayer {
  constructor(apiClient) {
    this.apiClient = apiClient;
  }
  
  async execute(action, data) {
    switch (action) {
      case 'CREATE_USER':
        return await this.apiClient.post('/users', data);
      case 'GET_USERS':
        return await this.apiClient.get('/users');
      default:
        throw new Error(`Unknown action: ${action}`);
    }
  }
}
```

## 总结

前端架构设计的核心原则：

1. **关注分离**：不同层次负责不同职责
2. **松耦合**：组件间依赖关系最小化
3. **可扩展性**：易于添加新功能
4. **可维护性**：代码结构清晰，易于理解
5. **可测试性**：便于单元测试和集成测试