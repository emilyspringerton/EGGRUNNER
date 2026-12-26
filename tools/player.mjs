// An ordinary player: sees a little way ahead, jumps at edges and hurdles, ducks under bars, levels himself in the air. Sprints only if told to; late by a few ticks.
import { sf, si, F, I, BACK, ON, JUMP, DUCK } from './lib.mjs';
export function outline(x) { const d = new DataView(x.memory.buffer), n = si(x, 55), P = [], T = []; for (let i = 0; i < n; i++) P.push([d.getFloat32(0x311000 + i * 8, true), d.getFloat32(0x311004 + i * 8, true)]); for (let i = 0; i < si(x, 56); i++) T.push([d.getInt32(0x318000 + i * 32, true), d.getFloat32(0x318004 + i * 32, true)]); return { P, T }; }
export function play(x, track, { sprint = false, late = 0, seed = 1, watch = null, limit = 9000 } = {}) {
  x.eg_start(track, 0); const { P, T } = outline(x); let s = seed * 7919; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const slope = (X) => { let i = P.length - 1; while (i > 0 && P[i][0] > X) i--; const a = P[i], b = P[Math.min(i + 1, P.length - 1)]; return b[0] - a[0] < 0.001 ? 0 : Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const jumps = []; for (let i = 1; i + 1 < P.length; i++) if (P[i + 1][1] < 1 && P[i][1] > 1) jumps.push(P[i][0] - 2.5); for (const [k, X] of T) if (k === 2) jumps.push(X - 11); const ducks = T.filter((t) => t[0] === 3).map((t) => t[1]);
  let hold = 0, off = 0; const wobble = () => (rnd() - 0.5) * 2 * late;
  for (let t = 0; t < limit; t++) {
    const mode = si(x, I.mode), X = sf(x, F.x), v = sf(x, F.v); let k = 0;
    if (mode === 5) return { clock: si(x, I.clock), time: x.run_time(), eggs: si(x, I.eggs), coins: si(x, I.coins), coinTotal: si(x, I.coinTotal), total: si(x, I.total), lost: si(x, I.lost), flips: si(x, I.flips), ticks: t };
    if (mode === 4) { off = wobble(); hold = 0; }
    if (mode === 1) {
      if (hold <= 0) for (const J of jumps) if (X + off >= J && X + off - v <= J + 2) { hold = 26; off = wobble(); break; }
      if (sprint && sf(x, F.breath) > 120 && si(x, I.winded) === 0) k |= ON;
      if (ducks.some((D) => X > D - 14 - 6 * v && X < D + 2.5)) { k |= DUCK; hold = 0; }
    } else if (mode === 2) { const a = sf(x, F.ang), want = slope(X + sf(x, F.vx) * 12), w = sf(x, F.w), e = want - (a + w * 7); if (t % 3 === 0 || true) { if (e > 0.12) k |= BACK; else if (e < -0.12) k |= ON; } }
    if (hold > 0) { k |= JUMP; hold--; }
    x.eg_keys(k); x.eg_tick(1); if (watch) watch(x, t);
  }
  return null;
}
