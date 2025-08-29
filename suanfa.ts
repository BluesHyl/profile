// 给你一个大小为 m x n 的矩阵 mat ，请以对角线遍历的顺序，用一个数组返回这个矩阵中的所有元素。
// 输入：mat = [[1,2,3],[4,5,6],[7,8,9]]  输出：[1,2,4,7,5,3,6,8,9]
// 输入：mat = [[1,2],[3,4]] 输出：[1,2,3,4]

// 优化版本1：统一坐标系统
function findDiagonalOrderOptimized(mat: number[][]): number[] {
  const m = mat.length;
  const n = mat[0].length;
  const result: number[] = [];
  
  // 总共有 m + n - 1 条对角线
  for (let diagonal = 0; diagonal < m + n - 1; diagonal++) {
    const isEvenDiagonal = diagonal % 2 === 0;
    const points: Array<[number, number]> = [];
    
    // 收集当前对角线上的所有坐标点
    for (let row = 0; row < m; row++) {
      const col = diagonal - row;
      if (col >= 0 && col < n) {
        points.push([row, col]);
      }
    }
    
    // 根据对角线奇偶性决定遍历方向
    if (!isEvenDiagonal) {
      points.reverse();
    }
    
    // 添加到结果数组
    for (const [row, col] of points) {
      result.push(mat[row][col]);
    }
  }
  
  return result;
}

// 优化版本2：直接计算边界（最高性能）
function findDiagonalOrderFast(mat: number[][]): number[] {
  const m = mat.length;
  const n = mat[0].length;
  const result: number[] = [];
  
  for (let diagonal = 0; diagonal < m + n - 1; diagonal++) {
    if (diagonal % 2 === 0) {
      // 偶数对角线：从下到上
      const startRow = Math.min(diagonal, m - 1);
      const startCol = diagonal - startRow;
      
      for (let row = startRow, col = startCol; row >= 0 && col < n; row--, col++) {
        result.push(mat[row][col]);
      }
    } else {
      // 奇数对角线：从上到下
      const startCol = Math.min(diagonal, n - 1);
      const startRow = diagonal - startCol;
      
      for (let row = startRow, col = startCol; row < m && col >= 0; row++, col--) {
        result.push(mat[row][col]);
      }
    }
  }
  
  return result;
}

// 优化版本3：预分配数组（内存优化）
function findDiagonalOrderPrealloc(mat: number[][]): number[] {
  const m = mat.length;
  const n = mat[0].length;
  const result = new Array<number>(m * n); // 预分配数组大小
  let index = 0;
  
  for (let diagonal = 0; diagonal < m + n - 1; diagonal++) {
    if (diagonal % 2 === 0) {
      // 偶数对角线
      const startRow = Math.min(diagonal, m - 1);
      const startCol = diagonal - startRow;
      
      for (let row = startRow, col = startCol; row >= 0 && col < n; row--, col++) {
        result[index++] = mat[row][col];
      }
    } else {
      // 奇数对角线
      const startCol = Math.min(diagonal, n - 1);
      const startRow = diagonal - startCol;
      
      for (let row = startRow, col = startCol; row < m && col >= 0; row++, col--) {
        result[index++] = mat[row][col];
      }
    }
  }
  
  return result;
}

function findDiagonalOrder(mat: number[][]): number[] {
  const m = mat.length;
  const n = mat[0].length;
  const result: number[] = [];
  
  for (let i = 0; i < m + n - 1; i++) {
    
    if (i % 2 === 0) {
      // 偶数对角线
      let j = Math.min(i, m - 1);
      let k = i - j;
      while (j >= 0 && k < n) {
        result.push(mat[j][k]);
        j--;
        k++;
      }
    } else {
      // 奇数对角线
      let j = Math.min(i, n - 1);
      let k = i - j;
      while (j >= 0 && k < m) {
        result.push(mat[k][j]);
        j--;
        k++;
      }
    }
  }
  return result;
}

// 性能测试和使用示例
const testMatrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];

console.log('=== 矩阵对角线遍历算法比较 ===');
console.log('输入矩阵:', testMatrix);

// 原始版本
const result1 = findDiagonalOrder(testMatrix);
console.log('\n原始版本结果:', result1);

