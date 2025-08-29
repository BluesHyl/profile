# React原理篇

## 目录
1. [JSX与虚拟DOM](#jsx与虚拟dom)
2. [Fiber架构](#fiber架构)
3. [Hooks原理](#hooks原理)
4. [Diff算法](#diff算法)

## JSX与虚拟DOM

### JSX编译原理
```javascript
// JSX语法
const element = <h1 className="greeting">Hello, {name}</h1>;

// 编译后
const element = React.createElement(
  'h1',
  { className: 'greeting' },
  'Hello, ',
  name
);

// createElement实现
function createElement(type, props, ...children) {
  return {
    type,
    props: {
      ...props,
      children: children.map(child =>
        typeof child === 'object' ? child : createTextElement(child)
      )
    }
  };
}

function createTextElement(text) {
  return {
    type: 'TEXT_ELEMENT',
    props: { nodeValue: text, children: [] }
  };
}
```

## Fiber架构

### Fiber节点结构
```javascript
class FiberNode {
  constructor(tag, pendingProps, key) {
    this.tag = tag;              // 组件类型
    this.key = key;              // key值
    this.stateNode = null;       // 真实DOM节点
    
    // Fiber关系
    this.return = null;          // 父节点
    this.child = null;           // 子节点
    this.sibling = null;         // 兄弟节点
    
    // 状态
    this.pendingProps = pendingProps;
    this.memoizedProps = null;
    this.memoizedState = null;
    
    // 双缓存
    this.alternate = null;
  }
}
```

### 工作循环
```javascript
let workInProgress = null;

function workLoopConcurrent() {
  while (workInProgress !== null && !shouldYield()) {
    performUnitOfWork(workInProgress);
  }
}

function performUnitOfWork(unitOfWork) {
  const next = beginWork(unitOfWork);
  
  if (next === null) {
    completeUnitOfWork(unitOfWork);
  } else {
    workInProgress = next;
  }
}

function beginWork(workInProgress) {
  // 根据tag类型处理不同组件
  switch (workInProgress.tag) {
    case FunctionComponent:
      return updateFunctionComponent(workInProgress);
    case ClassComponent:
      return updateClassComponent(workInProgress);
    case HostComponent:
      return updateHostComponent(workInProgress);
    default:
      return null;
  }
}
```

## Hooks原理

### useState实现
```javascript
let currentHook = null;
let workInProgressHook = null;

function useState(initialState) {
  const hook = updateWorkInProgressHook();
  
  if (currentHook === null) {
    // 初次渲染
    hook.memoizedState = typeof initialState === 'function' 
      ? initialState() 
      : initialState;
  }
  
  const setState = (action) => {
    const update = {
      action,
      next: null
    };
    
    if (hook.queue === null) {
      hook.queue = { pending: null };
    }
    
    // 将更新加入队列
    const pending = hook.queue.pending;
    if (pending === null) {
      update.next = update;
    } else {
      update.next = pending.next;
      pending.next = update;
    }
    hook.queue.pending = update;
    
    // 触发更新
    scheduleWork();
  };
  
  return [hook.memoizedState, setState];
}

function updateWorkInProgressHook() {
  let hook;
  
  if (currentHook === null) {
    // 第一个hook
    const current = currentlyRenderingFiber.alternate;
    if (current !== null) {
      currentHook = current.memoizedState;
    } else {
      currentHook = null;
    }
    
    hook = {
      memoizedState: currentHook !== null ? currentHook.memoizedState : null,
      queue: currentHook !== null ? currentHook.queue : null,
      next: null
    };
    
    currentlyRenderingFiber.memoizedState = workInProgressHook = hook;
  } else {
    // 后续hooks
    currentHook = currentHook.next;
    
    hook = {
      memoizedState: currentHook !== null ? currentHook.memoizedState : null,
      queue: currentHook !== null ? currentHook.queue : null,
      next: null
    };
    
    workInProgressHook = workInProgressHook.next = hook;
  }
  
  return hook;
}
```

### useEffect实现
```javascript
function useEffect(create, deps) {
  const hook = updateWorkInProgressHook();
  const nextDeps = deps === undefined ? null : deps;
  
  if (currentHook !== null) {
    const prevEffect = currentHook.memoizedState;
    if (nextDeps !== null) {
      const prevDeps = prevEffect.deps;
      if (areHookInputsEqual(nextDeps, prevDeps)) {
        return;
      }
    }
  }
  
  const effect = {
    create,
    destroy: undefined,
    deps: nextDeps,
    next: null
  };
  
  hook.memoizedState = effect;
  
  // 添加到effect链表
  currentlyRenderingFiber.flags |= PassiveEffect;
}

function areHookInputsEqual(nextDeps, prevDeps) {
  if (prevDeps === null) return false;
  
  for (let i = 0; i < prevDeps.length && i < nextDeps.length; i++) {
    if (Object.is(nextDeps[i], prevDeps[i])) {
      continue;
    }
    return false;
  }
  return true;
}
```

## Diff算法

### 单节点Diff
```javascript
function reconcileSingleElement(returnFiber, currentFirstChild, element) {
  const key = element.key;
  let child = currentFirstChild;
  
  while (child !== null) {
    if (child.key === key) {
      if (child.elementType === element.type) {
        // key和type都相同，复用节点
        deleteRemainingChildren(returnFiber, child.sibling);
        const existing = useFiber(child, element.props);
        existing.return = returnFiber;
        return existing;
      } else {
        // key相同type不同，删除所有旧节点
        deleteRemainingChildren(returnFiber, child);
        break;
      }
    } else {
      // key不同，删除旧节点
      deleteChild(returnFiber, child);
    }
    child = child.sibling;
  }
  
  // 创建新节点
  const created = createFiberFromElement(element);
  created.return = returnFiber;
  return created;
}
```

### 多节点Diff
```javascript
function reconcileChildrenArray(returnFiber, currentFirstChild, newChildren) {
  let resultingFirstChild = null;
  let previousNewFiber = null;
  let oldFiber = currentFirstChild;
  let newIdx = 0;
  
  // 第一轮遍历：处理更新的节点
  for (; oldFiber !== null && newIdx < newChildren.length; newIdx++) {
    if (oldFiber.index > newIdx) {
      oldFiber = null;
    } else {
      nextOldFiber = oldFiber.sibling;
    }
    
    const newFiber = updateSlot(returnFiber, oldFiber, newChildren[newIdx]);
    
    if (newFiber === null) {
      if (oldFiber === null) {
        oldFiber = nextOldFiber;
      }
      break;
    }
    
    if (shouldTrackSideEffects) {
      if (oldFiber && newFiber.alternate === null) {
        deleteChild(returnFiber, oldFiber);
      }
    }
    
    placeChild(newFiber, newIdx);
    
    if (previousNewFiber === null) {
      resultingFirstChild = newFiber;
    } else {
      previousNewFiber.sibling = newFiber;
    }
    
    previousNewFiber = newFiber;
    oldFiber = nextOldFiber;
  }
  
  // 处理剩余节点...
  return resultingFirstChild;
}
```

## 调度器

### 时间切片
```javascript
let isPerformingWork = false;
let isHostCallbackScheduled = false;

function scheduleCallback(priorityLevel, callback) {
  const currentTime = getCurrentTime();
  const startTime = currentTime;
  
  let timeout;
  switch (priorityLevel) {
    case ImmediatePriority:
      timeout = -1;
      break;
    case UserBlockingPriority:
      timeout = 250;
      break;
    case NormalPriority:
      timeout = 5000;
      break;
    default:
      timeout = 10000;
      break;
  }
  
  const expirationTime = startTime + timeout;
  
  const newTask = {
    id: taskIdCounter++,
    callback,
    priorityLevel,
    startTime,
    expirationTime,
    sortIndex: -1
  };
  
  if (startTime > currentTime) {
    // 延迟任务
    newTask.sortIndex = startTime;
    push(timerQueue, newTask);
    
    if (peek(taskQueue) === null && newTask === peek(timerQueue)) {
      requestHostTimeout(handleTimeout, startTime - currentTime);
    }
  } else {
    // 立即执行任务
    newTask.sortIndex = expirationTime;
    push(taskQueue, newTask);
    
    if (!isHostCallbackScheduled && !isPerformingWork) {
      isHostCallbackScheduled = true;
      requestHostCallback(flushWork);
    }
  }
  
  return newTask;
}
```

## 完整示例

```javascript
// 简化版React
function MyReact() {
  let currentRoot = null;
  let workInProgressRoot = null;
  let nextUnitOfWork = null;
  
  function createElement(type, props, ...children) {
    return {
      type,
      props: {
        ...props,
        children: children.map(child =>
          typeof child === 'object' ? child : createTextElement(child)
        )
      }
    };
  }
  
  function render(element, container) {
    workInProgressRoot = {
      dom: container,
      props: { children: [element] },
      alternate: currentRoot
    };
    nextUnitOfWork = workInProgressRoot;
  }
  
  function workLoop(deadline) {
    let shouldYield = false;
    while (nextUnitOfWork && !shouldYield) {
      nextUnitOfWork = performUnitOfWork(nextUnitOfWork);
      shouldYield = deadline.timeRemaining() < 1;
    }
    
    if (!nextUnitOfWork && workInProgressRoot) {
      commitRoot();
    }
    
    requestIdleCallback(workLoop);
  }
  
  requestIdleCallback(workLoop);
  
  return { createElement, render };
}

const React = MyReact();

// 使用示例
const App = () => {
  return React.createElement('div', null, 'Hello React!');
};

React.render(React.createElement(App), document.getElementById('root'));
```