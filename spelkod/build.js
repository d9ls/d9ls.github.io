// Sätter ihop src/ till färdiga sidor i repots rot. Kör: npm install, sedan npm run build
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), ROT = path.join(__dirname, '..');
// källa i src/ → plats på aftn.se, och vägen därifrån till typsnitten i /fia/
const SIDOR = {
  fia: ['fia', ''], test: ['fia/test', '../'], guide: ['fia/guide', '../'], samling: ['sallskapsspel', '../fia/'],
  plump: ['plump', '../fia/'], vandtia: ['vandtia', '../fia/'], yatzy: ['yatzy', '../fia/'], skepp: ['sanka-skepp', '../fia/'], poker: ['poker', '../fia/'], skitgubbe: ['skitgubbe', '../fia/'], gasspelet: ['gasspelet', '../fia/'], vandatta: ['vandatta', '../fia/'], kina: ['kinaschack', '../fia/'], luffar: ['luffarschack', '../fia/'], fyra: ['fyra-i-rad', '../fia/'],
};
const libs = ('/* PeerJS, MIT-licens, peerjs.com */\n' + R('node_modules/peerjs/dist/peerjs.min.js').replace(/\/\/# sourceMappingURL.*/g, '') + '\n/* qrcode-generator, MIT-licens, Kazuhiko Arase */\n' + R('node_modules/qrcode-generator/dist/qrcode.js')).replace(/<\/script/gi, '<\\/script');
// Raden /*NAMN*/ i en sida byts mot filen här
const DELAR = { FIACSS: 'fia.css', PLUMPCSS: 'plump.css', VANDTIACSS: 'vandtia.css', YATZYCSS: 'yatzy.css', SKEPPCSS: 'skepp.css', POKERCSS: 'poker.css', GUBBCSS: 'skitgubbe.css', NET: 'net.js', ENGINE: 'engine.js', PLUMP: 'plump.js', VANDTIA: 'vandtia.js', YATZY: 'yatzy.js', SKEPP: 'skepp.js', POKER: 'poker.js', GUBBE: 'skitgubbe.js', MARKER: 'marker.js', SKROV: 'skrov.js', GASCSS: 'gasspelet.css', GAS: 'gasspelet.js', SPIRAL: 'spiral.js', GRUND: 'grund.js', LUFFAR: 'luffar.js', FYRA: 'fyra.js', KINA: 'kina.js', VANDATTA: 'vandatta.js', BRADSPEL: 'bradspel.js', BRADCSS: 'bradspel.css', ATTACSS: 'vandatta.css', VAL: 'val.html', SKAL: 'skal.html', BRADHAND: 'bradhand.html', RUM: 'rum.js', BORD: 'bord.js', BORDET: 'bordet.js', KORT: 'kortlek.js', KORTGRAV: 'kortgrav.js', SKRIVBORD: 'skrivbord.js' };
for (const [k, [ut, typsnitt]] of Object.entries(SIDOR)) {
  let h = R(`src/${k}.html`).replace('/*BASE*/', () => R('src/base.css').replaceAll('/*ROT*/', typsnitt)).replace('/*LIBS*/', () => libs);
  for (const [namn, fil] of Object.entries(DELAR)) h = h.replace(`/*${namn}*/`, () => R('src/' + fil));
  fs.mkdirSync(path.join(ROT, ut), { recursive: true }); fs.writeFileSync(path.join(ROT, ut, 'index.html'), h); console.log(ut.padEnd(16), (h.length / 1024).toFixed(0) + ' kB');
}
for (const f of fs.readdirSync(path.join(__dirname, 'tillg'))) fs.copyFileSync(path.join(__dirname, 'tillg', f), path.join(ROT, 'fia', f));
