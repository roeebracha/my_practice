const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question('מה השם שלך? ', (name) => {
  console.log(`שלום ${name}!`);
  rl.close();
});