// 优化版本1：统一坐标系统
const result2 = findDiagonalOrderOptimized(testMatrix);
console.log('优化版本1结果:', result2);

// 优化版本2：直接计算
const result3 = findDiagonalOrderFast(testMatrix);
console.log('优化版本2结果:', result3);

// 优化版本3：预分配数组
const result4 = findDiagonalOrderPrealloc(testMatrix);
console.log('优化版本3结果:', result4);

// 验证结果一致性
const allEqual = JSON.stringify(result1) === JSON.stringify(result2) && 
                JSON.stringify(result2) === JSON.stringify(result3) &&
                JSON.stringify(result3) === JSON.stringify(result4);
console.log('\n结果一致性验证:', allEqual ? '✅ 所有算法结果一致' : '❌ 结果不一致');

// 简单性能测试（大矩阵）
function performanceTest() {
  // 创建一个 100x100 的测试矩阵
  const bigMatrix: number[][] = [];
  for (let i = 0; i < 100; i++) {
    bigMatrix[i] = [];
    for (let j = 0; j < 100; j++) {
      bigMatrix[i][j] = i * 100 + j;
    }
  }
  
  console.log('\n=== 性能测试 (100x100 矩阵) ===');
  
  const algorithms = [
    { name: '原始版本', fn: findDiagonalOrder },
    { name: '优化版本1(统一坐标)', fn: findDiagonalOrderOptimized },
    { name: '优化版本2(直接计算)', fn: findDiagonalOrderFast },
    { name: '优化版本3(预分配)', fn: findDiagonalOrderPrealloc }
  ];
  
  algorithms.forEach(({ name, fn }) => {
    const start = performance.now();
    const result = fn(bigMatrix);
    const end = performance.now();
    console.log(`${name}: ${(end - start).toFixed(2)}ms (结果长度: ${result.length})`);
  });
}

// 运行性能测试
if (typeof performance !== 'undefined') {
  performanceTest();
} else {
  console.log('\n性能测试需要在浏览器或Node.js环境中运行');
}

// 额外测试用例
const result = findDiagonalOrder([[1, 2, 3, 4], [5,6,7,8], [9,10,11,12], [13, 14, 15, 16]]);
console.log('\n4x4矩阵测试结果:', result);

// ===== 俄罗斯套娃信封问题 (maxEnvelopes) =====
// 给你一个二维整数数组 envelopes ，其中 envelopes[i] = [wi, hi] ，表示第 i 个信封的宽度和高度。
// 当另一个信封的宽度和高度都比这个信封大的时候，这个信封就可以放进另一个信封里，如同俄罗斯套娃一样。
// 请计算 最多能有多少个 信封能组成一套俄罗斯套娃信封（即可以把一个信封放到另一个信封里面）。

// 原始版本：动态规划 O(n²)
function maxEnvelopes(envelopes: number[][]): number {
    if (!envelopes.length) return 0;
    
    // 按宽度升序，宽度相同时按高度降序排序
    envelopes.sort((a, b) => {
        if (a[0] !== b[0]) {
            return a[0] - b[0];  // 宽度升序
        }
        return b[1] - a[1];      // 高度降序
    });
    
    const n = envelopes.length;
    const dp = new Array(n).fill(1);
    
    for (let i = 1; i < n; i++) {
        for (let j = 0; j < i; j++) {
            if (envelopes[j][0] < envelopes[i][0] && envelopes[j][1] < envelopes[i][1]) {
                dp[i] = Math.max(dp[i], dp[j] + 1);
            }
        }
    }
    
    return Math.max(...dp);
}

// 优化版本1：转换为最长递增子序列 + 二分查找 O(n log n)
function maxEnvelopesOptimized(envelopes: number[][]): number {
    if (!envelopes.length) return 0;
    
    // 按宽度升序，宽度相同时按高度降序排序
    envelopes.sort((a, b) => {
        if (a[0] !== b[0]) {
            return a[0] - b[0];
        }
        return b[1] - a[1];
    });
    
    // 提取高度数组，求最长递增子序列
    const heights = envelopes.map(env => env[1]);
    return lengthOfLIS(heights);
}

