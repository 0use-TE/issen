const fs = require('node:fs');
const path = require('node:path');

function read(file) {
  return fs.readFileSync(path.join(__dirname, file), 'utf8').replace(/\r\n/g, '\n');
}

const units = ['duel', 'forge', 'armor', 'ronin', 'motion', 'stage', 'film', 'valley',
  'camera', 'effects', 'sound', 'game'];
const assets = {};
for (const name of fs.readdirSync(path.join(__dirname, 'assets')).sort()) {
  const {ext, name: key} = path.parse(name);
  const mime = {'.webp': 'image/webp', '.mp3': 'audio/mpeg', '.jpg':'image/jpeg',
    '.bin':'application/octet-stream'}[ext];
  if (!mime) continue;
  const bytes = fs.readFileSync(path.join(__dirname, 'assets', name));
  assets[key] = 'data:' + mime + ';base64,' + bytes.toString('base64');
}

const html = [
  read('src/header.html'),
  '/*' + read('vendor/three.LICENSE.txt') + '*/',
  read('vendor/three.min.js'),
  'const ASSETS = ' + JSON.stringify(assets) + ';',
  ...units.map(file => read('src/' + file + '.js')),
  '</script>\n</body>\n</html>\n',
].join('\n');

fs.mkdirSync(path.join(__dirname, 'outputs'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'outputs', 'ISSEN.html'), html);
console.log('ISSEN.html · ' + (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB');
