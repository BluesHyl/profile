// 现代前端工程化配置 - Vite + TypeScript + 性能优化

// vite.config.ts - 高性能构建配置
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { analyzer } from 'vite-bundle-analyzer';
import { visualizer } from 'rollup-plugin-visualizer';
import { compression } from 'vite-plugin-compression';
import { createHtmlPlugin } from 'vite-plugin-html';

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  
  return {
    // 开发服务器优化
    server: {
      port: 3000,
      host: true,
      cors: true,
      hmr: {
        overlay: true,
      },
      // 代理配置
      proxy: {
        '/api': {
          target: env.VITE_API_BASE_URL,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },

    // 路径别名
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
        '@components': resolve(__dirname, 'src/components'),
        '@utils': resolve(__dirname, 'src/utils'),
        '@stores': resolve(__dirname, 'src/stores'),
        '@types': resolve(__dirname, 'src/types'),
      },
    },

    // 插件配置
    plugins: [
      vue({
        // Vue SFC 优化
        template: {
          compilerOptions: {
            // 自定义元素跳过
            isCustomElement: (tag) => tag.startsWith('custom-'),
          },
        },
      }),
      
      react({
        // React Fast Refresh
        fastRefresh: true,
        // JSX 运行时优化
        jsxRuntime: 'automatic',
      }),

      // HTML 模板处理
      createHtmlPlugin({
        minify: command === 'build',
        inject: {
          data: {
            title: env.VITE_APP_TITLE,
            description: env.VITE_APP_DESCRIPTION,
          },
        },
      }),

      // 生产环境优化插件
      ...(command === 'build' ? [
        // Gzip 压缩
        compression({
          algorithm: 'gzip',
          ext: '.gz',
        }),
        
        // Brotli 压缩
        compression({
          algorithm: 'brotliCompress',
          ext: '.br',
        }),

        // 包大小分析
        visualizer({
          filename: 'dist/stats.html',
          open: true,
          gzipSize: true,
          brotliSize: true,
        }),

        // 交互式包分析
        analyzer({
          analyzerMode: 'static',
          openAnalyzer: false,
        }),
      ] : []),
    ],

    // 构建优化
    build: {
      target: 'esnext',
      outDir: 'dist',
      assetsDir: 'assets',
      sourcemap: mode === 'development',
      minify: 'esbuild',
      
      // 代码分割策略
      rollupOptions: {
        output: {
          // 手动代码分割
          manualChunks: {
            // 框架核心
            'vendor-react': ['react', 'react-dom'],
            'vendor-vue': ['vue', '@vue/runtime-dom'],
            
            // UI 组件库
            'vendor-ui': ['antd', 'element-plus'],
            
            // 工具库
            'vendor-utils': ['lodash-es', 'dayjs', 'axios'],
            
            // 图表库
            'vendor-charts': ['echarts', 'chart.js'],
          },
          
          // 文件命名策略
          chunkFileNames: (chunkInfo) => {
            const facadeModuleId = chunkInfo.facadeModuleId 
              ? chunkInfo.facadeModuleId.split('/').pop().replace(/\.\w+$/, '') 
              : 'chunk';
            return `js/${facadeModuleId}-[hash].js`;
          },
          assetFileNames: (assetInfo) => {
            const info = assetInfo.name.split('.');
            const extType = info[info.length - 1];
            
            if (/\.(mp4|webm|ogg|mp3|wav|flac|aac)(\?.*)?$/i.test(assetInfo.name)) {
              return `media/[name]-[hash][extname]`;
            }
            if (/\.(png|jpe?g|gif|svg)(\?.*)?$/.test(assetInfo.name)) {
              return `images/[name]-[hash][extname]`;
            }
            if (/\.(woff2?|eot|ttf|otf)(\?.*)?$/i.test(assetInfo.name)) {
              return `fonts/[name]-[hash][extname]`;
            }
            return `${extType}/[name]-[hash][extname]`;
          },
        },
        
        // 外部依赖
        external: (id) => {
          // CDN 引入的库
          return ['react', 'react-dom', 'vue'].includes(id);
        },
      },

      // 压缩配置
      terserOptions: {
        compress: {
          drop_console: true,
          drop_debugger: true,
          pure_funcs: ['console.log'],
        },
      },

      // 构建性能配置
      chunkSizeWarningLimit: 1000,
      reportCompressedSize: false,
    },

    // CSS 优化
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `@import "@/styles/variables.scss";`,
        },
      },
      modules: {
        generateScopedName: '[name]__[local]___[hash:base64:5]',
      },
      postcss: {
        plugins: [
          require('autoprefixer'),
          require('cssnano')({
            preset: 'default',
          }),
        ],
      },
    },

    // 优化依赖预构建
    optimizeDeps: {
      include: [
        'vue',
        'react',
        'react-dom',
        'lodash-es',
        'axios',
      ],
      exclude: ['@vueuse/core'],
    },

    // ESBuild 配置
    esbuild: {
      target: 'esnext',
      drop: command === 'build' ? ['console', 'debugger'] : [],
    },

    // 定义环境变量
    define: {
      __APP_VERSION__: JSON.stringify(process.env.npm_package_version),
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    },
  };
});