// 最长递增子序列 - 二分查找版本
function lengthOfLIS(nums: number[]): number {
    const tails: number[] = [];
    
    for (const num of nums) {
        const pos = binarySearchLeft(tails, num);
        if (pos === tails.length) {
            tails.push(num);
        } else {
            tails[pos] = num;
        }
    }
    
    return tails.length;
}

// 二分查找 - 找到第一个大于等于target的位置
function binarySearchLeft(arr: number[], target: number): number {
    let left = 0;
    let right = arr.length;
    
    while (left < right) {
        const mid = Math.floor((left + right) / 2);
        if (arr[mid] < target) {
            left = mid + 1;
        } else {
            right = mid;
        }
    }
    
    return left;
}

// 优化版本2：内存优化 + 早期终止
function maxEnvelopesMemoryOptimized(envelopes: number[][]): number {
    if (!envelopes.length) return 0;
    
    // 原地排序，节省内存
    envelopes.sort((a, b) => a[0] !== b[0] ? a[0] - b[0] : b[1] - a[1]);
    
    const tails: number[] = [];
    let maxLen = 0;
    
    for (let i = 0; i < envelopes.length; i++) {
        const height = envelopes[i][1];
        
        // 优化的二分查找
        let pos = binarySearchOptimized(tails, height, maxLen);
        
        if (pos === tails.length) {
            tails.push(height);
            maxLen++;
        } else {
            tails[pos] = height;
        }
    }
    
    return maxLen;
}

// 优化的二分查找 - 使用已知的最大长度
function binarySearchOptimized(arr: number[], target: number, maxLen: number): number {
    let left = 0;
    let right = Math.min(arr.length, maxLen);
    
    while (left < right) {
        const mid = (left + right) >>> 1; // 使用无符号右移，性能更好
        if (arr[mid] < target) {
            left = mid + 1;
        } else {
            right = mid;
        }
    }
    
    return left;
}

// 优化版本3：预处理 + 缓存优化
function maxEnvelopesAdvanced(envelopes: number[][]): number {
    if (!envelopes.length) return 0;
    if (envelopes.length === 1) return 1;
    
    // 预处理：去重相同尺寸的信封
    const uniqueEnvelopes = new Map<string, number[]>();
    for (const env of envelopes) {
        const key = `${env[0]},${env[1]}`;
        if (!uniqueEnvelopes.has(key)) {
            uniqueEnvelopes.set(key, env);
        }
    }
    
    const processedEnvelopes = Array.from(uniqueEnvelopes.values());
    
    // 如果去重后数量显著减少，使用DP；否则使用二分查找
    if (processedEnvelopes.length <= 1000) {
        return maxEnvelopesDP(processedEnvelopes);
    } else {
        return maxEnvelopesOptimized(processedEnvelopes);
    }
}

// 小数据集的DP版本
function maxEnvelopesDP(envelopes: number[][]): number {
    envelopes.sort((a, b) => a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]);
    
    const n = envelopes.length;
    const dp = new Array(n).fill(1);
    let maxResult = 1;
    
    for (let i = 1; i < n; i++) {
        for (let j = 0; j < i; j++) {
            if (envelopes[j][0] < envelopes[i][0] && envelopes[j][1] < envelopes[i][1]) {
                dp[i] = Math.max(dp[i], dp[j] + 1);
            }
        }
        maxResult = Math.max(maxResult, dp[i]);
    }
    
    return maxResult;
}

// 测试和性能对比
function testMaxEnvelopes() {
    console.log('\n=== 俄罗斯套娃信封问题测试 ===');
    
    const testCases = [
        [[5,4],[6,4],[6,7],[2,3]], // 期望输出: 3
        [[1,1],[1,1],[1,1]],       // 期望输出: 1
        [[4,5],[4,6],[6,7],[2,3],[1,1]], // 期望输出: 4
        []  // 期望输出: 0
    ];
    
    testCases.forEach((testCase, index) => {
        console.log(`\n测试用例 ${index + 1}: ${JSON.stringify(testCase)}`);
        
        const result1 = maxEnvelopes([...testCase]); // 使用拷贝避免原地修改
        const result2 = maxEnvelopesOptimized([...testCase]);
        const result3 = maxEnvelopesMemoryOptimized([...testCase]);
        const result4 = maxEnvelopesAdvanced([...testCase]);
        
        console.log(`原始版本(DP): ${result1}`);
        console.log(`优化版本1(二分): ${result2}`);
        console.log(`优化版本2(内存): ${result3}`);
        console.log(`优化版本3(自适应): ${result4}`);
        
        const allEqual = result1 === result2 && result2 === result3 && result3 === result4;
        console.log(allEqual ? '✅ 所有结果一致' : '❌ 结果不一致');
    });
}

