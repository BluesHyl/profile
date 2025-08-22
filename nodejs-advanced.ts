// V8 引擎和 Node.js 底层技术示例

// 1. V8 引擎优化技巧
class V8Optimizations {
  // 隐藏类优化 - 保持对象形状一致
  static createOptimizedObject() {
    // ✅ 良好的实践 - 对象形状一致
    class User {
      constructor(name: string, age: number, email: string) {
        this.name = name;     // 始终在相同位置
        this.age = age;       // 始终在相同位置  
        this.email = email;   // 始终在相同位置
      }
      
      name: string;
      age: number;
      email: string;
    }
    
    return new User('John', 25, 'john@example.com');
  }

  // ❌ 避免动态属性添加
  static avoidDynamicProperties() {
    const obj: any = { name: 'John' };
    // 这会破坏隐藏类优化
    obj.age = 25;        // 新的隐藏类
    obj.email = 'test';  // 又一个新的隐藏类
    delete obj.age;      // 进入字典模式，性能很差
    
    return obj;
  }

  // 数组优化 - 使用类型化数组
  static optimizedArrayOperations() {
    // ✅ 对于数值计算，使用类型化数组
    const buffer = new ArrayBuffer(1024 * 4); // 4KB
    const int32Array = new Int32Array(buffer);
    const float64Array = new Float64Array(buffer);
    
    // 批量操作，减少函数调用开销
    for (let i = 0; i < 100; i++) {
      int32Array[i] = i * 2;
    }
    
    return { int32Array, float64Array };
  }

  // 内联缓存优化
  static monomorphicFunction(obj: { value: number }) {
    // 保持函数单态性，V8可以内联缓存
    return obj.value * 2;
  }

  // ❌ 避免多态函数
  static polymorphicFunction(obj: any) {
    // 多态函数难以优化
    return obj.value * 2;
  }

  // 字符串优化
  static stringOptimizations() {
    // ✅ 使用模板字符串，V8会优化
    const name = 'John';
    const age = 25;
    const message = `Hello ${name}, you are ${age} years old`;
    
    // ✅ 对于大量字符串拼接，使用数组
    const parts: string[] = [];
    for (let i = 0; i < 1000; i++) {
      parts.push(`Item ${i}`);
    }
    const result = parts.join('');
    
    return { message, result };
  }

  // 数字优化 - 使用 SMI (Small Integer)
  static numberOptimizations() {
    // ✅ SMI 范围内的整数（-2^30 到 2^30-1）性能最好
    const smiNumber = 1000000;
    
    // ❌ 超出 SMI 范围会装箱为 HeapNumber
    const heapNumber = 2147483648;
    
    // ✅ 避免 NaN 和 Infinity
    const validNumber = isFinite(smiNumber) ? smiNumber : 0;
    
    return { smiNumber, heapNumber, validNumber };
  }
}

// 2. libuv 事件循环深度理解
class EventLoopOptimization {
  // 事件循环阶段理解
  static demonstrateEventLoopPhases() {
    console.log('=== Event Loop Phases Demo ===');
    
    // Timer phase
    setTimeout(() => console.log('Timer 1'), 0);
    setTimeout(() => console.log('Timer 2'), 0);
    
    // Pending callbacks phase
    process.nextTick(() => console.log('Next Tick 1'));
    
    // Poll phase
    setImmediate(() => console.log('Immediate 1'));
    setImmediate(() => console.log('Immediate 2'));
    
    // Check phase
    process.nextTick(() => console.log('Next Tick 2'));
    
    // Promise microtasks
    Promise.resolve().then(() => console.log('Promise 1'));
    Promise.resolve().then(() => console.log('Promise 2'));
    
    console.log('Synchronous');
  }

  // 高性能异步I/O操作
  static async optimizedFileOperations() {
    const fs = require('fs').promises;
    const path = require('path');
    
    try {
      // ✅ 并行读取多个文件
      const files = ['file1.txt', 'file2.txt', 'file3.txt'];
      const fileContents = await Promise.all(
        files.map(file => fs.readFile(path.join(__dirname, file), 'utf8'))
      );
      
      // ✅ 使用流处理大文件
      const { createReadStream, createWriteStream } = require('fs');
      const { pipeline } = require('stream').promises;
      
      await pipeline(
        createReadStream('large-input.txt'),
        // 转换流
        new (require('stream').Transform)({
          transform(chunk, encoding, callback) {
            // 处理数据块
            const processed = chunk.toString().toUpperCase();
            callback(null, processed);
          }
        }),
        createWriteStream('large-output.txt')
      );
      
      return fileContents;
    } catch (error) {
      console.error('File operation failed:', error);
      throw error;
    }
  }