// webpack.config.js - 高级 Webpack 配置（备选方案）
const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');
const { BundleAnalyzerPlugin } = require('webpack-bundle-analyzer');
const WorkboxPlugin = require('workbox-webpack-plugin');

module.exports = (env, argv) => {
  const isProduction = argv.mode === 'production';
  
  return {
    entry: {
      main: './src/index.ts',
      vendor: ['react', 'react-dom', 'lodash'],
    },

    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: isProduction 
        ? 'js/[name].[contenthash:8].js' 
        : 'js/[name].js',
      chunkFilename: isProduction 
        ? 'js/[name].[contenthash:8].chunk.js' 
        : 'js/[name].chunk.js',
      clean: true,
      publicPath: '/',
    },

    // 高级代码分割
    optimization: {
      splitChunks: {
        chunks: 'all',
        cacheGroups: {
          default: {
            minChunks: 2,
            priority: -20,
            reuseExistingChunk: true,
          },
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name: 'vendors',
            priority: -10,
            chunks: 'all',
          },
          react: {
            test: /[\\/]node_modules[\\/](react|react-dom)[\\/]/,
            name: 'react',
            priority: 20,
            chunks: 'all',
          },
          commons: {
            test: /[\\/]src[\\/]utils[\\/]/,
            name: 'commons',
            priority: 10,
            chunks: 'all',
          },
        },
      },
      
      // 运行时代码分离
      runtimeChunk: {
        name: 'runtime',
      },

      // 压缩配置
      minimizer: [
        new TerserPlugin({
          terserOptions: {
            compress: {
              drop_console: isProduction,
              drop_debugger: isProduction,
            },
          },
        }),
        new CssMinimizerPlugin(),
      ],
    },

    module: {
      rules: [
        // TypeScript 处理
        {
          test: /\.tsx?$/,
          use: [
            {
              loader: 'ts-loader',
              options: {
                transpileOnly: true,
                configFile: 'tsconfig.json',
              },
            },
          ],
          exclude: /node_modules/,
        },

        // 样式处理
        {
          test: /\.s?css$/,
          use: [
            isProduction ? MiniCssExtractPlugin.loader : 'style-loader',
            {
              loader: 'css-loader',
              options: {
                modules: {
                  auto: true,
                  localIdentName: '[name]__[local]--[hash:base64:5]',
                },
              },
            },
            'postcss-loader',
            'sass-loader',
          ],
        },

        // 资源处理
        {
          test: /\.(png|jpe?g|gif|svg)$/,
          type: 'asset',
          parser: {
            dataUrlCondition: {
              maxSize: 8 * 1024, // 8kb
            },
          },
          generator: {
            filename: 'images/[name].[hash:8][ext]',
          },
        },
      ],
    },

    plugins: [
      new HtmlWebpackPlugin({
        template: './public/index.html',
        minify: isProduction,
      }),

      ...(isProduction ? [
        new MiniCssExtractPlugin({
          filename: 'css/[name].[contenthash:8].css',
          chunkFilename: 'css/[name].[contenthash:8].chunk.css',
        }),

        // PWA 支持
        new WorkboxPlugin.GenerateSW({
          clientsClaim: true,
          skipWaiting: true,
          runtimeCaching: [{
            urlPattern: /^https:\/\/api\./,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 5 * 60, // 5 minutes
              },
            },
          }],
        }),

        // 包大小分析
        process.env.ANALYZE && new BundleAnalyzerPlugin(),
      ].filter(Boolean) : []),

      // 环境变量
      new webpack.DefinePlugin({
        'process.env.NODE_ENV': JSON.stringify(argv.mode),
        __VERSION__: JSON.stringify(require('./package.json').version),
      }),
    ],

    // 开发服务器
    devServer: {
      port: 3000,
      hot: true,
      historyApiFallback: true,
      proxy: {
        '/api': {
          target: 'http://localhost:8080',
          changeOrigin: true,
        },
      },
    },

    resolve: {
      extensions: ['.tsx', '.ts', '.js', '.jsx'],
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
  };
};