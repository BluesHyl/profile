var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
function useState(data) {
    this.data = data;
    function getState() {
        return new Proxy(this.data, {
            get: function (target, prop) {
                if (target.hasOwnProperty(prop)) {
                    return target[prop];
                }
                else {
                    return undefined;
                }
            },
        });
    }
    function setState(obj) {
        return new Proxy(this.data, {
            set: function (target, prop, value) {
                target = obj;
                return true;
            },
        });
    }
    return [getState(), setState];
}
var _a = useState({ name: "John", age: 20 }), state = _a[0], setState = _a[1];
console.log(state);
setState(__assign(__assign({}, state), { name: "Doe" }));
console.log(state); // Doe
