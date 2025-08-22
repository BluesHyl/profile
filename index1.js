var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
var Dom1 = /** @class */ (function () {
    function Dom1() {
    }
    Dom1.prototype.createElement = function (tag) {
        return document.createElement(tag);
    };
    Dom1.prototype.setText = function (el, text) {
        el.textContent = text;
    };
    Dom1.prototype.setStyle = function (el, style) {
        if (!style)
            return;
        for (var key in style) {
            // 使用索引签名访问样式属性
            // const styleKey = key as unknown as keyof CSSStyleDeclaration;
            el.style[key] = style[key];
        }
    };
    Dom1.prototype.render = function (el) {
        var _this = this;
        var root = this.createElement(el.tag);
        if (el.text) {
            this.setText(root, el.text);
        }
        this.setStyle(root, el.style);
        if (el.children && Array.isArray(el.children)) {
            el.children.forEach(function (item) {
                var child = _this.render(item);
                root.appendChild(child);
            });
        }
        return root;
    };
    return Dom1;
}());
var MyVue = /** @class */ (function (_super) {
    __extends(MyVue, _super);
    function MyVue(options) {
        var _this = _super.call(this) || this;
        _this.reactiveData = {};
        _this.options = options || { el: '', data: {} };
        // 将原始数据转换为响应式数据
        if (options && options.data) {
            _this.reactiveData = options.data;
        }
        _this.init();
        return _this;
    }
    MyVue.prototype.init = function () {
        var _a;
        if (!this.options || !this.options.el) {
            console.error('Options or element not provided');
            return;
        }
        var app = typeof this.options.el === 'string' ? document.querySelector(this.options.el) : this.options.el;
        // 清除容器内容
        if (app) {
            app.innerHTML = '';
        }
        var data = {
            tag: 'div',
            text: 'Hello, Vue!',
            children: [
                {
                    tag: 'span',
                    text: "".concat(this.reactiveData.msg) // 使用响应式数据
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
                            text: "".concat(this.reactiveData.user.name, "-------").concat(this.reactiveData.user.age),
                            style: (_a = {
                                    color: 'red',
                                    padding: '20px',
                                    'background-color': '#f0f0f0'
                                },
                                _a['font-weight'] = 'bold',
                                _a)
                        },
                    ]
                },
            ]
        };
        app && app.appendChild(this.render(data));
    };
    return MyVue;
}(Dom1));
// 创建一个工厂函数来生成响应式对象
function createReactive(data, vueInstance) {
    return new Proxy(data, {
        get: function (target, prop) {
            return Reflect.get(target, prop);
        },
        set: function (target, prop, value) {
            var result = Reflect.set(target, prop, value);
            // 如果提供了 Vue 实例，则调用其 init 方法
            if (vueInstance) {
                vueInstance.init();
            }
            return result;
        }
    });
}
var reactiveData = {
    msg: '哈哈哈哈',
    user: { name: '张三', age: 20 },
};
// 创建 Vue 实例
var Instance = new MyVue({
    el: '#app',
    data: reactiveData
});
// 将响应式数据与 Vue 实例关联
var linkedReactiveData = createReactive(reactiveData, Instance);
setInterval(function () {
    // 使用响应式数据进行更新
    linkedReactiveData.user.age++;
    linkedReactiveData.user.name = '李四';
    linkedReactiveData.msg = '我变了';
}, 1000);
