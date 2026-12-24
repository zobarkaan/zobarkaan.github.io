// Çevrimiçi kip: ortak evrene bağlanır, sunucudan gelen gezegenleri sahnedeki yuvalara yerleştirir.
// Kendi gezegenin burada yürür; kimin kimi yediğine sunucu karar verir. Yalnız "Çevrimiçi" kipi seçilince bağlanır.
const YEREL = location.hostname === 'localhost' && new URLSearchParams(location.search).get('srv');
const ADRES = YEREL ? 'ws://localhost:' + (+YEREL) + '/oyna' : 'wss://cosmivore-online.dekazogames.com/oyna';
const wrap = a => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };

export function makeNet(g) { // g: oyunun verdiği nesneler ve olay işlevleri
  let ws = null, gonderT = 0; const yuva = new Map(), ad = new Map();
  const net = { on: false, ox: 0, oz: 0, id: 0, sira: null, n: 0, ben: 0, insan: [], yuva };
  const birak = e => { yuva.delete(e.nid); e.nid = 0; e.alive = false; e.group.visible = false; e.dieT = 0; };
  net.baglan = isim => new Promise((ok, hata) => {
    net.kapat(); let bitti = false; const s = ws = new WebSocket(ADRES);
    const z = setTimeout(() => { if (!bitti) { bitti = true; s.close(); hata(new Error('zaman')); } }, 9000);
    s.onopen = () => s.send(JSON.stringify({ t: 'gir', ad: isim }));
    s.onmessage = m => { if (s !== ws) return; const j = JSON.parse(m.data);
      if (j.t === 'hos') { bitti = true; clearTimeout(z); net.id = j.id; net.x0 = j.x; net.z0 = j.z; net.ad = j.ad; yuva.clear(); ad.clear(); net.sira = null; net.insan = []; ok(j); }
      else if (net.on) al(j); else if (j.y) for (const [id, tur, n] of j.y) ad.set(id, [tur, n]); };
    s.onerror = () => {};
    s.onclose = () => { clearTimeout(z); if (!bitti) { bitti = true; hata(new Error('kapalı')); } else if (s === ws && net.on) { ws = null; g.koptu(); } };
  });
  net.kapat = () => { const s = ws; ws = null; net.on = false; if (s) try { s.close(); } catch (e) {} };
  // oyun içi yerel eksen ile evren ekseni arasındaki fark (kayan merkez bunu değiştirir)
  net.kaydir = (ox, oz) => { net.ox += ox; net.oz += oz; for (const e of yuva.values()) { e.nx -= ox; e.nz -= oz; } };
  net.guc = (k, l) => { const i = l.filter(e => e.nid).map(e => e.nid).slice(0, 40); if (net.on && ws && i.length) ws.send(JSON.stringify({ t: 'x', k, i })); };
  function yerlestir(id, m) { const [tur, isim] = ad.get(id) || [1, '?'];
    const e = tur === 2 ? g.titans.find(t => !t.nid) : g.ents.find(t => !t.isPlayer && !t.boss && !t.titan && !t.nid && !(t.dieT > 0)); if (!e) return null;
    e.nid = id; e.human = tur === 0; e.name = tur === 2 ? g.devAd[+isim] : (isim || '???'); if (e.label) e.label.setText(e.name);
    yuva.set(id, e); g.dogur(e, m, tur === 2); return e; }
  function al(j) {
    if (j.t === 'an') {
      if (j.y) for (const [id, tur, n] of j.y) ad.set(id, [tur, n]);
      const var_ = new Set();
      for (const [id, x, z, a, v, m, gor, f] of j.l) { var_.add(id); let e = yuva.get(id); const lx = x - net.ox, lz = z - net.oz;
        if (!e) { e = yerlestir(id, m); if (!e) continue; e.pos.set(lx, 0, lz); e.a = a; }
        e.nx = lx; e.nz = lz; e.na = a; e.nv = v; e.nm = m; e.gor = gor;
        e.boosting = !!(f & 1); e.guard = f & 8 ? .4 : 0; e.shield = f & 4 ? .4 : 0; e.cek = !!(f & 16); e.slow = f & 32 ? .4 : 0; }
      for (const [id, e] of [...yuva]) if (!var_.has(id)) { ad.delete(id); birak(e); }
    } else if (j.t === 'sira') { net.sira = j.l; net.n = j.n; net.ben = j.ben; net.insan = j.p; }
    else if (j.t === 'yut') {
      const a = j.a === net.id ? g.player : yuva.get(j.a), b = j.b === net.id ? g.player : yuva.get(j.b);
      if (b && b !== g.player) { yuva.delete(j.b); b.nid = 0; }
      if (b === g.player) g.yutuldun(a, j.dev ? g.devAd[j.dev - 1] : j.ad || '???', j.dev > 0); else if (a && b && b.alive) g.yut(a, b);
      else if (b) { b.alive = false; b.group.visible = false; }
    } else if (j.t === 'yer') { const p = g.player.pos; g.tasi(j.x - net.ox - p.x, j.z - net.oz - p.z); }
    else if (j.t === 'vur') g.vuruldun(j.k, yuva.get(j.id));
  }
  net.adim = dt => { // her karede: ağdaki gezegenleri iki haber arasında yumuşakça yürüt, 12 Hz ile kendi yerini yolla
    const k = Math.min(1, dt * 9);
    for (const e of yuva.values()) { e.nx += Math.sin(e.na) * e.nv * dt; e.nz += Math.cos(e.na) * e.nv * dt;
      const dx = e.nx - e.pos.x, dz = e.nz - e.pos.z; if (dx * dx + dz * dz > (e.r * 12 + 200) ** 2) { e.pos.x = e.nx; e.pos.z = e.nz; } else { e.pos.x += dx * k + Math.sin(e.na) * e.nv * dt * (1 - k); e.pos.z += dz * k + Math.cos(e.na) * e.nv * dt * (1 - k); }
      e.a += wrap(e.na - e.a) * k; e.targetA = e.a; e.mass = e.nm; if (e.slow > 0) e.flash = Math.max(e.flash, .2); }
    gonderT -= dt; const p = g.player;
    if (gonderT <= 0 && ws && ws.readyState === 1 && p.alive) { gonderT = .08;
      ws.send(JSON.stringify({ t: 'p', x: +(p.pos.x + net.ox).toFixed(2), z: +(p.pos.z + net.oz).toFixed(2), a: +wrap(p.a).toFixed(3), m: +p.mass.toFixed(1), g: p.vari | 0, f: (p.boosting ? 1 : 0) | (p.dashT > 0 ? 2 : 0) | (p.guard > 0 ? 8 : 0) | (g.cekim() ? 16 : 0) })); }
  };
  net.birak = () => { for (const e of [...yuva.values()]) birak(e); };
  return net;
}
