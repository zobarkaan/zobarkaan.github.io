// Ortak evren: oyuncular kendi gezegenini kendi cihazında yürütür, yerini ve kütlesini yollar.
// Botlar, devler, sıralama ve "kim kimi yedi" kararı buradadır. Kurallar planet/index.html ile aynı olmalı (test.mjs karşılaştırır).
export const MIN = [0, 40, 150, 600, 3000, 15000, 80000, 300000];
const RTAB = [[1, .55], [12, 1.2], [40, 2.7], [150, 5.3], [600, 10], [3000, 39], [15000, 112], [80000, 300], [300000, 420]];
export const radiusOf = m => {
  if (m <= 1) return .55;
  for (let i = 1; i < RTAB.length; i++) { const [m1, r1] = RTAB[i]; if (m <= m1) { const [m0, r0] = RTAB[i - 1]; return r0 * Math.pow(r1 / r0, Math.log(m / m0) / Math.log(m1 / m0)); } }
  return 420 * Math.pow(m / 300000, .33);
};
export const massOfR = r => {
  if (r <= .55) return 1;
  for (let i = 1; i < RTAB.length; i++) { const [m1, r1] = RTAB[i]; if (r <= r1) { const [m0, r0] = RTAB[i - 1]; return m0 * Math.pow(m1 / m0, Math.log(r / r0) / Math.log(r1 / r0)); } }
  return 300000 * Math.pow(r / 420, 1 / .33);
};
export const speedOf = r => 14 + 2.4 * r;
export const stageOf = m => { let s = 0; for (let i = 0; i < 8; i++) if (m >= MIN[i]) s = i; return s; };
const alan = r => 1300 + 75 * r; // oyuncunun gördüğü bölge
const rand = (a, b) => a + Math.random() * (b - a);
const wrapA = a => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };
export const MAX_OYUNCU = 20;
const BASLA = 12, BOT_BASI = 14, MAX_GOR = 30, KAT = 6; // KAT: bir oyuncu, çapı kendinden 6 kat küçük oyuncuyu yiyemez (toz gibi yanından geçer)
const ADLAR = ['Nebula', 'Kraken', 'Vega', 'Orion', 'Titan', 'Zobar', 'Pulsar', 'Andromeda', 'Kuyruklu', 'Sirius', 'Atlas', 'Nova', 'Karanlık', 'Luna', 'Rigel', 'Helios', 'Quasar', 'Aybüke', 'Göktürk', 'Deneb', 'Io', 'Europa', 'Meteor', 'Ceres', 'Antares', 'Tufan', 'Yıldırım', 'Hyperion', 'Zenit', 'Polaris', 'Mira', 'Tulpar'];
const KABA = /(amk|amına|orospu|sikt|sikim|siki[sş]|yarra[kğ]|piç|göt|ibne|fuck|shit|cunt|nigg|faggot|bitch|puta|mierda|хуй|пизд|бля|сука|操你|傻逼|hitler|nazi)/i;
export const adDuzelt = s => { s = String(s ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 14); return !s || KABA.test(s.replace(/[ ._-]/g, '')) || KABA.test(s) ? '' : s; };
const sayi = v => typeof v === 'number' && isFinite(v);

// Türler: 0 oyuncu, 1 bot, 2 dev. İşaretler: 1 hızlanıyor, 2 atılıyor, 4 doğuş koruması, 8 kalkan, 16 büyük çekim, 32 yavaşlatılmış
export class Evren {
  constructor() { this.hepsi = new Map(); this.bagli = new Set(); this.no = 1; this.tahta = 0; this.devT = 30; }
  dolu() { return this.bagli.size >= MAX_OYUNCU; }
  baglan(yolla, kapat) { const o = { yolla, kapat, e: null, bilinen: new Set(), son: Date.now(), hak: 60 }; this.bagli.add(o); return o; }
  ayril(o) { this.bagli.delete(o); if (o.e) { this.hepsi.delete(o.e.id); o.e = null; } }
  insanlar() { const l = []; for (const o of this.bagli) if (o.e) l.push(o.e); return l; }
  ekle(tur, ad, m, x, z) { const e = { id: this.no++, tur, ad, m, r: radiusOf(m), x, z, a: rand(-3.14, 3.14), v: 0, f: 0, g: Math.random() * 5 | 0, yavas: 0, dusun: 0, hedef: 0, yas: 0 }; e.hedef = e.a; this.hepsi.set(e.id, e); return e; }

