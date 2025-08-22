interface IEventBus {
  on(eventName: string, callback: Function): void;
  emit(eventName: string, ...args: any[]): void;
  off(eventName: string, callback: Function): void;
}

class EventBus implements IEventBus {
  private _events: Map<string, Function[]> = new Map();

  on(eventName: string, callback: Function) {
    // 如果没有注册过该事件，则初始化该事件
    if (!this._events.has(eventName)) {
      this._events.set(eventName, [callback]);
    } else {
      // 如果已经注册过该事件，则将回调函数添加到该事件的回调函数列表中
      this._events.get(eventName)?.push(callback);
    }
  }

  emit(eventName: string, ...args: any[]) {
    // 如果事件存在，则执行所有注册的回调函数
    if (this._events.has(eventName)) {
      this._events.get(eventName)?.forEach((callback) => callback(...args));
    }
  }

  off(eventName: string, callback: Function) {
    // 如果事件存在，则将回调函数从该事件的回调函数列表中移除
    if (this._events.has(eventName)) {
      this._events
        .get(eventName)
        ?.splice(
          this._events.get(eventName)?.findIndex((fn) => fn === callback) ?? -1,
          1
        );
      // 如果该事件的回调函数列表为空，则删除该事件
      if (this._events.get(eventName)?.length === 0) {
        this._events.delete(eventName);
      }
    }
  }
  once(eventName: string, callback: Function) {
    const cb = (...args: any[]) => {
        callback(...args);
        this.off(eventName, cb);
    }
    this.on(eventName, cb);
  }
}

const eventBus = new EventBus();
eventBus.on("click", (name: string) => {
  console.log("click", name);
});
eventBus.emit("click", "hello");
// eventBus.off("click", (name: string) => {
//   console.log("off", name);
// });
eventBus.once("abc", (name: string) => {
    console.log("once", name);
});
eventBus.emit("abc", "once event");