// 性能测试
function performanceTestEnvelopes() {
    console.log('\n=== 信封问题性能测试 ===');
    
    // 生成大数据集
    const largeTestCase: number[][] = [];
    for (let i = 0; i < 1000; i++) {
        largeTestCase.push([
            Math.floor(Math.random() * 1000) + 1,
            Math.floor(Math.random() * 1000) + 1
        ]);
    }
    
    const algorithms = [
        { name: '原始版本(DP O(n²))', fn: maxEnvelopes },
        { name: '优化版本1(二分 O(n log n))', fn: maxEnvelopesOptimized },
        { name: '优化版本2(内存优化)', fn: maxEnvelopesMemoryOptimized },
        { name: '优化版本3(自适应)', fn: maxEnvelopesAdvanced }
    ];
    
    algorithms.forEach(({ name, fn }) => {
        const testData = largeTestCase.map(env => [...env]); // 深拷贝
        const start = performance.now();
        const result = fn(testData);
        const end = performance.now();
        console.log(`${name}: ${(end - start).toFixed(2)}ms (结果: ${result})`);
    });
}

// 运行测试
testMaxEnvelopes();
if (typeof performance !== 'undefined') {
    performanceTestEnvelopes();
}



function insertSpaceToStr (str: string, arr: number[]) {
    let result = [];
    let newStr = ''
    for (let i = 0; i < arr.length + 1; i++) {
        if (i === 0) {
            newStr = str.slice(0, arr[i]);
        } else {
            newStr = str.slice(arr[i-1], arr[i]);
        }
        result.push(newStr)
    }
    return result.join(' ');
}
console.log(insertSpaceToStr("LeetcodeHelpsMeLearn", [8,13,15]))


/**
 * @param {string} s
 * @param {character} letter
 * @return {number}
 */
var percentageLetter = function(s, letter) {
    
    let count = 0;
    for(let i = 0; i < s.length; i++){
        if(s[i] === letter){
            count++;
        }
    }
    return Math.floor(count / s.length * 100);
};
console.log(percentageLetter("foobar", "o"))

/**
 * @param {string} s
 * @return {string}
 */
var frequencySort = function(s) {
    let map = new Map();
    for(let i = 0; i < s.length; i++){
        if(map.has(s[i])){
            map.set(s[i], map.get(s[i]) + 1);
        }else{
            map.set(s[i], 1);
        }
    }
    console.log([...map])
    return [...map].sort((a, b) => b[1] - a[1]).map(item => item[0].repeat(item[1])).join("");
};
console.log(frequencySort("tree"))


/**
 * @param {number[]} nums
 * @param {number} k
 * @return {number[]}
 */
var topKFrequent = function(nums, k) {
    let map = new Map()
    for (let i = 0; i < nums.length; i++) {
        if (map.has(nums[i])) { 
            map.set(nums[i], map.get(nums[i]) + 1);
        }else{
            map.set(nums[i], 1);
        }
    }
    const arr = [...map].sort((a, b) => b[1] - a[1]);
    return arr.slice(0, k).map(item => item[0]);
};

console.log(topKFrequent([1,2,1,2,1,2,3,1,3,2], 2))


/**
 * @param {number[]} nums1
 * @param {number[]} nums2
 * @return {number[]}
 */
var intersection = function(nums1, nums2) {
   return [...new Set(nums1.filter(item => nums2.includes(item)))]
};

console.log(intersection([1,2,2,1], [2,2]))



// 给你一个二维整数数组 envelopes ，其中 envelopes[i] = [wi, hi] ，表示第 i 个信封的宽度和高度。

//当另一个信封的宽度和高度都比这个信封大的时候，这个信封就可以放进另一个信封里，如同俄罗斯套娃一样。

//请计算 最多能有多少个 信封能组成一组“俄罗斯套娃”信封（即可以把一个信封放到另一个信封里面）。

//注意：不允许旋转信封。
