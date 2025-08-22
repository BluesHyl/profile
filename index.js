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
var Dom = /** @class */ (function () {
    function Dom() {
    }
    Dom.prototype.createElement = function (tag) {
        return document.createElement(tag);
    };
    Dom.prototype.setText = function (el, text) {
        el.textContent = text;
    };
    Dom.prototype.setStyle = function (el, style) {
        Object.keys(style).forEach(function (key) {
            if (el.style[key] !== undefined) {
                el.style[key] = style[key];
            }
        });
    };
    Dom.prototype.render = function (data) {
        var _this = this;
        var root = document.createElement(data.tag);
        this.setText(root, data.text);
        data.style && this.setStyle(root, data.style);
        if (data.children && Array.isArray(data.children)) {
            data.children.forEach(function (item) {
                var child = _this.render(item);
                root.appendChild(child);
            });
        }
        return root;
    };
    return Dom;
}());
var Vue = /** @class */ (function (_super) {
    __extends(Vue, _super);
    function Vue(options) {
        var _this = _super.call(this) || this;
        _this.options = options;
        _this.init();
        return _this;
    }
    Vue.prototype.init = function () {
        var _a;
        var data = {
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
        var app = typeof this.options.el === 'string' ? document.querySelector(this.options.el) : this.options.el;
        var dom = this.render(data);
        app === null || app === void 0 ? void 0 : app.appendChild(dom);
    };
    return Vue;
}(Dom));
new Vue({ el: '#app' });
