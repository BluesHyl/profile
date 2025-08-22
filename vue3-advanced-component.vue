<!-- Vue3 高级组件示例 -->
<template>
  <div class="advanced-component">
    <!-- 1. 动态组件与异步组件 -->
    <Suspense>
      <template #default>
        <component 
          :is="currentComponent" 
          v-bind="componentProps"
          @update="handleComponentUpdate"
        />
      </template>
      <template #fallback>
        <div class="loading-skeleton">Loading...</div>
      </template>
    </Suspense>

    <!-- 2. 高级插槽使用 -->
    <DataTable
      :data="tableData"
      :columns="tableColumns"
      v-model:pagination="pagination"
    >
      <template #header="{ column }">
        <div class="custom-header">
          {{ column.title }}
          <SortIcon 
            v-if="column.sortable" 
            :direction="getSortDirection(column.key)"
            @click="handleSort(column.key)"
          />
        </div>
      </template>
      
      <template #cell="{ row, column, value }">
        <component 
          :is="getCellComponent(column.type)"
          :value="value"
          :row="row"
          :column="column"
        />
      </template>
    </DataTable>

    <!-- 3. 高性能虚拟滚动列表 -->
    <VirtualList
      :items="largeDataset"
      :item-height="itemHeight"
      :container-height="400"
      v-slot="{ item, index }"
    >
      <ListItem 
        :key="item.id"
        :data="item"
        :index="index"
        @select="handleItemSelect"
      />
    </VirtualList>
  </div>
</template>

<script setup lang="ts">
import { 
  ref, 
  computed, 
  watch, 
  provide, 
  inject,
  onMounted, 
  onUnmounted,
  defineAsyncComponent,
  shallowRef,
  triggerRef,
  customRef,
  effectScope,
} from 'vue';

// 1. 高级Composition API使用
interface TableColumn {
  key: string;
  title: string;
  type: 'text' | 'number' | 'date' | 'action';
  sortable?: boolean;
  width?: number;
}

interface TableData {
  [key: string]: any;
}

interface Pagination {
  current: number;
  pageSize: number;
  total: number;
}

// 2. 自定义Composables
function useTableSort() {
  const sortConfig = ref<{ key: string; direction: 'asc' | 'desc' | null }>({
    key: '',
    direction: null
  });

  const handleSort = (key: string) => {
    if (sortConfig.value.key === key) {
      // 切换排序方向: asc -> desc -> null -> asc
      const directions: (typeof sortConfig.value.direction)[] = ['asc', 'desc', null];
      const currentIndex = directions.indexOf(sortConfig.value.direction);
      sortConfig.value.direction = directions[(currentIndex + 1) % directions.length];
    } else {
      sortConfig.value.key = key;
      sortConfig.value.direction = 'asc';
    }
  };

  const getSortDirection = (key: string) => {
    return sortConfig.value.key === key ? sortConfig.value.direction : null;
  };

  return {
    sortConfig: readonly(sortConfig),
    handleSort,
    getSortDirection
  };
}

// 3. 高级状态管理
function useAdvancedState<T>(initialValue: T) {
  let value = initialValue;
  let version = 0;
  const dep = new Set<() => void>();

  return customRef<T>((track, trigger) => ({
    get() {
      track();
      return value;
    },
    set(newValue: T) {
      if (newValue !== value) {
        value = newValue;
        version++;
        trigger();
        // 通知所有依赖
        dep.forEach(effect => effect());
      }
    }
  }));
}

// 4. 性能优化 - 响应式数据分层
const tableData = shallowRef<TableData[]>([]);
const tableColumns = ref<TableColumn[]>([
  { key: 'id', title: 'ID', type: 'number', sortable: true },
  { key: 'name', title: 'Name', type: 'text', sortable: true },
  { key: 'email', title: 'Email', type: 'text', sortable: true },
  { key: 'createdAt', title: 'Created At', type: 'date', sortable: true },
  { key: 'actions', title: 'Actions', type: 'action' }
]);

const pagination = ref<Pagination>({
  current: 1,
  pageSize: 20,
  total: 0
});

