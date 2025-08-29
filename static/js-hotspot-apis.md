# JavaScript热点API实现原理

## 目录
1. [Promise实现](#promise实现)
2. [async/await原理](#asyncawait原理)
3. [防抖与节流](#防抖与节流)
4. [深拷贝实现](#深拷贝实现)
5. [发布订阅模式](#发布订阅模式)

## Promise实现

```javascript
class MyPromise {
  constructor(executor) {
    this.state = 'pending';
    this.value = undefined;
    this.reason = undefined;
    this.onFulfilledCallbacks = [];
    this.onRejectedCallbacks = [];
    
    const resolve = (value) => {
      if (this.state === 'pending') {
        this.state = 'fulfilled';
        this.value = value;
        this.onFulfilledCallbacks.forEach(fn => fn());
      }
    };
    
    const reject = (reason) => {
      if (this.state === 'pending') {
        this.state = 'rejected';
        this.reason = reason;
        this.onRejectedCallbacks.forEach(fn => fn());
      }
    };
    
    try {
      executor(resolve, reject);
    } catch (error) {
      reject(error);
    }
  }
  
  then(onFulfilled, onRejected) {
    onFulfilled = typeof onFulfilled === 'function' ? onFulfilled : value => value;
    onRejected = typeof onRejected === 'function' ? onRejected : reason => { throw reason; };
    
    const promise2 = new MyPromise((resolve, reject) => {
      if (this.state === 'fulfilled') {
        setTimeout(() => {
          try {
            const x = onFulfilled(this.value);
            resolvePromise(promise2, x, resolve, reject);
          } catch (error) {
            reject(error);
          }
        });
      } else if (this.state === 'rejected') {
        setTimeout(() => {
          try {
            const x = onRejected(this.reason);
            resolvePromise(promise2, x, resolve, reject);
          } catch (error) {
            reject(error);
          }
        });
      } else if (this.state === 'pending') {
        this.onFulfilledCallbacks.push(() => {
          setTimeout(() => {
            try {
              const x = onFulfilled(this.value);
              resolvePromise(promise2, x, resolve, reject);
            } catch (error) {
              reject(error);
            }
          });
        });
        
        this.onRejectedCallbacks.push(() => {
          setTimeout(() => {
            try {
              const x = onRejected(this.reason);
              resolvePromise(promise2, x, resolve, reject);
            } catch (error) {
              reject(error);
            }
          });
        });
      }
    });
    
    return promise2;
  }
  
  static all(promises) {
    return new MyPromise((resolve, reject) => {
      const results = [];
      let count = 0;
      
      promises.forEach((promise, index) => {
        MyPromise.resolve(promise).then(value => {
          results[index] = value;
          count++;
          if (count === promises.length) {
            resolve(results);
          }
        }, reject);
      });
    });
  }
}

function resolvePromise(promise2, x, resolve, reject) {
  if (promise2 === x) {
    return reject(new TypeError('循环引用'));
  }
  
  if (x !== null && (typeof x === 'object' || typeof x === 'function')) {
    try {
      const then = x.then;
      if (typeof then === 'function') {
        then.call(x, y => {
          resolvePromise(promise2, y, resolve, reject);
        }, reject);
      } else {
        resolve(x);
      }
    } catch (e) {
      reject(e);
    }
  } else {
    resolve(x);
  }
}
```

## async/await原理

```javascript
// async/await是Generator + Promise的语法糖
function asyncToGenerator(generatorFunc) {
  return function(...args) {
    const generator = generatorFunc.apply(this, args);
    
    return new Promise((resolve, reject) => {
      function step(key, arg) {
        let generatorResult;
        
        try {
          generatorResult = generator[key](arg);
        } catch (error) {
          return reject(error);
        }
        
        const { value, done } = generatorResult;
        
        if (done) {
          return resolve(value);
        } else {
          return Promise.resolve(value).then(
            val => step('next', val),
            err => step('throw', err)
          );
        }
      }
      
      step('next');
    });
  };
}

// 使用示例
function* fetchData() {
  try {
    const user = yield fetch('/api/user');
    const userData = yield user.json();
    return userData;
  } catch (error) {
    console.error('Error:', error);
  }
}

const asyncFetchData = asyncToGenerator(fetchData);
```

## 防抖与节流

### 防抖实现
```javascript
function debounce(func, delay, immediate = false) {
  let timeoutId;
  
  return function(...args) {
    const callNow = immediate && !timeoutId;
    
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      timeoutId = null;
      if (!immediate) {
        func.apply(this, args);
      }
    }, delay);
    
    if (callNow) {
      func.apply(this, args);
    }
  };
}

// 使用
const debouncedSearch = debounce(query => {
  console.log('搜索:', query);
}, 300);
```

### 节流实现
```javascript
function throttle(func, delay) {
  let lastExecTime = 0;
  
  return function(...args) {
    const now = Date.now();
    
    if (now - lastExecTime >= delay) {
      lastExecTime = now;
      func.apply(this, args);
    }
  };
}

// 使用
const throttledScroll = throttle(() => {
  console.log('滚动事件');
}, 100);
```

## 深拷贝实现

```javascript
function deepClone(obj, hash = new WeakMap()) {
  if (obj === null || typeof obj !== 'object') return obj;
  
  if (obj instanceof Date) return new Date(obj);
  if (obj instanceof RegExp) return new RegExp(obj);
  
  if (hash.has(obj)) return hash.get(obj);
  
  let cloneObj = Array.isArray(obj) ? [] : {};
  hash.set(obj, cloneObj);
  
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      cloneObj[key] = deepClone(obj[key], hash);
    }
  }
  
  return cloneObj;
}

// 使用示例
const original = {
  name: 'John',
  hobbies: ['reading'],
  address: { city: 'NYC' }
};

const cloned = deepClone(original);
```

## 发布订阅模式

```javascript
class EventEmitter {
  constructor() {
    this.events = {};
  }
  
  on(eventName, listener) {
    if (!this.events[eventName]) {
      this.events[eventName] = [];
    }
    this.events[eventName].push(listener);
    return this;
  }
  
  once(eventName, listener) {
    const onceWrapper = (...args) => {
      listener.apply(this, args);
      this.off(eventName, onceWrapper);
    };
    this.on(eventName, onceWrapper);
    return this;
  }
  
  off(eventName, listenerToRemove) {
    if (!this.events[eventName]) return this;
    
    if (!listenerToRemove) {
      delete this.events[eventName];
    } else {
      const listeners = this.events[eventName];
      const index = listeners.indexOf(listenerToRemove);
      if (index !== -1) {
        listeners.splice(index, 1);
      }
    }
    return this;
  }
  
  emit(eventName, ...args) {
    if (!this.events[eventName]) return false;
    
    this.events[eventName].forEach(listener => {
      listener.apply(this, args);
    });
    
    return true;
  }
}

// 使用示例
const emitter = new EventEmitter();

emitter.on('data', data => {
  console.log('收到数据:', data);
});

emitter.emit('data', { id: 1, name: 'Test' });
```

## 函数柯里化

```javascript
function curry(fn) {
  return function curried(...args) {
    if (args.length >= fn.length) {
      return fn.apply(this, args);
    } else {
      return function(...nextArgs) {
        return curried.apply(this, args.concat(nextArgs));
      };
    }
  };
}

// 使用示例
function add(a, b, c) {
  return a + b + c;
}

const curriedAdd = curry(add);
console.log(curriedAdd(1)(2)(3)); // 6
console.log(curriedAdd(1, 2)(3)); // 6
```

## call/apply/bind实现

```javascript
// call实现
Function.prototype.myCall = function(context, ...args) {
  context = context || window;
  const fnSymbol = Symbol();
  context[fnSymbol] = this;
  const result = context[fnSymbol](...args);
  delete context[fnSymbol];
  return result;
};

// apply实现
Function.prototype.myApply = function(context, argsArray) {
  context = context || window;
  const fnSymbol = Symbol();
  context[fnSymbol] = this;
  const result = argsArray ? context[fnSymbol](...argsArray) : context[fnSymbol]();
  delete context[fnSymbol];
  return result;
};

// bind实现
Function.prototype.myBind = function(context, ...args1) {
  const fn = this;
  
  return function(...args2) {
    if (new.target) {
      // new调用
      return new fn(...args1, ...args2);
    } else {
      // 普通调用
      return fn.apply(context, args1.concat(args2));
    }
  };
};
```

## instanceof实现

```javascript
function myInstanceof(left, right) {
  let leftProto = Object.getPrototypeOf(left);
  const rightPrototype = right.prototype;
  
  while (leftProto !== null) {
    if (leftProto === rightPrototype) {
      return true;
    }
    leftProto = Object.getPrototypeOf(leftProto);
  }
  
  return false;
}

// 使用
console.log(myInstanceof([], Array)); // true
console.log(myInstanceof({}, Array)); // false
```

## new操作符实现

```javascript
function myNew(constructor, ...args) {
  // 创建新对象，原型指向构造函数的prototype
  const obj = Object.create(constructor.prototype);
  
  // 执行构造函数，this指向新对象
  const result = constructor.apply(obj, args);
  
  // 如果构造函数返回对象，则返回该对象，否则返回新创建的对象
  return result instanceof Object ? result : obj;
}

// 使用
function Person(name) {
  this.name = name;
}

const person = myNew(Person, 'John');
console.log(person.name); // 'John'
```