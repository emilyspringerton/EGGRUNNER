// The game without its page, for tools and tests: load the wasm, press keys, look.
import fs from 'node:fs'; import zlib from 'node:zlib';
export const F = { x: 0, y: 1, v: 2, vx: 3, vy: 4, ang: 5, w: 6, rot: 7, breath: 11, end: 22 }, I = { mode: 32, t: 33, clock: 34, eggs: 35, lost: 36, flips: 37, winded: 38, total: 50, coins: 26, coinTotal: 27 };
export const BACK = 1, ON = 2, JUMP = 4, DUCK = 8;
export function load(path) { const mod = new WebAssembly.Module(fs.readFileSync(path)); return () => { const x = new WebAssembly.Instance(mod, {}).exports; x.eg_init(); return x; }; }
export const sf = (x, k) => new DataView(x.memory.buffer).getFloat32(x.eg_state() + k * 4, true), si = (x, k) => new DataView(x.memory.buffer).getInt32(x.eg_state() + k * 4, true);
export function png(path, buf, w, h) {
  const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(buf.buffer, buf.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const T = new Int32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; }), crc = (b) => { let c = -1; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const ch = (t, d) => { const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length); o.write(t, 4); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; }, ih = Buffer.alloc(13);
  ih.writeUInt32BE(w); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6; fs.writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', zlib.deflateSync(raw)), ch('IEND', Buffer.alloc(0))])); }
export const shot = (x, path) => { x.eg_pause(0); x.draw_bang(1, 16); png(path, new Uint8Array(x.memory.buffer, x.eg_fb(), 640 * 360 * 4), 640, 360); };
