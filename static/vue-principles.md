# Vue原理篇

## 目录
1. [Vue响应式系统原理](#vue响应式系统原理)
2. [虚拟DOM与Diff算法](#虚拟dom与diff算法)
3. [Vue编译原理](#vue编译原理)
4. [组件化原理](#组件化原理)

## Vue响应式系统原理

### 1. Vue2响应式原理 - Object.defineProperty

```javascript
// Vue2响应式原理实现
class Vue2Reactive {
  constructor(data) {
    this.data = data;
    this.observe(data);
  }

  observe(data) {
    if (!data || typeof data !== 'object') return;
    
    Object.keys(data).forEach(key => {
      this.defineReactive(data, key, data[key]);
    });
  }

  defineReactive(obj, key, val) {
    const dep = new Dep();
    this.observe(val);
    
    Object.defineProperty(obj, key, {
      enumerable: true,
      configurable: true,
      get() {
        console.log(`获取属性: ${key}`);
        if (Dep.target) {
          dep.depend();
        }
        return val;
      },
      set(newVal) {
        if (val === newVal) return;
        console.log(`设置属性: ${key} = ${newVal}`);
        val = newVal;
        this.observe(newVal);
        dep.notify();
      }
    });
  }
}

class Dep {
  constructor() {
    this.subs = [];
  }

  depend() {
    if (Dep.target) {
      this.subs.push(Dep.target);
    }
  }

  notify() {
    this.subs.forEach(sub => sub.update());
  }
}

Dep.target = null;
```

### 2. Vue3响应式原理 - Proxy

```javascript
// Vue3响应式原理实现
const targetMap = new WeakMap();

function reactive(target) {
  return new Proxy(target, {
    get(target, key, receiver) {
      const result = Reflect.get(target, key, receiver);
      track(target, key);
      
      if (isObject(result)) {
        return reactive(result);
      }
      return result;
    },
    
    set(target, key, value, receiver) {
      const oldValue = target[key];
      const result = Reflect.set(target, key, value, receiver);
      
      if (oldValue !== value) {
        trigger(target, key);
      }
      return result;
    }
  });
}

function track(target, key) {
  if (!activeEffect) return;
  
  let depsMap = targetMap.get(target);
  if (!depsMap) {
    targetMap.set(target, (depsMap = new Map()));
  }
  
  let dep = depsMap.get(key);
  if (!dep) {
    depsMap.set(key, (dep = new Set()));
  }
  
  dep.add(activeEffect);
}

function trigger(target, key) {
  const depsMap = targetMap.get(target);
  if (!depsMap) return;
  
  const dep = depsMap.get(key);
  if (dep) {
    dep.forEach(effect => effect());
  }
}

let activeEffect = null;

function effect(fn) {
  activeEffect = fn;
  fn();
  activeEffect = null;
}
```

## 虚拟DOM与Diff算法

### VNode结构

```javascript
class VNode {
  constructor(tag, props = {}, children = []) {
    this.tag = tag;
    this.props = props;
    this.children = children;
    this.el = null;
  }
}

function h(tag, props, children) {
  return new VNode(tag, props, children);
}

function render(vnode) {
  if (typeof vnode === 'string' || typeof vnode === 'number') {
    return document.createTextNode(vnode);
  }
  
  const el = document.createElement(vnode.tag);
  
  for (const key in vnode.props) {
    el.setAttribute(key, vnode.props[key]);
  }
  
  vnode.children.forEach(child => {
    el.appendChild(render(child));
  });
  
  vnode.el = el;
  return el;
}
```

### Diff算法

```javascript
function diff(oldVNode, newVNode) {
  if (!newVNode) {
    if (oldVNode && oldVNode.el) {
      oldVNode.el.remove();
    }
    return;
  }
  
  if (!oldVNode) {
    return render(newVNode);
  }
  
  if (oldVNode.tag !== newVNode.tag) {
    const newEl = render(newVNode);
    oldVNode.el.replaceWith(newEl);
    return newEl;
  }
  
  const el = oldVNode.el;
  newVNode.el = el;
  
  updateProps(el, oldVNode.props, newVNode.props);
  updateChildren(el, oldVNode.children, newVNode.children);
  
  return el;
}

function updateProps(el, oldProps, newProps) {
  for (const key in oldProps) {
    if (!(key in newProps)) {
      el.removeAttribute(key);
    }
  }
  
  for (const key in newProps) {
    if (oldProps[key] !== newProps[key]) {
      el.setAttribute(key, newProps[key]);
    }
  }
}
```

## Vue编译原理

```javascript
class VueCompiler {
  tokenize(template) {
    const tokens = [];
    let current = 0;
    
    while (current < template.length) {
      let char = template[current];
      
      if (char === '<') {
        if (template[current + 1] === '/') {
          let value = '';
          current += 2;
          
          while (template[current] !== '>') {
            value += template[current++];
          }
          
          tokens.push({ type: 'tagEnd', value });
          current++;
        } else {
          let value = '';
          current++;
          
          while (template[current] !== '>' && template[current] !== ' ') {
            value += template[current++];
          }
          
          tokens.push({ type: 'tagStart', value });
          
          if (template[current] === ' ') {
            current++;
            let attrs = '';
            while (template[current] !== '>') {
              attrs += template[current++];
            }
            if (attrs.trim()) {
              tokens.push({ type: 'attributes', value: attrs });
            }
          }
          
          current++;
        }
      } else {
        let value = '';
        while (current < template.length && template[current] !== '<') {
          value += template[current++];
        }
        
        if (value.trim()) {
          tokens.push({ type: 'text', value: value.trim() });
        }
      }
    }
    
    return tokens;
  }
}
```

## 使用示例

```html
<!DOCTYPE html>
<html>
<head>
  <title>Vue原理示例</title>
</head>
<body>
  <div id="app"></div>
  
  <script>
    // Vue2响应式示例
    const data = { message: 'Hello Vue!', count: 0 };
    const vue2 = new Vue2Reactive(data);
    
    // Vue3响应式示例
    const reactiveData = reactive({ message: 'Hello Vue3!', count: 0 });
    
    effect(() => {
      console.log('Vue3 effect:', reactiveData.count);
    });
    
    // 测试响应式更新
    setTimeout(() => {
      vue2.data.count++;
      reactiveData.count++;
    }, 1000);
  </script>
</body>
</html>
```