  mesaj(o, d) {
    if (typeof d !== 'string' || d.length > 1500 || --o.hak < 0) return;
    let j; try { j = JSON.parse(d); } catch (e) { return; }
    if (!j || typeof j !== 'object') return;
    if (j.t === 'gir' && !o.e) return this.gir(o, j);
    if (!o.e) return;
    if (j.t === 'p') return this.konum(o, j);
    if (j.t === 'x') return this.guc(o, j);
  }
  gir(o, j) {
    // küçük bir oyuncunun yakınına, ama kimsenin üstüne değil
    const yakin = this.insanlar().sort((a, b) => a.m - b.m)[0]; let x = 0, z = 0;
    for (let k = 0; k < 40; k++) {
      const an = rand(0, 6.283), d = yakin ? yakin.r * 14 + rand(350, 800) : rand(0, 300) + k * 60;
      x = (yakin ? yakin.x : 0) + Math.cos(an) * d; z = (yakin ? yakin.z : 0) + Math.sin(an) * d;
      let bos = true; for (const e of this.hepsi.values()) if (Math.hypot(e.x - x, e.z - z) < e.r * (e.tur === 2 ? 5 : 4) + 60) { bos = false; break; }
      if (bos) break;
    }
    const e = o.e = this.ekle(0, adDuzelt(j.ad) || 'Planet ' + this.no, BASLA, x, z);
    e.o = o; e.koruma = 12; e.kredi = 60; e.yol = 200; e.kalkanHak = 12; e.g = Math.max(0, Math.min(4, j.g | 0)); e.sonP = Date.now(); o.son = Date.now(); e.xHak = 0;
    this.botDoldur(e, BOT_BASI);
    o.yolla(JSON.stringify({ t: 'hos', id: e.id, x, z, ad: e.ad }));
  }
  konum(o, j) {
    const e = o.e, n = Date.now(), dt = Math.min(1, (n - e.sonP) / 1000);
    if (!sayi(j.x) || !sayi(j.z) || !sayi(j.a) || !sayi(j.m)) return;
    e.sonP = n; o.son = n;
    // kütle: ancak oyunda mümkün olan hızda artabilir
    e.kredi = Math.min(e.m * .5 + 60, e.kredi + (e.m * .06 + 8) * dt);
    const m = Math.max(5, Math.min(j.m, 1e9)), art = m - e.m;
    if (art > 0) { const al = Math.min(art, e.kredi); e.kredi -= al; e.m += al; } else e.m = m;
    e.r = radiusOf(e.m);
    // yol: en çok atılma hızında gidilebilir
    const vm = speedOf(e.r) * 5 + 40; e.yol = Math.min(vm, e.yol + vm * dt);
    const d = Math.hypot(j.x - e.x, j.z - e.z);
    if (d > e.yol) { o.yolla(JSON.stringify({ t: 'yer', x: e.x, z: e.z })); } else { e.yol -= d; if (dt > .02) e.v += (Math.min(d / dt, vm) - e.v) * .5; e.x = j.x; e.z = j.z; }
    e.a = wrapA(j.a); e.g = Math.max(0, Math.min(4, j.g | 0));
    let f = (j.f | 0) & 27; if (f & 8) { e.kalkanHak -= dt; if (e.kalkanHak <= 0) f &= ~8; } else e.kalkanHak = Math.min(12, e.kalkanHak + dt * .6);
    e.f = f;
  }
  // aşama güçleri: lav (2), dondurma (4), patlama dalgası (6)
  guc(o, j) {
    const e = o.e, tip = stageOf(e.m); if (!Array.isArray(j.i) || j.i.length > 40 || j.k !== tip || ![2, 4, 6].includes(tip)) return;
    const n = Date.now(); if (tip !== 2) { if (n < e.xHak) return; e.xHak = n + 12000; }
    const menzil = tip === 2 ? 60 : tip === 4 ? 10 : 8;
    for (const id of j.i) { const h = this.hepsi.get(id); if (!h || h === e || h.koruma > 0 || (h.f & 8)) continue;
      const dx = h.x - e.x, dz = h.z - e.z, d = Math.hypot(dx, dz); if (d > (e.r * menzil + h.r) * 1.25 + 20 || (h.vurT || 0) > n) continue;
      if (tip === 2 && (h.r > e.r * 1.6 || h.tur === 2)) continue;
      if (tip === 2) h.vurT = n + 1200;
      if (h.tur === 0) { h.o.yolla(JSON.stringify({ t: 'vur', k: tip, id: e.id })); continue; }
      if (tip === 4) h.yavas = 5;
      else { if (tip === 6 && h.tur === 1) { h.x += dx * e.r * 3 / (d + .01); h.z += dz * e.r * 3 / (d + .01); } if (h.tur === 1 && !this.yer(h, e)) h.m = Math.max(6, h.m * (tip === 6 ? .75 : .8)); }
    }
  }

