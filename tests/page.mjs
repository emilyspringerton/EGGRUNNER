// tests/page.mjs <web folder> [pictures folder] -- plays the finished page in Chrome, inside a frame from another origin, as itch.io shows it.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core');
const root = path.resolve(process.argv[2]), pics = process.argv[3]; if (pics) fs.mkdirSync(pics, { recursive: true });
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const missing = [];
const files = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/html\/123/, '').replace(/\/$/, '/index.html'));
  if (!q.url.startsWith('/html/123/') || !p.startsWith(root) || !fs.existsSync(p)) { missing.push(q.url); r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': type[path.extname(p)] ?? 'text/plain' }); fs.createReadStream(p).pipe(r); }).listen(0, '127.0.0.1');
await new Promise(ok => files.once('listening', ok));
const game = `http://127.0.0.1:${files.address().port}/html/123/`;
const shop = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); const s = new URL(q.url, 'http://x').searchParams;
  r.end(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0;background:#fff"><iframe id=f src="${game}" width="${s.get('w')}" height="${s.get('h')}" frameborder=0 allow="autoplay; fullscreen; gamepad"></iframe><div style="height:2000px"></div>`); }).listen(0, '127.0.0.1');
await new Promise(ok => shop.once('listening', ok));
const at = (w, h) => `http://localhost:${shop.address().port}/?w=${w}&h=${h}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--disable-site-isolation-trials', '--disable-features=IsolateOrigins,site-per-process', '--autoplay-policy=no-user-gesture-required'] });
let bad = 0; const ok = (t, c, more = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${t} ${more}`); if (!c) bad++; };
const outside = [], errors = [];
async function open(w, h, o = {}) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: !!o.touch, isMobile: !!o.touch, deviceScaleFactor: o.dpr ?? 1 }); const p = await c.newPage();
  if (o.shut) await p.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } }));
  p.on('request', q => { if (!/^(http:\/\/(127\.0\.0\.1|localhost):|data:|blob:)/.test(q.url())) outside.push(q.url()); });
  p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errors.push(m.text()); });
  await p.goto(at(w, h)); const f = p.frameLocator('#f'); await f.locator('#btn-play:not([disabled])').waitFor({ timeout: 20000 }); await p.waitForTimeout(700);
  return { c, p, f, frame: p.frames()[1], shot: async n => { if (pics) await p.screenshot({ path: `${pics}/${n}.png` }); } };
}
const fits = fr => fr.evaluate(() => { const out = []; for (const e of document.querySelectorAll('button, .wall, #time, #course, h1, #tip')) { const r = e.getBoundingClientRect(); if (!r.width) continue; if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push((e.id || e.className || e.tagName) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round)); } return out; });
const text = (g, id) => g.f.locator(id).textContent();
// an ordinary go at the first course, reading nothing but the screen's own numbers: jump now and then
async function play(g, down, up) { for (let i = 0; i < 120 && !(await g.f.locator('#over-part').isVisible()); i++) { await down(); await g.p.waitForTimeout(260); await up(); await g.p.waitForTimeout(190); } }