  // 线程池优化
  static optimizeThreadPoolUsage() {
    const crypto = require('crypto');
    const util = require('util');
    
    // 调整线程池大小
    process.env.UV_THREADPOOL_SIZE = '16';
    
    // CPU 密集型任务
    const pbkdf2 = util.promisify(crypto.pbkdf2);
    
    async function performCPUIntensiveTask() {
      const tasks = [];
      for (let i = 0; i < 10; i++) {
        tasks.push(
          pbkdf2('password', 'salt', 100000, 64, 'sha512')
        );
      }
      
      const results = await Promise.all(tasks);
      return results;
    }
    
    return performCPUIntensiveTask();
  }
}

// 3. Node.js 底层 API 高级使用
class NodeInternals {
  // 缓冲区和二进制数据处理
  static bufferOptimizations() {
    // ✅ 预分配缓冲区避免频繁分配
    const bufferPool = Buffer.allocUnsafe(1024 * 1024); // 1MB pool
    let offset = 0;
    
    function getBuffer(size: number): Buffer {
      if (offset + size > bufferPool.length) {
        offset = 0; // 重置池
      }
      const buf = bufferPool.slice(offset, offset + size);
      offset += size;
      return buf;
    }
    
    // ✅ 使用 Buffer.from 而不是 new Buffer
    const stringBuffer = Buffer.from('Hello World', 'utf8');
    
    // ✅ 零拷贝操作
    const view1 = stringBuffer.slice(0, 5);  // 不会复制数据
    const view2 = stringBuffer.slice(6);     // 共享底层内存
    
    return { getBuffer, stringBuffer, view1, view2 };
  }

  // 流的高级应用
  static advancedStreamUsage() {
    const { Readable, Writable, Transform, pipeline } = require('stream');
    
    // 自定义可读流
    class DataStream extends Readable {
      private current = 0;
      private max = 1000000;
      
      _read() {
        if (this.current < this.max) {
          const data = JSON.stringify({ id: this.current, value: Math.random() });
          this.push(data + '\n');
          this.current++;
        } else {
          this.push(null); // 结束流
        }
      }
    }
    
    // 高性能转换流
    class JSONParseTransform extends Transform {
      constructor() {
        super({ objectMode: true });
      }
      
      _transform(chunk: Buffer, encoding: string, callback: Function) {
        try {
          const lines = chunk.toString().split('\n').filter(Boolean);
          for (const line of lines) {
            const data = JSON.parse(line);
            this.push(data);
          }
          callback();
        } catch (error) {
          callback(error);
        }
      }
    }
    
    // 批处理写入流
    class BatchWriteStream extends Writable {
      private batch: any[] = [];
      private batchSize = 100;
      
      constructor() {
        super({ objectMode: true });
      }
      
      _write(chunk: any, encoding: string, callback: Function) {
        this.batch.push(chunk);
        
        if (this.batch.length >= this.batchSize) {
          this.processBatch();
        }
        
        callback();
      }
      
      _final(callback: Function) {
        if (this.batch.length > 0) {
          this.processBatch();
        }
        callback();
      }
      
      private processBatch() {
        // 批量处理数据
        console.log(`Processing batch of ${this.batch.length} items`);
        // 实际处理逻辑...
        this.batch = [];
      }
    }
    
    return { DataStream, JSONParseTransform, BatchWriteStream };
  }

  // 集群和进程管理
  static clusterOptimization() {
    const cluster = require('cluster');
    const numCPUs = require('os').cpus().length;
    
    if (cluster.isMaster) {
      console.log(`Master ${process.pid} is running`);
      
      // 启动工作进程
      for (let i = 0; i < numCPUs; i++) {
        cluster.fork();
      }
      
      // 工作进程管理
      cluster.on('exit', (worker: any, code: number, signal: string) => {
        console.log(`Worker ${worker.process.pid} died`);
        
        // 自动重启崩溃的工作进程
        if (code !== 0 && !worker.exitedAfterDisconnect) {
          console.log('Starting a new worker');
          cluster.fork();
        }
      });
      
      // 优雅关闭
      process.on('SIGTERM', () => {
        console.log('Master received SIGTERM');
        
        for (const id in cluster.workers) {
          cluster.workers[id]?.kill();
        }
      });
      
    } else {
      // 工作进程代码
      console.log(`Worker ${process.pid} started`);
      
      // 实际的应用逻辑
      require('http').createServer((req: any, res: any) => {
        res.writeHead(200);
        res.end('Hello from worker ' + process.pid);
      }).listen(8000);
    }
  }

