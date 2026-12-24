// Oyunun web dosyalarını (../planet) uygulamanın içine kopyalar. Çevrimdışı çalışma dosyası (sw.js) uygulamada gereksizdir.
const fs = require('fs'), path = require('path');
const from = path.join(__dirname, '..', '..', 'planet'), to = path.join(__dirname, '..', 'www');
fs.rmSync(to, { recursive: true, force: true }); fs.mkdirSync(to);
for (const f of fs.readdirSync(from)) if (!['sw.js', 'gizlilik.html', 'icon-maskable.png', 'kapak.jpg'].includes(f)) fs.copyFileSync(path.join(from, f), path.join(to, f));
console.log('www hazır:', fs.readdirSync(to).join(', '));
