interface Options {
    el: string | HTMLElement;
}
interface VueCls {
    options: Options;
    init: () => void;
}
interface VNode {
    tag: string;
    text?: string;
    style?: Record<string, string>;
    children?: Array<VNode>
}
class Dom {
    constructor() {}
    createElement(tag: string): HTMLElement {
        return document.createElement(tag);
    }
    setText(el: HTMLElement, text: string | null): void {
        el.textContent = text;
    }
    setStyle(el: HTMLElement, style: Record<string, string>): void {
        Object.keys(style).forEach((key) => {
            if (el.style[key] !== undefined) {
                el.style[key] = style[key]
            }
        })
    }
    render(data: VNode) {
        const root = document.createElement(data.tag)
         this.setText(root, data.text);
         data.style && this.setStyle(root, data.style);
        if (data.children && Array.isArray(data.children)) {
            data.children.forEach((item) => {
                let child = this.render(item)
                root.appendChild(child);
            })
        }
        return root;
    }
}

class Vue extends Dom implements VueCls {
    options: Options;
    constructor(options: Options) {
        super()
        this.options = options;
        this.init();
    }
    init(): void {
        let data: VNode = {
            tag: 'div',
            text: 'Hello, Vue!',
            children: [
                {
                    tag: 'span',
                    text: ''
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
                            text: 'Vue is awesome!',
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
         const app = typeof this.options.el === 'string' ? document.querySelector(this.options.el) : this.options.el;
         const dom = this.render(data);
         app?.appendChild(dom);
    }
}

new Vue({ el: '#app' });