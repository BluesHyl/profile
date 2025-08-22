function useState(data: any) {
  this.data = data;
  function getState() {
    return new Proxy(this.data, {
      get: (target, prop) => {
        if (target.hasOwnProperty(prop)) {
          return target[prop];
        } else {
          return undefined;
        }
      },
    });
  }
  function setState(obj) {
    return new Proxy(this.data, {
      set: (target, prop, value) => {
        target = obj;
        return true;
      },
    });
  }
  return [getState(), setState];
}
const [state, setState] = useState({ name: "John", age: 20 });
console.log(state);
setState({...state, name: "Doe" });
console.log(state); // Doe
