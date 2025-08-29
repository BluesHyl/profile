# Vue2 与 Vue3 区别详解

## 目录
1. [响应式系统差异](#响应式系统差异)
2. [Composition API vs Options API](#composition-api-vs-options-api)
3. [性能优化](#性能优化)
4. [TypeScript支持](#typescript支持)
5. [生命周期变化](#生命周期变化)
6. [其他重要变化](#其他重要变化)

## 响应式系统差异

### Vue2 - Object.defineProperty
```javascript
// Vue2响应式限制
const data = {
  list: [1, 2, 3],
  obj: { a: 1 }
};

// 无法检测数组变化
data.list[0] = 999; // 不会触发更新
data.list.length = 0; // 不会触发更新

// 无法检测对象新增属性
data.obj.b = 2; // 不会触发更新

// 需要使用特殊方法
Vue.set(data.obj, 'b', 2); // 正确方式
data.list.splice(0, 1, 999); // 正确方式
```

### Vue3 - Proxy
```javascript
// Vue3响应式优势
import { reactive } from 'vue';

const data = reactive({
  list: [1, 2, 3],
  obj: { a: 1 }
});

// 可以检测所有变化
data.list[0] = 999; // 会触发更新
data.list.length = 0; // 会触发更新
data.obj.b = 2; // 会触发更新

// 支持Map、Set等
const map = reactive(new Map());
const set = reactive(new Set());
```

## Composition API vs Options API

### Vue2 - Options API
```javascript
export default {
  data() {
    return {
      count: 0,
      message: 'Hello'
    };
  },
  
  computed: {
    doubleCount() {
      return this.count * 2;
    }
  },
  
  watch: {
    count(newVal, oldVal) {
      console.log(`count: ${oldVal} -> ${newVal}`);
    }
  },
  
  methods: {
    increment() {
      this.count++;
    }
  },
  
  mounted() {
    console.log('组件挂载完成');
  }
};
```

### Vue3 - Composition API
```javascript
import { ref, computed, watch, onMounted } from 'vue';

export default {
  setup() {
    // 响应式状态
    const count = ref(0);
    const message = ref('Hello');
    
    // 计算属性
    const doubleCount = computed(() => count.value * 2);
    
    // 监听器
    watch(count, (newVal, oldVal) => {
      console.log(`count: ${oldVal} -> ${newVal}`);
    });
    
    // 方法
    const increment = () => {
      count.value++;
    };
    
    // 生命周期
    onMounted(() => {
      console.log('组件挂载完成');
    });
    
    return {
      count,
      message,
      doubleCount,
      increment
    };
  }
};
```

### Composition函数复用
```javascript
// useCounter.js - 可复用的逻辑
import { ref, computed } from 'vue';

export function useCounter(initialValue = 0) {
  const count = ref(initialValue);
  
  const increment = () => count.value++;
  const decrement = () => count.value--;
  const reset = () => count.value = initialValue;
  
  const isEven = computed(() => count.value % 2 === 0);
  
  return {
    count,
    increment,
    decrement,
    reset,
    isEven
  };
}

// 在组件中使用
import { useCounter } from './useCounter';

export default {
  setup() {
    const { count, increment, isEven } = useCounter(10);
    
    return {
      count,
      increment,
      isEven
    };
  }
};
```

## 性能优化

### Vue2性能问题
```javascript
// Vue2中所有数据都是响应式的
export default {
  data() {
    return {
      // 即使不需要响应式，也会被处理
      staticConfig: { /* 大量静态配置 */ },
      list: [/* 大量数据 */]
    };
  }
};
```

### Vue3性能优化
```javascript
import { ref, shallowRef, markRaw, shallowReactive } from 'vue';

export default {
  setup() {
    // 只有需要的数据才响应式
    const count = ref(0);
    
    // 浅层响应式，只监听第一层
    const shallowObj = shallowReactive({
      nested: { deep: { value: 1 } }
    });
    
    // 标记为非响应式
    const staticData = markRaw({
      config: { /* 静态配置 */ }
    });
    
    // 浅层ref，内容不会响应式
    const shallowList = shallowRef([/* 大量数据 */]);
    
    return {
      count,
      shallowObj,
      staticData,
      shallowList
    };
  }
};
```

### 编译时优化
```vue
<!-- Vue3编译优化 -->
<template>
  <div>
    <!-- 静态节点会被提升 -->
    <h1>静态标题</h1>
    
    <!-- 动态节点会被标记 -->
    <p>{{ message }}</p>
    
    <!-- 事件监听器会被缓存 -->
    <button @click="handleClick">点击</button>
  </div>
</template>
```

## TypeScript支持

### Vue2 TypeScript支持
```typescript
// Vue2需要额外配置
import Vue from 'vue';
import { Component, Prop } from 'vue-property-decorator';

@Component
export default class MyComponent extends Vue {
  @Prop({ required: true })
  message!: string;
  
  count: number = 0;
  
  get doubleCount(): number {
    return this.count * 2;
  }
  
  increment(): void {
    this.count++;
  }
}
```

### Vue3 原生TypeScript支持
```typescript
// Vue3原生支持TypeScript
import { defineComponent, ref, computed, PropType } from 'vue';

interface User {
  id: number;
  name: string;
}

export default defineComponent({
  props: {
    user: {
      type: Object as PropType<User>,
      required: true
    }
  },
  
  setup(props) {
    const count = ref<number>(0);
    
    const doubleCount = computed<number>(() => count.value * 2);
    
    const increment = (): void => {
      count.value++;
    };
    
    return {
      count,
      doubleCount,
      increment
    };
  }
});
```

## 生命周期变化

### Vue2生命周期
```javascript
export default {
  beforeCreate() {},
  created() {},
  beforeMount() {},
  mounted() {},
  beforeUpdate() {},
  updated() {},
  beforeDestroy() {},
  destroyed() {}
};
```

### Vue3生命周期
```javascript
import { 
  onBeforeMount,
  onMounted,
  onBeforeUpdate,
  onUpdated,
  onBeforeUnmount,
  onUnmounted
} from 'vue';

export default {
  setup() {
    // setup相当于beforeCreate + created
    
    onBeforeMount(() => {
      console.log('beforeMount');
    });
    
    onMounted(() => {
      console.log('mounted');
    });
    
    onBeforeUpdate(() => {
      console.log('beforeUpdate');
    });
    
    onUpdated(() => {
      console.log('updated');
    });
    
    onBeforeUnmount(() => { // 改名
      console.log('beforeUnmount');
    });
    
    onUnmounted(() => { // 改名
      console.log('unmounted');
    });
  }
};
```

## 其他重要变化

### 1. 根元素变化
```vue
<!-- Vue2必须有根元素 -->
<template>
  <div>
    <header>...</header>
    <main>...</main>
  </div>
</template>

<!-- Vue3支持Fragment -->
<template>
  <header>...</header>
  <main>...</main>
</template>
```

### 2. 全局API变化
```javascript
// Vue2全局API
import Vue from 'vue';

Vue.component('MyComponent', {});
Vue.directive('my-directive', {});
Vue.use(MyPlugin);

new Vue({
  render: h => h(App)
}).$mount('#app');
```

```javascript
// Vue3应用实例API
import { createApp } from 'vue';

const app = createApp({});

app.component('MyComponent', {});
app.directive('my-directive', {});
app.use(MyPlugin);
app.mount('#app');
```

### 3. 自定义指令变化
```javascript
// Vue2指令钩子
Vue.directive('my-directive', {
  bind(el, binding) {},
  inserted(el, binding) {},
  update(el, binding) {},
  componentUpdated(el, binding) {},
  unbind(el, binding) {}
});

// Vue3指令钩子
app.directive('my-directive', {
  created(el, binding) {},    // 新增
  beforeMount(el, binding) {}, // 替代bind
  mounted(el, binding) {},     // 替代inserted
  beforeUpdate(el, binding) {}, // 新增
  updated(el, binding) {},     // 替代update + componentUpdated
  beforeUnmount(el, binding) {}, // 新增
  unmounted(el, binding) {}    // 替代unbind
});
```

## 迁移建议

### 渐进式迁移
1. **保持Vue2语法**：Vue3兼容大部分Vue2语法
2. **逐步使用Composition API**：在新功能中使用
3. **性能优化**：使用shallowRef、markRaw等优化API
4. **TypeScript支持**：逐步添加类型定义

### 最佳实践
```javascript
// 推荐的Vue3组件结构
import { defineComponent, ref, computed, watch } from 'vue';
import { useMyFeature } from './composables/useMyFeature';

export default defineComponent({
  name: 'MyComponent',
  
  props: {
    // 定义props
  },
  
  emits: ['update'], // 明确定义emit事件
  
  setup(props, { emit }) {
    // 响应式状态
    const state = ref('');
    
    // 计算属性
    const computedValue = computed(() => {
      return state.value.toUpperCase();
    });
    
    // 复用逻辑
    const { feature } = useMyFeature();
    
    // 监听器
    watch(state, (newVal) => {
      emit('update', newVal);
    });
    
    return {
      state,
      computedValue,
      feature
    };
  }
});
```