// 5. 异步组件和代码分割
const AsyncDataChart = defineAsyncComponent({
  loader: () => import('./DataChart.vue'),
  loadingComponent: () => import('./LoadingSkeleton.vue'),
  errorComponent: () => import('./ErrorBoundary.vue'),
  delay: 200,
  timeout: 3000
});

const currentComponent = computed(() => {
  // 动态选择组件
  switch (route.params.componentType) {
    case 'chart':
      return AsyncDataChart;
    case 'table':
      return DataTable;
    default:
      return 'div';
  }
});

// 6. 高级监听器和副作用管理
const scope = effectScope();

scope.run(() => {
  // 深度监听复杂对象
  watch(
    () => [tableData.value, pagination.value],
    async ([newData, newPagination], [oldData, oldPagination]) => {
      if (newPagination.current !== oldPagination?.current ||
          newPagination.pageSize !== oldPagination?.pageSize) {
        await fetchTableData();
      }
    },
    { deep: true, immediate: true }
  );

  // 监听路由变化
  watch(
    () => route.query,
    (newQuery) => {
      updateTableFilters(newQuery);
    },
    { immediate: true }
  );
});

// 7. 依赖注入系统
interface TableContext {
  loading: Ref<boolean>;
  error: Ref<string | null>;
  refresh: () => Promise<void>;
}

const tableContextKey = Symbol('tableContext');

provide<TableContext>(tableContextKey, {
  loading: computed(() => isLoading.value),
  error: computed(() => error.value),
  refresh: fetchTableData
});

// 8. 生命周期管理
onMounted(async () => {
  // 初始化数据
  await fetchTableData();
  
  // 设置性能监控
  setupPerformanceMonitoring();
  
  // 注册全局事件监听器
  window.addEventListener('resize', handleWindowResize);
});

onUnmounted(() => {
  // 清理副作用
  scope.stop();
  window.removeEventListener('resize', handleWindowResize);
  
  // 取消进行中的请求
  abortController.abort();
});

// 9. 错误处理和边界情况
const { handleSort, getSortDirection } = useTableSort();
const isLoading = ref(false);
const error = ref<string | null>(null);
const abortController = new AbortController();

const fetchTableData = async () => {
  try {
    isLoading.value = true;
    error.value = null;
    
    const response = await fetch('/api/table-data', {
      signal: abortController.signal,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pagination: pagination.value,
        sort: sortConfig.value,
        filters: filters.value
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    
    // 使用shallowRef避免深度响应式
    tableData.value = result.data;
    pagination.value.total = result.total;
    
    // 手动触发更新
    triggerRef(tableData);
    
  } catch (err) {
    if (err.name !== 'AbortError') {
      error.value = err instanceof Error ? err.message : 'Unknown error';
      console.error('Failed to fetch table data:', err);
    }
  } finally {
    isLoading.value = false;
  }
};

// 10. 组件通信和事件处理
const emit = defineEmits<{
  update: [data: TableData[]];
  sort: [config: { key: string; direction: string }];
  paginate: [pagination: Pagination];
}>();

const handleComponentUpdate = (data: TableData[]) => {
  emit('update', data);
};

const handleItemSelect = (item: TableData, index: number) => {
  // 处理项目选择逻辑
  console.log('Selected item:', item, 'at index:', index);
};

// 11. 性能优化工具函数
const getCellComponent = (type: string) => {
  const componentMap = {
    text: 'span',
    number: 'span',
    date: 'time',
    action: 'div'
  };
  return componentMap[type] || 'span';
};

const handleWindowResize = debounce(() => {
  // 处理窗口大小变化
  recalculateLayout();
}, 300);

const setupPerformanceMonitoring = () => {
  // 监控组件渲染性能
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.name.includes('vue-component')) {
        console.log(`Component ${entry.name} render time:`, entry.duration);
      }
    }
  });
  
  observer.observe({ entryTypes: ['measure'] });
};
</script>

<style scoped>
.advanced-component {
  display: grid;
  gap: 1rem;
  padding: 1rem;
}

.loading-skeleton {
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: loading 1.5s infinite;
}

@keyframes loading {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.custom-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 600;
}

/* 使用CSS Grid进行响应式布局 */
@container (min-width: 768px) {
  .advanced-component {
    grid-template-columns: 1fr 300px;
  }
}
</style>