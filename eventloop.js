console.log('1. Start');

setTimeout(() => {
  console.log('7. Timeout Callback 2');
}, 100);
Promise.resolve()
  .then(() => {
    console.log('4. Promise 1');
  })
  .then(() => {
    console.log('5. Promise 2');
  });

console.log('2. Middle');

console.log('3. End');

setTimeout(() => {
  console.log('6. Timeout Callback');
}, 0);