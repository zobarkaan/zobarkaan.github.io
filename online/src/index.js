// Giriş kapısı: oyuncuyu dolu olmayan ilk odaya yollar. Hiçbir şey kaydedilmez, oda boşalınca her şey silinir.
import { DurableObject } from 'cloudflare:workers';
import { Evren } from './evren.js';

const IZINLI = [/^https:\/\/zobarkaan\.github\.io$/, /^https:\/\/([a-z0-9-]+\.)?dekazogames\.com$/, /^capacitor:\/\/localhost$/, /^https?:\/\/localhost(:\d+)?$/];
const MAX_ODA = 30;

export default {
  async fetch(req, env) {
    const u = new URL(req.url), org = req.headers.get('Origin') || '';
    const izin = IZINLI.some(r => r.test(org));
    if (u.pathname === '/durum') return new Response('{"ok":1}', { headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...(izin ? { 'access-control-allow-origin': org, vary: 'Origin' } : {}) } });
    if (u.pathname !== '/oyna' || req.headers.get('Upgrade') !== 'websocket') return new Response('Cosmivore', { status: 404 });
    if (!izin) return new Response('izin yok', { status: 403 });
    for (let i = 1; i <= MAX_ODA; i++) {
      const r = await env.ODA.get(env.ODA.idFromName('oda-' + i)).fetch(req);
      if (r.status !== 409) return r;
    }
    return new Response('dolu', { status: 503 });
  }
};

export class Oda extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.ev = new Evren(); this.tik = null; }
  fetch() {
    if (this.ev.dolu()) return new Response('dolu', { status: 409 });
    const [ist, sun] = Object.values(new WebSocketPair());
    sun.accept();
    const o = this.ev.baglan(s => { try { sun.send(s); } catch (e) {} }, () => { try { sun.close(1000); } catch (e) {} });
    sun.addEventListener('message', m => this.ev.mesaj(o, m.data));
    const git = () => { this.ev.ayril(o); if (!this.ev.bagli.size && this.tik) { clearInterval(this.tik); this.tik = null; this.ev = new Evren(); } };
    sun.addEventListener('close', git); sun.addEventListener('error', git);
    if (!this.tik) { let son = Date.now(); this.tik = setInterval(() => { const n = Date.now(), dt = Math.min(.25, (n - son) / 1000); son = n; this.ev.adim(dt); }, 100); }
    return new Response(null, { status: 101, webSocket: ist });
  }
}