  // 内存管理和垃圾回收
  static memoryManagement() {
    // 监控内存使用
    function getMemoryUsage() {
      const usage = process.memoryUsage();
      return {
        rss: `${Math.round(usage.rss / 1024 / 1024 * 100) / 100} MB`,
        heapTotal: `${Math.round(usage.heapTotal / 1024 / 1024 * 100) / 100} MB`,
        heapUsed: `${Math.round(usage.heapUsed / 1024 / 1024 * 100) / 100} MB`,
        external: `${Math.round(usage.external / 1024 / 1024 * 100) / 100} MB`,
      };
    }
    
    // 定期内存监控
    const memoryMonitor = setInterval(() => {
      const usage = getMemoryUsage();
      console.log('Memory Usage:', usage);
      
      // 内存使用超过阈值时告警
      const heapUsed = parseFloat(usage.heapUsed);
      if (heapUsed > 500) { // 500MB
        console.warn('High memory usage detected!');
        
        // 可以触发手动垃圾回收（生产环境慎用）
        if (global.gc) {
          global.gc();
        }
      }
    }, 30000); // 每30秒检查一次
    
    // 清理监控器
    setTimeout(() => {
      clearInterval(memoryMonitor);
    }, 300000); // 5分钟后停止
    
    return { getMemoryUsage };
  }
}

// 4. 性能剖析和调优
class PerformanceProfiling {
  // CPU 性能剖析
  static profileCPUUsage() {
    const inspector = require('inspector');
    const fs = require('fs');
    
    // 启动 CPU 剖析
    function startCPUProfile() {
      const session = new inspector.Session();
      session.connect();
      
      session.post('Profiler.enable', () => {
        session.post('Profiler.start', () => {
          console.log('CPU profiling started');
        });
      });
      
      return session;
    }
    
    // 停止并保存剖析结果
    function stopCPUProfile(session: any) {
      session.post('Profiler.stop', (err: any, { profile }: any) => {
        if (!err) {
          fs.writeFileSync('cpu-profile.cpuprofile', JSON.stringify(profile));
          console.log('CPU profile saved to cpu-profile.cpuprofile');
        }
        session.disconnect();
      });
    }
    
    return { startCPUProfile, stopCPUProfile };
  }

  // 堆内存分析
  static analyzeHeapMemory() {
    const v8 = require('v8');
    const fs = require('fs');
    
    // 获取堆统计信息
    function getHeapStatistics() {
      return v8.getHeapStatistics();
    }
    
    // 生成堆快照
    function takeHeapSnapshot() {
      const snapshot = v8.writeHeapSnapshot();
      console.log(`Heap snapshot saved to ${snapshot}`);
      return snapshot;
    }
    
    // 获取堆空间统计
    function getHeapSpaceStatistics() {
      return v8.getHeapSpaceStatistics();
    }
    
    return {
      getHeapStatistics,
      takeHeapSnapshot,
      getHeapSpaceStatistics
    };
  }

  // 事件循环延迟监控
  static monitorEventLoopLag() {
    const { performance } = require('perf_hooks');
    
    let start = performance.now();
    const lag: number[] = [];
    
    function measureLag() {
      const delta = performance.now() - start;
      lag.push(delta);
      
      // 保持最近100个测量值
      if (lag.length > 100) {
        lag.shift();
      }
      
      start = performance.now();
      setImmediate(measureLag);
    }
    
    measureLag();
    
    function getEventLoopLag() {
      if (lag.length === 0) return 0;
      
      const avgLag = lag.reduce((a, b) => a + b, 0) / lag.length;
      const maxLag = Math.max(...lag);
      
      return { avgLag, maxLag, samples: lag.length };
    }
    
    return getEventLoopLag;
  }
}

// 使用示例
export function demonstrateBottomLayerTechnologies() {
  console.log('=== V8 引擎优化 ===');
  const v8Opts = V8Optimizations.createOptimizedObject();
  console.log('Optimized object:', v8Opts);
  
  console.log('\n=== 事件循环演示 ===');
  EventLoopOptimization.demonstrateEventLoopPhases();
  
  console.log('\n=== Node.js 内部机制 ===');
  const nodeInternals = NodeInternals.bufferOptimizations();
  console.log('Buffer optimizations ready');
  
  console.log('\n=== 性能剖析 ===');
  const profiling = PerformanceProfiling.analyzeHeapMemory();
  console.log('Heap statistics:', profiling.getHeapStatistics());
  
  const lagMonitor = PerformanceProfiling.monitorEventLoopLag();
  setTimeout(() => {
    console.log('Event loop lag:', lagMonitor());
  }, 1000);
}

export {
  V8Optimizations,
  EventLoopOptimization,
  NodeInternals,
  PerformanceProfiling
};