  yer(a, b) { // a, b'yi yiyebilir mi
    if (b.koruma > 0 || (b.f & 8) || a.koruma > 0) return false;
    if (b.tur === 2) return false; if (a.tur === 2) return true;
    if (a.tur === 0 && b.tur === 0 && a.r > b.r * KAT) return false;
    const ta = stageOf(a.m), tb = stageOf(b.m); if (tb === 7 && ta < 7) return false;
    return a.r > b.r * 1.12 || (ta === 7 && tb < 7) || (ta >= 6 && a.m > b.m * 1.5);
  }
  enYakin(e) { let h = null, hd = 1e18; for (const p of this.insanlar()) { const d = Math.hypot(p.x - e.x, p.z - e.z); if (d < hd) { hd = d; h = p; } } return [h, hd]; }
  botKutle(p) {
    const k = Math.random(), st = stageOf(p.m), toz = st >= 2 && Math.random() < .45;
    const f = k < .5 ? Math.exp(toz ? rand(-3, -2.5 - st * .3) : rand(-2.2, -.5)) : k < .8 ? Math.exp(rand(-.3, .8)) : k < .92 ? Math.exp(rand(1, 2.2)) : Math.exp(rand(3, 5));
    return Math.max(5, Math.min(p.m * f, Math.max(MIN[Math.min(st + 3, 7)] * .9 * rand(.35, 1), p.m * rand(1.5, 4)), 6e6));
  }
  botDoldur(p, n) {
    let var_ = 0; const A = alan(p.r); for (const e of this.hepsi.values()) if (e.tur === 1 && Math.hypot(e.x - p.x, e.z - p.z) < A) var_++;
    for (; var_ < n && this.hepsi.size < 340; var_++) {
      const m = this.botKutle(p), r = radiusOf(m), av = r * 1.12 < p.r;
      for (let k = 0; k < 12; k++) {
        const an = rand(0, 6.283), d = av ? p.r * rand(16, 45) + rand(120, 420) : Math.max(A * rand(.45, .95), r * 4 + p.r * 30 + 350), x = p.x + Math.cos(an) * d, z = p.z + Math.sin(an) * d;
        let bos = true; for (const e of this.hepsi.values()) if (Math.hypot(e.x - x, e.z - z) < e.r * 4 + r * 4 + 40) { bos = false; break; }
        if (bos) { this.ekle(1, ADLAR[Math.random() * ADLAR.length | 0], m, x, z); break; }
      }
    }
  }
  devGetir(ins) {
    const p = ins[Math.random() * ins.length | 0], r = Math.min(p.r * rand(22, 60), 9000), an = p.a + rand(-.6, .6), d = r * 5 + p.r * 60;
    const x = p.x + Math.sin(an) * d, z = p.z + Math.cos(an) * d;
    for (const h of ins) if (Math.hypot(h.x - x, h.z - z) < r * 3.5 + h.r * 20) return; // başkasının tepesinde belirmesin
    const e = this.ekle(2, String(Math.random() * 3 | 0), massOfR(r), x, z);
    e.av = p; e.yan = Math.random() < .5 ? 1 : -1; e.a = e.hedef = Math.atan2(p.x - x, p.z - z);
  }
  dusunBot(b, canli) {
    let teh = null, td = 1e9, av = null, ad = 1e9;
    for (const o of canli) { if (o === b) continue; const dx = o.x - b.x, dz = o.z - b.z, lim = b.r * 9 + 60 + o.r * 3; if (dx > lim || dx < -lim || dz > lim || dz < -lim) continue; const d = Math.hypot(dx, dz);
      if (this.yer(o, b)) { const g = d - o.r; if (g < b.r * 5 + o.r * 1.5 + 14 && g < td) { td = g; teh = o; } }
      else if (this.yer(b, o) && o.r > b.r * .3 && !(o.tur === 0 && o.yas < 45) && d < b.r * 9 + 50 && d < ad) { ad = d; av = o; } }
    b.hiz = 1;
    if (teh) { b.hedef = Math.atan2(b.x - teh.x, b.z - teh.z); if (td < b.r * 3 + teh.r * .8 + 6 && Math.random() < .4) b.hiz = 1.5; }
    else if (av) { b.hedef = Math.atan2(av.x - b.x, av.z - b.z); if (ad < b.r * 6 && Math.random() < .5) b.hiz = 1.4; }
    else if (Math.random() < .12) b.hedef = b.a + rand(-1.2, 1.2);
  }
  oldu(a, b) {
    const s = JSON.stringify({ t: 'yut', a: a.id, b: b.id, ad: a.tur === 2 ? '' : a.ad, dev: a.tur === 2 ? 1 + +a.ad : 0, m: Math.round(b.m) });
    for (const o of this.bagli) if (o.e && (o.e === b || o.e === a || (o.bilinen.has(a.id) && o.bilinen.has(b.id)))) o.yolla(s);
    if (a.tur === 0) a.kredi += b.m * 1.3; else if (a.tur === 1) a.m += b.m * .4;
    this.hepsi.delete(b.id); if (b.o) b.o.e = null;
  }