{ const g = await open(960, 540); await g.shot('home'); ok('first screen fits 960 x 540', !(await fits(g.frame)).length, (await fits(g.frame)).join('; '));
  const words = () => text(g, '#play-word'); ok('it says Play', await words() === 'Play');
  await g.p.keyboard.press('Enter'); await g.p.waitForTimeout(300);
  if (!(await g.f.locator('#play').isVisible())) await g.f.locator('#btn-play').click();
  await g.p.waitForTimeout(2600); await g.shot('run'); ok('the clock runs', +(await text(g, '#time')) > 1, await text(g, '#time')); ok('running fits', !(await fits(g.frame)).length, (await fits(g.frame)).join('; '));
  const y0 = await g.p.evaluate(() => scrollY); await g.p.keyboard.press('Space'); await g.p.keyboard.press('ArrowDown'); ok('Space and the arrows do not scroll the shop page', await g.p.evaluate(() => scrollY) === y0);
  await g.p.keyboard.press('Escape'); await g.p.waitForTimeout(200); const t0 = await text(g, '#time'); await g.p.waitForTimeout(500); ok('Escape pauses', await text(g, '#time') === t0 && await g.f.locator('#pause-part').isVisible()); await g.shot('pause');
  await g.p.keyboard.press('Escape'); await g.p.waitForTimeout(500); ok('and lets go again', +(await text(g, '#time')) > +t0);
  await play(g, () => g.p.keyboard.down('ArrowUp'), () => g.p.keyboard.up('ArrowUp')); await g.p.waitForTimeout(200); await g.shot('over');
  ok('he gets home', await g.f.locator('#over-part').isVisible(), `${await text(g, '#over-time')} ${await text(g, '#won-time-word')} ${await text(g, '#won-gold-word')}`); ok('the end fits', !(await fits(g.frame)).length, (await fits(g.frame)).join('; '));
  const best = await text(g, '#over-time'); await g.p.keyboard.press('Escape'); await g.p.waitForTimeout(300); await g.f.locator('#courses button').first().hover(); ok('the time is on the first screen', (await text(g, '#about')).includes(best) && +(await g.f.locator('#courses button').first().getAttribute('data-n')) > 0, await text(g, '#about')); await g.shot('home2');
  await g.p.reload(); await g.f.locator('#btn-play:not([disabled])').waitFor(); await g.p.waitForTimeout(300); await g.f.locator('#btn-play').hover(); await g.f.locator('#courses button').first().hover(); ok('and is still there after a reload', (await text(g, '#about')).includes(best), await text(g, '#about'));
  await g.f.locator('#courses button').first().click(); await g.p.waitForTimeout(2500); ok('the best run runs along', await g.f.locator('#rival').isVisible() && parseFloat(await g.f.locator('#rival').evaluate(e => e.style.left)) > 0); await g.shot('ghost');
  await g.c.close(); }
{ const g = await open(960, 540, { shut: 1 }); await g.f.locator('#btn-play').click(); await g.p.waitForTimeout(1800); ok('where a page may keep nothing, it still plays', +(await text(g, '#time')) > 0.5); await g.c.close(); }
for (const [n, w, h] of [['phone', 844, 390], ['upright', 390, 844], ['small', 640, 360], ['tablet', 1180, 820]]) {
  const g = await open(w, h, { touch: 1, dpr: 2 }); await g.shot(`${n}-home`); let f = await fits(g.frame); ok(`${n}: first screen fits`, !f.length, f.join('; '));
  await g.f.locator('#btn-play').tap(); await g.p.waitForTimeout(500);
  const box = await g.f.locator('.act.big').boundingBox(); ok(`${n}: thumb buttons`, !!box); { const a = await g.f.locator('#beat').evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().toJSON(); }), b = await g.f.locator('#course').evaluate((e) => e.getBoundingClientRect().toJSON()); ok(`${n}: no words on top of others`, a.right < b.left || a.bottom < b.top || b.bottom < a.top); } f = await fits(g.frame); ok(`${n}: running fits`, !f.length, f.join('; '));
  const cd = await g.c.newCDPSession(g.p); const send = (t, pts) => cd.send('Input.dispatchTouchEvent', { type: t, touchPoints: pts }); const j = box && { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  if (n === 'phone' || n === 'upright') { await play(g, async () => { await send('touchStart', [j]); }, () => send('touchEnd', [])); await g.p.waitForTimeout(200); ok(`${n}: thumbs get him home`, await g.f.locator('#over-part').isVisible()); f = await fits(g.frame); ok(`${n}: the end fits`, !f.length, f.join('; ')); await g.shot(`${n}-over`); await g.f.locator('#btn-next').tap(); await g.p.waitForTimeout(1700); }
  await g.shot(`${n}-run`); await g.c.close(); }
ok('nothing is fetched from anywhere else', !outside.length, outside.join(' ')); ok('nothing is missing', !missing.filter(u => u !== '/favicon.ico').length, missing.join(' ')); ok('no errors', !errors.length, errors.slice(0, 3).join(' | '));
await browser.close(); files.close(); shop.close(); if (bad) { console.log(`${bad} failed`); process.exit(1); } console.log('the page is whole');
