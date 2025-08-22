type Options1 = {
  el: string | HTMLElement;
  data: {
    [key: string]: any;
  };
}
interface VueCls1 {
  options: Options1;
  init: () => void;
}

interface ElementData {
  tag: string;
  text?: string;
  children?: ElementData[];
  style?: Record<string, string>;
}

class Dom1 {
  createElement(tag: string): HTMLElement {
    return document.createElement(tag);
  }
  setText(el: HTMLElement, text: string): void {
    el.textContent = text;
  }
  setStyle(el: HTMLElement, style?: Record<string, string>): void {
    if (!style) return;
    for (const key in style) {
      // 使用索引签名访问样式属性
      // const styleKey = key as unknown as keyof CSSStyleDeclaration;
      el.style[key] = style[key] as string;
    }
  }
  render(el: ElementData): HTMLElement {
    const root = this.createElement(el.tag);
    if (el.text) {
      this.setText(root, el.text);
    }
    this.setStyle(root, el.style);
    if (el.children && Array.isArray(el.children)) {
      el.children.forEach((item) => {
        let child = this.render(item);
        root.appendChild(child);
      });
    }
    return root;
  }
}

class MyVue extends Dom1 implements VueCls1 {
  options: Options1;
  reactiveData: { [key: string]: any } = {};
  
  constructor(options?: Options1) {
    super()
    this.options = options || { el: '', data: {} };
    // 将原始数据转换为响应式数据
    if (options && options.data) {
      this.reactiveData = options.data;
    }
    this.init();
  }
  
  init() {
    if (!this.options || !this.options.el) {
      console.error('Options or element not provided');
      return;
    }
    
    const app = typeof this.options.el === 'string' ? document.querySelector(this.options.el) : this.options.el;
    // 清除容器内容
    if (app) {
      app.innerHTML = '';
    }
    
    let data: ElementData = {
      tag: 'div',
      text: 'Hello, Vue!',
      children: [
        {
          tag: 'span',
          text: `${this.reactiveData.msg}` // 使用响应式数据
        },
        {
          tag: 'h1',
          text: 'Vue is awesome!',
          children: [
            {
              tag: 'span',
              text: 'This is span'
            },
            {
              tag: 'h1',
              text: `${this.reactiveData.user.name}-------${this.reactiveData.user.age}`,
              style: {
                color: 'red',
                padding: '20px',
                'background-color': '#f0f0f0',
                ['font-weight']: 'bold',
              }
            },
          ]
          
        },
      ]
    }
    app && app.appendChild(this.render(data));
  }
}
// 创建一个工厂函数来生成响应式对象
function createReactive(data: { [key: string]: any }, vueInstance?: MyVue): { [key: string]: any } {
  return new Proxy(data, {
    get(target, prop: string | symbol) {
      return Reflect.get(target, prop);
    },
    set(target, prop: string | symbol, value) {
      const result = Reflect.set(target, prop, value);
      // 如果提供了 Vue 实例，则调用其 init 方法
      if (vueInstance) {
        vueInstance.init();
      }
      return result;
    }
  });
}

const reactiveData = {
  msg: '哈哈哈哈',
  user: { name: '张三', age: 20 },
};

// 创建 Vue 实例
const Instance = new MyVue({
  el: '#app',
  data: reactiveData
});

// 将响应式数据与 Vue 实例关联
const linkedReactiveData = createReactive(reactiveData, Instance);
setInterval(() => {
  // 使用响应式数据进行更新
  linkedReactiveData.user.age++;
  linkedReactiveData.user.name = '李四';
  linkedReactiveData.msg = '我变了';
}, 1000);