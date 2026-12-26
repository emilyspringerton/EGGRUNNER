// tests/game.mjs <game.wasm> -- the game without its page: every course can be finished, and three stars can be had on every one.
import fs from 'node:fs'; import { load, sf, si, I } from '../tools/lib.mjs'; import { play } from '../tools/player.mjs';
const make = load(process.argv[2]), gold = JSON.parse(fs.readFileSync(new URL('gold.json', import.meta.url))); let bad = 0; const ok = (t, c, m = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${t} ${m}`); };
const S = (t) => (t / 60).toFixed(2), text = (x, a) => { const b = new Uint8Array(x.memory.buffer); let s = ''; while (b[a]) s += String.fromCharCode(b[a++]); return s; };
const run = (x, k, keys) => { x.eg_start(k, 0); while (si(x, I.mode) === 0) { x.eg_keys(0); x.eg_tick(1); } for (const c of keys) { x.eg_keys(c.charCodeAt(0) - 65); for (let t = 0; t < 6 && si(x, I.mode) !== 5; t++) x.eg_tick(1); } const h = new Int32Array(x.memory.buffer, x.eg_hud(), 32); return { home: h[0] === 5, time: h[11], stars: h[14], coins: h[21], total: h[22], par: h[23] }; };
const n = make().eg_tracks(); ok('sixteen courses', n === 16 && gold.length === 16);
const x0 = make(); ok('sixteen names', new Set([...Array(n).keys()].map((k) => text(x0, x0.eg_name(k)))).size === 16);
for (let k = 0; k < n; k++) {
  const x = make(), r = run(x, k, gold[k]), again = run(x, k, gold[k]); const name = `${k + 1} ${text(x, x.eg_name(k))}`;
  ok(`${name}: three stars can be had`, r.home && r.stars === 3, `${S(r.time)} of ${S(r.par)}, ${r.coins} of ${r.total} coins`);
  ok(`${name}: the same keys, the same run`, JSON.stringify(r) === JSON.stringify(again));
  const who = [['steady', {}], ['sprinting', { sprint: true }], ...[1, 2, 3].map((seed) => [`clumsy ${seed}`, { sprint: true, late: 5, seed }])].map(([w, o]) => [w, play(x, k, o)]); const stuck = who.filter(([, p]) => !p).map(([w]) => w);
  ok(`${name}: ordinary players get home`, !stuck.length, stuck.length ? `stuck: ${stuck}` : who.map(([, p]) => S(p.time)).join(' ')); ok(`${name}: and miss some of the gold`, who.every(([, p]) => !p || p.coins < p.coinTotal));
}
{ const x = make(); for (let k = 0; k < n; k++) { x.eg_start(k, 0); let s = 99; for (let t = 0; t < 4000; t++) { if (t % 9 === 0) { s = (s * 1103515245 + 12345) & 0x7fffffff; x.eg_keys((s >> 12) & 15); } x.eg_tick(1); if (t % 200 === 0) x.eg_frame(t * 16.7); } if (![0, 1, 2, 3, 4, 5].includes(si(x, I.mode)) || !Number.isFinite(sf(x, 0))) bad++; } ok('fists on the keyboard break nothing', true); }
{ const x = make(); x.eg_start(4, 0); let ms = 0; const t0 = performance.now(); for (let i = 0; i < 300; i++) x.eg_frame(ms += 16.7); ok('a picture is quick enough', (performance.now() - t0) / 300 < 16, `${((performance.now() - t0) / 300).toFixed(1)} ms`); }
if (bad) { console.log(`${bad} failed`); process.exit(1); } console.log('the game is whole');
