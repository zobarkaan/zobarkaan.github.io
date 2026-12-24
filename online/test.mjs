// node online/test.mjs : sunucu kuralları oyunla aynı mı, evren doğru işliyor mu
import fs from 'node:fs'; import assert from 'node:assert';
import { Evren, radiusOf, massOfR, speedOf, stageOf, adDuzelt } from './src/evren.js';
const k = fs.readFileSync(new URL('../planet/index.html', import.meta.url), 'utf8');
const al = (a, b) => { const i = k.indexOf(a); assert(i > 0, a); return k.slice(i, k.indexOf(b, i)); };
const oyun = new Function(al('const RTAB', 'const store') .replace('STAGES.length', '8').replace('STAGES[i].min', '[0,40,150,600,3000,15000,80000,300000][i]') + ';return {radiusOf,massOfR,speedOf,stageOf}')();
for (const m of [1, 5, 12, 39, 40, 149, 700, 5000, 2e4, 9e4, 3e5, 2e6, 5e7]) { assert.equal(radiusOf(m), oyun.radiusOf(m)); assert.equal(stageOf(m), oyun.stageOf(m)); assert(Math.abs(massOfR(radiusOf(m)) / m - 1) < .01); assert.equal(speedOf(m), oyun.speedOf(m)); }
const giren = (ev, ad) => { const o = ev.baglan(s => o.al.push(JSON.parse(s)), () => { o.kapandi = true; }); o.al = []; ev.mesaj(o, JSON.stringify({ t: 'gir', ad })); return o; };
// ad temizliği
assert.equal(adDuzelt('<b>Ali</b>'), 'bAlib'); assert.equal(adDuzelt('  Ayşe 34 '), 'Ayşe 34'); assert.equal(adDuzelt('s i k t i r'), ''); assert.equal(adDuzelt('Sikago Bey') !== '', true); assert.equal(adDuzelt('星球'), '星球');
// iki oyuncu birbirini görür, botlar vardır
{ const ev = new Evren(), a = giren(ev, 'Ali'), b = giren(ev, 'Veli'); ev.adim(.1);
  const an = a.al.find(j => j.t === 'an'); assert(an.y.some(y => y[2] === 'Veli' && y[1] === 0)); assert(an.l.length >= 8, 'bot az: ' + an.l.length);
  const d = Math.hypot(a.e.x - b.e.x, a.e.z - b.e.z); assert(d > 150 && d < 1400, 'uzaklık ' + d);
  assert.equal(a.al.find(j => j.t === 'sira').n, 2);
  // büyük oyuncu küçüğü yer, ikisine de haber gider
  a.e.koruma = b.e.koruma = 0; a.e.m = 100; a.e.r = radiusOf(100); b.e.x = a.e.x + 1; b.e.z = a.e.z; a.al.length = b.al.length = 0; const ida = a.e.id; ev.adim(.1);
  assert(b.al.some(j => j.t === 'yut' && j.a === ida && j.ad === 'Ali')); assert(a.al.some(j => j.t === 'yut')); assert.equal(b.e, null); }
// korumalı oyuncu yenmez, 6 kat büyük oyuncu küçüğü yiyemez
{ const ev = new Evren(), a = giren(ev, 'A'), b = giren(ev, 'B'); a.e.koruma = 0; assert(!ev.yer(Object.assign(a.e, { m: 100, r: radiusOf(100) }), b.e)); b.e.koruma = 0; assert(ev.yer(a.e, b.e)); a.e.m = 1e5; a.e.r = radiusOf(1e5); assert(!ev.yer(a.e, b.e)); }
// hile: kütle ve yol sınırı, bozuk mesaj
{ const ev = new Evren(), a = giren(ev, 'H'); a.e.sonP -= 80; ev.mesaj(a, JSON.stringify({ t: 'p', x: a.e.x, z: a.e.z, a: 0, m: 1e9 })); assert(a.e.m < 200, 'kütle ' + a.e.m);
  const x = a.e.x; ev.mesaj(a, JSON.stringify({ t: 'p', x: x + 9000, z: a.e.z, a: 0, m: 12 })); assert.equal(a.e.x, x); assert(a.al.some(j => j.t === 'yer'));
  for (const d of ['x', '[]', 'null', '{"t":"p"}', '{"t":"p","x":null}', '{"t":"x","k":2,"i":[1]}', '{"t":"p","x":1e999,"z":0,"a":0,"m":1}', 5]) ev.mesaj(a, d); assert(isFinite(a.e.x) && isFinite(a.e.m)); }
// sessiz kalan atılır
{ const ev = new Evren(), a = giren(ev, 'S'); a.son -= 30000; ev.adim(.1); assert(a.kapandi); assert.equal(ev.bagli.size, 0); }
// 20 oyuncu, 3 dakika: hesap bozulmaz, süre makul
{ const ev = new Evren(), os = []; for (let i = 0; i < 20; i++) os.push(giren(ev, 'P' + i)); assert(ev.dolu());
  os.forEach((o, i) => { o.e.m = 12 * Math.pow(1.7, i); o.e.r = radiusOf(o.e.m); }); const t0 = performance.now(); let bayt = 0, yut = 0, dev = 0, enb = 0;
  for (let k = 0; k < 1800; k++) { for (const o of os) if (o.e) { o.son = Date.now(); o.e.a += (Math.random() - .5) * .3; const v = speedOf(o.e.r) * .1; o.e.x += Math.sin(o.e.a) * v; o.e.z += Math.cos(o.e.a) * v; }
    ev.adim(.1); enb = Math.max(enb, ev.hepsi.size); for (const e of ev.hepsi.values()) { assert(isFinite(e.x) && isFinite(e.m) && isFinite(e.a)); if (e.tur === 2) dev++; }
    for (const o of os) { for (const j of o.al) { if (j.t === 'an') bayt += JSON.stringify(j).length; if (j.t === 'yut') yut++; } o.al.length = 0; } }
  const ms = (performance.now() - t0) / 1800; console.log(`20 oyuncu: adım ${ms.toFixed(2)} ms, oyuncu başına ${(bayt / 20 / 180 / 1024).toFixed(1)} KB/sn, gök cismi en çok ${enb}, yutma haberi ${yut}, dev ${dev > 0 ? 'var' : 'yok'}`); assert(ms < 40); assert(dev > 0); }
console.log('hepsi geçti');
