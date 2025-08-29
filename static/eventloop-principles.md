# EventLoop 事件循环原理

## 目录
1. [事件循环基础概念](#事件循环基础概念)
2. [浏览器中的EventLoop](#浏览器中的eventloop)
3. [Node.js中的EventLoop](#nodejs中的eventloop)
4. [宏任务与微任务](#宏任务与微任务)
5. [实际案例分析](#实际案例分析)

## 事件循环基础概念

### JavaScript单线程特性
```javascript
// JavaScript是单线程的，但通过事件循环实现并发
console.log('1'); // 同步任务

setTimeout(() => {
  console.log('2'); // 异步任务
}, 0);

console.log('3'); // 同步任务

// 输出顺序: 1, 3, 2
```

### 调用栈 (Call Stack)
```javascript
function third() {
  console.log('third');
}

function second() {
  third();
  console.log('second');
}

function first() {
  second();
  console.log('first');
}

first();

// 调用栈执行过程:
// 1. first() 入栈
// 2. second() 入栈
// 3. third() 入栈执行并出栈
// 4. second() 执行并出栈
// 5. first() 执行并出栈
```

## 浏览器中的EventLoop

### 基本工作原理
```javascript
// 事件循环的基本流程
class EventLoop {
  constructor() {
    this.macroTaskQueue = []; // 宏任务队列
    this.microTaskQueue = []; // 微任务队列
    this.callStack = [];      // 调用栈
    this.isRunning = false;
  }
  
  // 添加宏任务
  addMacroTask(task) {
    this.macroTaskQueue.push(task);
    if (!this.isRunning) {
      this.run();
    }
  }
  
  // 添加微任务
  addMicroTask(task) {
    this.microTaskQueue.push(task);
  }
  
  // 执行事件循环
  run() {
    this.isRunning = true;
    
    while (this.macroTaskQueue.length > 0 || this.microTaskQueue.length > 0) {
      // 1. 执行一个宏任务
      if (this.macroTaskQueue.length > 0) {
        const macroTask = this.macroTaskQueue.shift();
        this.executeTask(macroTask);
      }
      
      // 2. 执行所有微任务
      while (this.microTaskQueue.length > 0) {
        const microTask = this.microTaskQueue.shift();
        this.executeTask(microTask);
      }
      
      // 3. 渲染 (如果需要)
      this.render();
    }
    
    this.isRunning = false;
  }
  
  executeTask(task) {
    try {
      task();
    } catch (error) {
      console.error('Task execution error:', error);
    }
  }
  
  render() {
    // 浏览器渲染逻辑
    // 重新计算样式、布局、绘制等
  }
}
```

### 宏任务 (MacroTask)
```javascript
// 宏任务示例
console.log('Start');

// setTimeout - 宏任务
setTimeout(() => {
  console.log('setTimeout 1');
}, 0);

// setInterval - 宏任务
const intervalId = setInterval(() => {
  console.log('setInterval');
  clearInterval(intervalId);
}, 0);

// I/O操作 - 宏任务
document.addEventListener('click', () => {
  console.log('Click event');
});

console.log('End');

// 输出顺序: Start, End, setTimeout 1, setInterval
```

### 微任务 (MicroTask)
```javascript
// 微任务示例
console.log('Start');

// Promise.then - 微任务
Promise.resolve().then(() => {
  console.log('Promise 1');
});

// async/await - 微任务
async function asyncFunc() {
  console.log('Async start');
  await Promise.resolve();
  console.log('Async end');
}
asyncFunc();

// MutationObserver - 微任务
const observer = new MutationObserver(() => {
  console.log('MutationObserver');
});

const div = document.createElement('div');
observer.observe(div, { childList: true });
div.appendChild(document.createElement('span'));

console.log('End');

// 输出顺序: Start, Async start, End, Promise 1, Async end, MutationObserver
```

## 宏任务与微任务

### 执行优先级
```javascript
console.log('1'); // 同步代码

setTimeout(() => console.log('2'), 0); // 宏任务

Promise.resolve().then(() => console.log('3')); // 微任务

console.log('4'); // 同步代码

// 输出顺序: 1, 4, 3, 2

/*
执行流程:
1. 执行同步代码: 1, 4
2. 执行微任务队列: 3
3. 执行宏任务队列: 2
*/
```

### 复杂案例分析
```javascript
console.log('start');
// start、end、promise3、timer1、promise1、timer2、promise2、timer3
setTimeout(() => {
  console.log('timer1');
  Promise.resolve().then(() => {
    console.log('promise1');
  });
}, 0);

setTimeout(() => {
  console.log('timer2');
  Promise.resolve().then(() => {
    console.log('promise2');
  });
}, 0);

Promise.resolve().then(() => {
  console.log('promise3');
  setTimeout(() => {
    console.log('timer3');
  }, 0);
});

console.log('end');

/*
输出顺序:
start
end
promise3
timer1
promise1
timer2
promise2
timer3

分析:
1. 同步: start, end
2. 微任务: promise3 (执行时添加timer3到宏任务队列)
3. 宏任务: timer1 (执行时添加promise1到微任务队列)
4. 微任务: promise1
5. 宏任务: timer2 (执行时添加promise2到微任务队列)
6. 微任务: promise2
7. 宏任务: timer3
*/
```

## Node.js中的EventLoop

### Node.js事件循环阶段
```javascript
// Node.js事件循环有6个阶段
const phases = {
  timers: 'setTimeout和setInterval的回调',
  pending: 'I/O回调',
  idle: '内部使用',
  poll: '获取新的I/O事件',
  check: 'setImmediate回调',
  close: 'close事件回调'
};

// Node.js特有的API
console.log('start');

// setImmediate - 在check阶段执行
setImmediate(() => {
  console.log('setImmediate');
});

// setTimeout - 在timers阶段执行
setTimeout(() => {
  console.log('setTimeout');
}, 0);

// process.nextTick - 在每个阶段结束时执行
process.nextTick(() => {
  console.log('nextTick');
});

// Promise - 微任务
Promise.resolve().then(() => {
  console.log('Promise');
});

console.log('end');

/*
Node.js输出顺序:
start
end
nextTick
Promise
setTimeout
setImmediate
*/
```

### process.nextTick vs setImmediate
```javascript
// process.nextTick优先级最高
setImmediate(() => console.log('setImmediate'));
process.nextTick(() => console.log('nextTick'));
Promise.resolve().then(() => console.log('Promise'));

// 输出: nextTick, Promise, setImmediate

// 递归nextTick会阻塞事件循环
function recursiveNextTick() {
  process.nextTick(recursiveNextTick);
}
// recursiveNextTick(); // 会导致饿死其他回调
```

## 实际案例分析

### 案例1：复杂的异步执行顺序
```javascript
async function async1() {
  console.log('async1 start');
  await async2();
  console.log('async1 end');
}

async function async2() {
  console.log('async2');
}

console.log('script start');

setTimeout(() => {
  console.log('setTimeout');
}, 0);

async1();

new Promise((resolve) => {
  console.log('promise1');
  resolve();
}).then(() => {
  console.log('promise2');
});

console.log('script end');

/*
输出顺序:
script start
async1 start
async2
promise1
script end
async1 end
promise2
setTimeout
*/
```

### 案例2：事件循环与DOM渲染
```html
<!DOCTYPE html>
<html>
<head>
  <title>EventLoop与DOM渲染</title>
</head>
<body>
  <div id="progress">0</div>
  <script>
    const progressDiv = document.getElementById('progress');
    let progress = 0;
    
    function updateProgress() {
      progress += 10;
      progressDiv.textContent = progress;
      
      if (progress < 100) {
        // 使用setTimeout让渲染有机会执行
        setTimeout(updateProgress, 100);
        // requestIdleCallback(updateProgress); 
        // 如果使用同步循环，页面会卡住直到完成
        // updateProgress(); // 不推荐
      }
    }
    
    updateProgress();
  </script>
</body>
</html>
```

### 案例3：微任务队列清空
```javascript
console.log('start');

Promise.resolve().then(() => {
  console.log('promise1');
  // 在微任务中添加微任务
  Promise.resolve().then(() => {
    console.log('promise2');
  });
});

Promise.resolve().then(() => {
  console.log('promise3');
  // 在微任务中添加微任务
  Promise.resolve().then(() => {
    console.log('promise4');
  });
});

setTimeout(() => {
  console.log('timeout');
}, 0);

console.log('end');

/*
输出顺序:
start
end
promise1
promise3
promise2
promise4
timeout

说明: 微任务队列必须完全清空才会执行下一个宏任务
*/
```

## 性能优化建议

### 1. 避免长时间运行的同步任务
```javascript
// 不好的做法
function longRunningTask() {
  for (let i = 0; i < 1000000; i++) {
    // 长时间运行的计算
    document.body.style.background = i % 2 ? 'red' : 'blue';
  }
}

// 好的做法
function optimizedLongRunningTask(i = 0) {
  const batchSize = 1000;
  
  for (let j = 0; j < batchSize && i < 1000000; j++, i++) {
    document.body.style.background = i % 2 ? 'red' : 'blue';
  }
  
  if (i < 1000000) {
    setTimeout(() => optimizedLongRunningTask(i), 0);
  }
}
```

### 2. 合理使用微任务
```javascript
// 避免在微任务中创建大量微任务
Promise.resolve().then(() => {
  // 可能导致性能问题
  for (let i = 0; i < 1000; i++) {
    Promise.resolve().then(() => {
      console.log(i);
    });
  }
});

// 更好的做法
async function processItems(items) {
  for (const item of items) {
    await processItem(item);
    // 允许其他任务执行
    if (items.indexOf(item) % 100 === 0) {
      await new Promise(resolve => setTimeout(resolve, 0));
    }
  }
}
```

## 总结

EventLoop是JavaScript异步编程的核心机制：

1. **单线程**: JavaScript主线程是单线程的
2. **任务队列**: 分为宏任务和微任务队列
3. **执行顺序**: 同步代码 → 微任务 → 宏任务
4. **浏览器vs Node.js**: 实现细节略有不同
5. **性能优化**: 避免阻塞事件循环，合理分割任务

理解EventLoop有助于编写高性能的异步JavaScript代码。