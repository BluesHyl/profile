// Decorator.ts target 构造函数
const Base: ClassDecorator = (target: Function) => {
    console.log(target);
    target.prototype.url = 'http://www.baidu.com';
    target.prototype.run = function () {
        console.log('run');
    }
}

@Base
class Http {

}

const http = new Http() as any;
console.log(http.url);
http.run();