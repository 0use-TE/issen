const fs = require('node:fs');
const path = require('node:path');

function read(file) {
  return fs.readFileSync(path.join(__dirname, file), 'utf8').replace(/\r\n/g, '\n');
}

const html = [
  read('src/header.html'),
  '/*' + read('vendor/three.LICENSE.txt') + '*/',
  read('vendor/three.min.js'),
  read('src/game.js'),
  '</script></html>',
].join('\n');

fs.mkdirSync(path.join(__dirname, 'outputs'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'outputs', 'ISSEN.html'), html);
