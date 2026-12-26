// Plays the courses by itself, to know that each can be run and how fast. A beam search over the four keys, six ticks at a time, on the real wasm.
//   node tools/drive.mjs <game.wasm> [track]            how fast, and what it did
//   node tools/drive.mjs <game.wasm> --prove            ... and writes tests/gold.json: three stars on every course
//   node tools/drive.mjs <game.wasm> --demo             ... and writes game/run/eg_demo.prn, the title screen's run
import fs from 'node:fs'; import { load, sf, si, F, I, BACK, ON, JUMP, DUCK } from './lib.mjs';
const ACTS = [0, ON, JUMP, JUMP | ON, BACK, JUMP | BACK, DUCK, DUCK | ON], T0 = 0x318000, S0 = 0x310000;
// coins: 0 looks for the fastest run and takes the coins it happens to meet; 1 wants every coin, and then to be fast
export function drive(make, track, width = 90, log = false, coins = 0) {
  const x = make(); x.eg_start(track, 0); const m = new Uint8Array(x.memory.buffer), T1 = T0 + 250 * 32; while (si(x, I.mode) === 0) { x.eg_keys(0); x.eg_tick(1); }
  const save = () => [m.slice(S0, S0 + 256), m.slice(T0, T1)], back = (s) => { m.set(s[0], S0); m.set(s[1], T0); }; const end = sf(x, F.end), C = []; { const d = new DataView(x.memory.buffer); for (let i = 0; i < si(x, 56); i++) if (d.getInt32(T0 + i * 32, true) === 5) C.push(d.getFloat32(T0 + i * 32 + 4, true)); }
  let beam = [{ s: save(), keys: '' }], best = null;
  for (let step = 0; step < 900 && beam.length; step++) {
    const next = new Map();
    for (const b of beam) for (const a of ACTS) {
      back(b.s); x.eg_keys(a); let done = false; for (let t = 0; t < 6 && !done; t++) { x.eg_tick(1); done = si(x, I.mode) === 5; }
      const keys = b.keys + String.fromCharCode(65 + a);
      if (done) { const time = x.run_time(); if (!best || (coins ? si(x, I.coins) - best.coins || best.time - time : best.time - time) > 0) best = { time, coins: si(x, I.coins), coinTotal: si(x, I.coinTotal), clock: si(x, I.clock), keys, eggs: si(x, I.eggs), total: si(x, I.total), flips: si(x, I.flips), lost: si(x, I.lost) }; continue; }
      const mode = si(x, I.mode), X = sf(x, F.x), v = mode === 2 ? sf(x, F.vx) : sf(x, F.v), ang = sf(x, F.ang), rot = Math.abs(sf(x, F.rot));
      const score = X + 26 * v + 0.012 * sf(x, F.breath) + 55 * (0.5 * si(x, I.flips) + 0.2 * si(x, I.eggs)) - (mode === 4 ? 60 : 0) - (coins ? 400 * (C.filter((c) => c < X - 3).length - si(x, I.coins)) : 0) + (mode === 2 && rot > 1 ? 5 * rot : 0);
      const id = [mode, Math.round(X * 1.5), Math.round(sf(x, F.y)), Math.round(v * 12), Math.round(ang * 4), si(x, I.eggs), si(x, I.flips), si(x, I.coins)].join();
      const o = next.get(id); if (!o || o.score < score) next.set(id, { score, keys, s: save() });
    }
    beam = [...next.values()].sort((p, q) => q.score - p.score).slice(0, width);
    if (best && step * 6 > best.clock + 90) break;
    if (log && step % 40 === 0 && beam[0]) { back(beam[0].s); console.log(' ', step, sf(x, F.x).toFixed(0), '/', end.toFixed(0), 'mode', si(x, I.mode)); }
  }
  return best;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const make = load(process.argv[2]), x = make(), S = (n) => (n / 60).toFixed(1); const str = (a) => { const b = new Uint8Array(x.memory.buffer); let s = ''; while (b[a]) s += String.fromCharCode(b[a++]); return s; };
  if (process.argv[3] === '--demo') {
    const r = drive(make, 4, 160, false, 1); fs.writeFileSync(new URL('../game/run/eg_demo.prn', import.meta.url), `;; WRITTEN BY tools/drive.mjs -- do not edit. A run of Practice Square, for the title screen.\n(defn demo-length [] : I32 ${r.keys.length})\n(defn demo-run [] : String "${r.keys}")\n`); console.log('demo', S(r.time), r.keys.length);
  } else if (process.argv[3] === '--prove') {
    // tests/gold.json: for every course a run with all the coins in it, for tests/game.mjs to play again
    const out = []; for (let k = 0; k < x.eg_tracks(); k++) { let r = null; for (const w of [120, 160, 220, 300]) { const q = drive(make, k, w, false, 1); if (q && (!r || q.coins > r.coins || (q.coins === r.coins && q.time < r.time))) r = q; if (r && r.coins === r.coinTotal && r.time <= x.eg_par(k)) break; } out.push(r.keys); console.log(k, str(x.eg_name(k)).padEnd(16), `${S(r.time)} of ${S(x.eg_par(k))}  coins ${r.coins}/${r.coinTotal}`, r.coins === r.coinTotal && r.time <= x.eg_par(k) ? 'three stars' : 'NOT PROVEN'); }
    fs.writeFileSync(new URL('../tests/gold.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
  } else for (let k = 0; k < x.eg_tracks(); k++) if (process.argv[3] === undefined || +process.argv[3] === k) { const t = Date.now(), r = drive(make, k, 120, process.argv[4] === 'log', 1); console.log(k, str(x.eg_name(k)).padEnd(16), r ? `clock ${S(r.clock)}  counts ${S(r.time)}  eggs ${r.eggs}/${r.total}  coins ${r.coins}/${r.coinTotal}  flips ${r.flips}  falls ${r.lost}` : 'NOT FINISHED', `(${((Date.now() - t) / 1000).toFixed(0)} s)`); }
}