  adim(dt) {
    const n = Date.now(); for (const o of this.bagli) { o.hak = Math.min(60, o.hak + 40 * dt); if (n - o.son > 25000) { o.kapat(); this.ayril(o); } }
    const ins = this.insanlar();
    if (!ins.length) { this.hepsi.clear(); return; }
    const canli = [...this.hepsi.values()];
    for (const e of canli) {
      e.yas += dt; if (e.koruma > 0) e.koruma -= dt; if (e.yavas > 0) e.yavas -= dt;
      if (e.tur === 0) continue;
      const [h, hd] = this.enYakin(e), sl = e.yavas > 0 ? .35 : 1;
      if (e.tur === 1) {
        if (hd > alan(h.r) * 1.35 + e.r * 6 || (e.r > h.r * 70 && Math.random() < dt * .1)) { this.hepsi.delete(e.id); e.gitti = 1; continue; }
        e.dusun -= dt; if (e.dusun <= 0) { e.dusun = rand(.25, .5); this.dusunBot(e, canli); }
        e.v = speedOf(h.r) * .8 * sl * (e.hiz || 1) * Math.max(.3, Math.min(1.3, Math.pow(h.r / e.r, .55)));
        const ust = MIN[Math.min(stageOf(h.m) + 3, 7)] * 1.2; if (e.m < Math.max(ust, h.m * 2) && e.m < 6e6) e.m *= Math.exp(.002 * dt);
        e.r = radiusOf(e.m);
      } else {
        const p = e.av.o && e.av.o.e === e.av ? e.av : null;
        if (!p || e.yas > 110 || e.git > 25 || e.r < p.r * 10) { if (hd > e.r * 3 + h.r * 60 || e.yas > 200) { this.hepsi.delete(e.id); e.gitti = 1; continue; } }
        if (p) { const d = Math.hypot(p.x - e.x, p.z - e.z), arka = (p.x - e.x) * Math.sin(e.a) + (p.z - e.z) * Math.cos(e.a) < 0;
          if (e.gecti || (arka && d > e.r * 4.5)) { e.gecti = true; e.git = (e.git || 0) + dt; }
          else if (!e.nisan || d > e.r * 2.5 + p.r * 30) { e.nisan = true; const off = e.yan * (e.r * 1.9 + p.r * 4), ux = (p.x - e.x) / (d + .01), uz = (p.z - e.z) / (d + .01); e.hedef = Math.atan2(p.x - uz * off - e.x, p.z + ux * off - e.z); }
          e.v = speedOf(p.r) * (.45 + 1.45 * Math.max(0, Math.min(1, ((d - e.r) / p.r - 40) / 120))) * sl; }
      }
      const mx = (e.tur === 2 ? .3 : 2) * dt, df = wrapA(e.hedef - e.a); e.a = wrapA(e.a + Math.max(-mx, Math.min(mx, df)));
      e.x += Math.sin(e.a) * e.v * dt; e.z += Math.cos(e.a) * e.v * dt;
    }
    // temaslar
    for (let i = 0; i < canli.length; i++) { const a = canli[i]; if (a.gitti) continue;
      for (let k = i + 1; k < canli.length; k++) { const b = canli[k]; if (b.gitti) continue; if (a.gitti) break;
        if (a.tur === 2 && b.tur === 2) continue;
        const hi = a.r >= b.r ? a : b, lo = hi === a ? b : a, ck = hi.f & 16, gr = hi.r * (hi.tur === 2 ? 2 : ck ? 12 : 2.6) + lo.r, dx = a.x - b.x, dz = a.z - b.z;
        if (dx > gr || dx < -gr || dz > gr || dz < -gr) continue;
        const d = Math.hypot(dx, dz); if (d > gr) continue;
        const by = this.yer(hi, lo), ky = !by && this.yer(lo, hi);
        if (by && d > hi.r + lo.r && lo.tur === 1) { const q = Math.min(.5, .4 * (ck ? 6 : 1) * (1 - (d - hi.r) / (gr - hi.r)) * (lo.v || 20) * dt / d); lo.x += (hi.x - lo.x) * q; lo.z += (hi.z - lo.z) * q; }
        if ((by || ky) && d < hi.r + lo.r * .4) { const y = by ? hi : lo, v = by ? lo : hi; this.oldu(y, v); v.gitti = 1; }
        else if (!by && !ky && d < hi.r + lo.r && lo.tur === 1) { const p = (hi.r + lo.r - d) / (d + .001); lo.x += (lo.x - hi.x) * p; lo.z += (lo.z - hi.z) * p; lo.hedef = Math.atan2(lo.x - hi.x, lo.z - hi.z); }
      } }
    for (const p of this.insanlar()) this.botDoldur(p, BOT_BASI);
    this.devT -= dt; if (this.devT <= 0) { let v = 0; for (const e of this.hepsi.values()) if (e.tur === 2) v++; const l = this.insanlar().filter(p => p.yas > 20); if (l.length && v < Math.min(3, 1 + l.length / 3)) this.devGetir(l); this.devT = rand(20, 35) / Math.max(1, Math.min(3, l.length / 2)); }
    this.yayinla(dt);
  }
  yayinla(dt) {
    this.tahta -= dt; let th = null; const hep = [...this.hepsi.values()];
    if (this.tahta <= 0) { this.tahta = 1; const ins = this.insanlar();
      const s = hep.filter(e => e.tur < 2).sort((a, b) => b.m - a.m), sira = s.slice(0, 8).map(e => [e.id, e.ad, Math.round(e.m), e.tur === 0 ? 1 : 0]);
      th = { t: 'sira', l: sira, n: ins.length, p: ins.map(e => [e.id, Math.round(e.x), Math.round(e.z)]), s }; }
    for (const o of this.bagli) { const p = o.e; if (!p) continue;
      const A = alan(p.r) * 1.25, gor = [];
      for (const e of hep) { if (e === p) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < A + e.r * (e.tur === 2 ? 8 : 3)) gor.push([d - e.r * 2 - (e.tur === 1 ? 0 : 1e7), e]); }
      gor.sort((a, b) => a[0] - b[0]); gor.length = Math.min(gor.length, MAX_GOR);
      const yeni = [], bil = new Set(), l = gor.map(([, e]) => { bil.add(e.id); if (!o.bilinen.has(e.id)) yeni.push([e.id, e.tur, e.ad]);
        const f = (e.f & 27) | (e.koruma > 0 ? 4 : 0) | (e.yavas > 0 ? 32 : 0); return [e.id, +e.x.toFixed(1), +e.z.toFixed(1), +e.a.toFixed(2), +e.v.toFixed(1), e.m < 100 ? +e.m.toFixed(1) : Math.round(e.m), e.g, f]; });
      o.bilinen = bil; o.yolla(JSON.stringify(yeni.length ? { t: 'an', y: yeni, l } : { t: 'an', l }));
      if (th) { const { s, ...m } = th; o.yolla(JSON.stringify({ ...m, ben: s.indexOf(p) + 1 })); } }
  }
}
