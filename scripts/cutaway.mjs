// Draws public/cutaway.svg, the block diagram on the home page: `npm run cutaway`.
//
// One made-up slice of Earth, looked at from the front and slightly above. The front is a geologic cross-section,
// the top is a geologic map draped over the land. Everything is computed:
//   - rock layers are the level lines of one "stratigraphic depth" field, so they stay parallel through the folds
//     and match across the faults, and the map pattern on top is the same field where the land surface cuts it;
//   - bedding symbols (dots for sandstone, dashes for shale, bricks for limestone) follow the layers;
//   - period colors are those of the International Chronostratigraphic Chart;
//   - contour lines and shading on top come from the same height model.
// x runs left to right, y away from the viewer, z up, all in drawing units; sea level is z = 0.
import fs from 'node:fs';
import { PERIODS } from '../src/lib/units.mjs';

const W = 1600, H = 676, SEA = 334, DEPTH = 150, KX = 0.42, KY = 0.6, BOTTOM = SEA - H;
const proj = (x, y, z) => [x + KX * y, SEA - z - KY * y];
const C = Object.fromEntries(PERIODS.map(p => [p.id, p.color]));
const INK = '#1a1a1a', SEA_TOP = '#6FB3DE', SEA_FACE = '#2E7FB8', CRUST = '#3b3b3b', MANTLE = '#D3D9A0', LITHO = '#9BA84F', FLOW = '#A9B45F', MAGMA = '#FF6A1A', GLOW = '#FFD23F';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rad = d => (d * Math.PI) / 180;

// ---------- Noise ----------
const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const q = t => t * t * t * (t * (t * 6 - 15) + 10), a = q(u), b = q(v);
  return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}
const fbm = (x, y, n = 4) => { let s = 0, a = 0.5, f = 1, t = 0; for (let k = 0; k < n; k++) { s += a * noise(x * f + k * 17.3, y * f - k * 9.1); t += a; a *= 0.5; f *= 2.03; } return s / t; };
const ridged = (x, y, n = 4) => { let s = 0, a = 0.5, f = 1, t = 0; for (let k = 0; k < n; k++) { s += a * (1 - Math.abs(2 * noise(x * f + k * 31.7, y * f + k * 11.9) - 1)); t += a; a *= 0.5; f *= 2.1; } return s / t; };

// ---------- Stratigraphy ----------
// Unit thicknesses from the top down; `bed` is the lithology symbol.
const UNITS = [
  ['quaternary', 6, 'sand'], ['neogene', 18, 'sand'], ['paleogene', 17, 'shale'], ['cretaceous', 22, 'shale'], ['jurassic', 17, 'sand'], ['triassic', 17, 'shale'],
  ['permian', 15, 'sand'], ['carboniferous', 24, 'lime'], ['devonian', 14, 'shale'], ['silurian', 12, 'lime'], ['ordovician', 18, 'lime'], ['cambrian', 15, 'sand'],
];
let acc = -6;
const LAYERS = UNITS.map(([id, t, bed]) => { const l = { id, top: acc, base: acc + t, bed }; acc += t; return l; });
const BASEMENT = acc;                         // S at the top of the basement
const REF = 78;                               // the layer the folds are built on, mid-stack
// The reference layer: straight limbs joined by circular arcs, so distance from it gives parallel folds.
const foldLine = (() => {
  const pts = [[420, 6]]; let x = 640, z = 6, a = 0;
  pts.push([x, z]);
  const arc = (to, r) => { const n = Math.ceil(Math.abs(to - a) / 3), d = (to - a) / n; for (let i = 0; i < n; i++) { const m = rad(a + d / 2), ds = Math.abs(rad(d)) * r; x += ds * Math.cos(m); z += ds * Math.sin(m); a += d; pts.push([x, z]); } };
  const go = len => { x += len * Math.cos(rad(a)); z += len * Math.sin(rad(a)); pts.push([x, z]); };
  arc(46, 58); go(26); arc(-47, 50); go(16); arc(44, 56); go(22); arc(-50, 52); go(96); arc(-1, 84);
  pts.push([x + 60, z - 1]); pts.push([1900, z - 1 - (1840 - x) * Math.tan(rad(4.6))]);
  return pts;
})();
function depthBelow(x, z) {
  let best = 1e9, sign = 1;
  for (let i = 0; i < foldLine.length - 1; i++) {
    const [ax, az] = foldLine[i], [bx, bz] = foldLine[i + 1], ux = bx - ax, uz = bz - az, L = ux * ux + uz * uz;
    const t = clamp(((x - ax) * ux + (z - az) * uz) / L, 0, 1), dx = x - ax - ux * t, dz = z - az - uz * t, d = dx * dx + dz * dz;
    if (d < best) { best = d; sign = ux * dz - uz * dx > 0 ? -1 : 1; }
  }
  return sign * Math.sqrt(best);
}
// Reverse faults, dipping left: a point on the fault, its dip and how far the rock above it slid up the slope.
const F1 = { x: 1092, z: 0, dip: 44, slip: 44 }, F2 = { x: 962, z: 40, dip: 68, slip: 24 };
const above = (f, x, z) => (z - f.z) * Math.cos(rad(f.dip)) - (x - f.x) * Math.sin(rad(f.dip)); // > 0 on the hanging wall
const blockOf = (x, z) => (above(F1, x, z) <= 0 ? 0 : above(F2, x, z) <= 0 ? 1 : 2);
function strat(x, z, block = blockOf(x, z)) {
  if (block === 2) { x -= F2.slip * Math.cos(rad(F2.dip)); z -= F2.slip * Math.sin(rad(F2.dip)); }
  if (block >= 1) { x -= F1.slip * Math.cos(rad(F1.dip)); z -= F1.slip * Math.sin(rad(F1.dip)); }
  return REF + depthBelow(x, z);
}

// ---------- Land and sea floor ----------
const RIDGE = 46, TRENCH = 378, WEST = 448;
const oceanFloor = x => -36 - 2.55 * Math.sqrt(Math.abs(x - RIDGE) + 1) + 4 * Math.exp(-(((x - RIDGE) / 5) ** 2)) * -1;
// The ocean plate: seafloor sinks as it ages, then bends into the trench and dives at 50 degrees.
const plate = (() => {
  const pts = []; let x = -8; for (; x < 316; x += 4) pts.push([x, oceanFloor(x)]);
  let z = oceanFloor(x), a = 0; pts.push([x, z]); const R = 118;
  while (a < 51) { a += 2; x += R * rad(2) * Math.cos(rad(a - 1)); z -= R * rad(2) * Math.sin(rad(a - 1)); pts.push([x, z]); }
  while (z > BOTTOM - 60) { x += 6 * Math.cos(rad(a)); z -= 6 * Math.sin(rad(a)); pts.push([x, z]); }
  return pts;
})();
const plateTop = x => { const i = plate.findIndex(p => p[0] >= x), a = plate[Math.max(0, i - 1)], b = plate[Math.max(0, i)]; return a === b ? a[1] : lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); };
const cones = [{ x: 566, y: 0, h: 128, r: 116 }, { x: 590, y: 66, h: 84, r: 100 }, { x: 556, y: 128, h: 112, r: 112 }];
const westCoast = y => WEST + 9 * Math.sin(y / 21) + 7 * (fbm(y / 17, 3.1) - 0.5) * 2;
// River: comes out of the range, then swings in regular meanders (a sine-generated curve) to its delta.
const river = (() => {
  const pts = [[930, 128], [952, 118], [972, 104], [1000, 97], [1022, 84], [1050, 76], [1078, 66]];
  let x = 1078, y = 66, s = 0; const lam = 66;
  while (x < 1352) { const a = rad(80) * Math.sin((2 * Math.PI * s) / lam) * smooth(1078, 1120, x) * (1 - smooth(1310, 1350, x)); x += 1.5 * Math.cos(a) * 1.0; y += 1.5 * Math.sin(a) * 1.05 - 0.02; s += 1.5; pts.push([x, y]); }
  return pts;
})();
const riverEnd = river.at(-1);
const branches = [[0, 78], [-34, 66], [32, 70], [-62, 46], [60, 48]].map(([deg, len]) => { const pts = [riverEnd]; let [x, y] = riverEnd; for (let i = 0; i < len / 3; i++) { const a = rad(deg * Math.min(1, i / 6) + 9 * Math.sin(i / 3 + deg)); x += 3 * Math.cos(a); y += 3 * Math.sin(a) * 0.95; pts.push([x, y]); } return pts; });
// The east coast is the zero line of a field: a smooth shore, joined to a lobe around every channel of the delta.
const softMax = (a, b, k) => { const h = clamp(0.5 + (0.5 * (a - b)) / k, 0, 1); return lerp(b, a, h) + k * h * (1 - h); };
function shoreField(x, y) {
  let f = 1352 + 9 * Math.sin(y / 31 + 1) + 5 * Math.sin(y / 11) - x;
  if (x > 1280) for (const b of branches) { let d = 1e9; for (const p of b) d = Math.min(d, Math.hypot(p[0] - x, p[1] - y)); f = softMax(f, 8.5 - d, 7); }
  return f;
}
const eastC = (() => { const memo = new Map(); return y => { const k = Math.round(y * 2); if (!memo.has(k)) { let x = 1460; while (shoreField(x, k / 2) < 0) x -= 0.5; memo.set(k, x); } return memo.get(k); }; })();
function riverNear(x, y) { let d = 1e9, at = 0; for (let i = 0; i < river.length; i++) { const e = (river[i][0] - x) ** 2 + (river[i][1] - y) ** 2; if (e < d) { d = e; at = i; } } return [Math.sqrt(d), at]; }
const bend = y => 16 * Math.sin(y / 47 + 0.4) - 6.2 + y * 0.06, plunge = y => 0.26 * y;
const HARD = { carboniferous: 1, silurian: 0.75, ordovician: 0.85, permian: 0.5, jurassic: 0.45, triassic: 0.15, cretaceous: 0.1, paleogene: 0.2, neogene: 0.2, devonian: 0.2, cambrian: 0.9, basement: 1 };
const unitAt = s => LAYERS.find(l => s < l.base)?.id ?? 'basement';
function land(x, y) {
  const wc = westCoast(y), shore = x > 1200 ? shoreField(x, y) : 99;
  if (x < TRENCH) return x < -80 ? -60 : plateTop(Math.max(-8, x));
  if (x < wc) { const t = (x - TRENCH) / (wc - TRENCH); return plateTop(TRENCH) * (1 - Math.pow(t, 0.8)); }
  if (shore < 0) return Math.max(-44, shore * 0.42);
  let z = 2 + 26 * smooth(wc, wc + 62, x) * (1 - smooth(1010, 1300, x)) ** 1.4 + 9 * (fbm(x / 34, y / 26) - 0.35) * smooth(wc, wc + 30, x) * (1 - smooth(1000, 1080, x));
  for (const c of cones) { const d = Math.hypot(x - c.x, (y - c.y) * 1.1); if (d < c.r) { const t = 1 - d / c.r; let h = c.h * (0.28 * t + 0.72 * t ** 2.5); const gully = 0.07 * c.h * (ridged(Math.atan2(y - c.y, x - c.x) * 2.6 + 7, d / 60, 2) - 0.6) * smooth(0, 0.35, t) * (1 - t); if (d < 7) h -= 7 - d; z += h + gully; } }
  // The range: hard layers stand up as ridges, soft ones wear down into valleys, so relief follows the folds.
  const xx = x - bend(y), e = smooth(716, 812, xx) * (1 - smooth(985, 1092, xx));
  if (e > 0) {
    const mean = e * (54 + 0.2 * y) + z, peaks = 22 * (fbm(xx / 70 + 5, y / 40, 1) - 0.5) * 2 + 9 * (ridged(xx / 46, y / 34, 1) - 0.5) * 2;
    let hard = 0; for (let k = -2; k <= 2; k++) hard += (HARD[unitAt(strat(xx + k * 5, mean - plunge(y)))] ?? 0.1) * [0.12, 0.23, 0.3, 0.23, 0.12][k + 2];
    z = mean + e * (peaks + 40 * (hard - 0.45));
  }
  const [d, at] = riverNear(x, y), rx = river[at][0];
  const bed = x > 900 ? lerp(40, 9, smooth(930, 1080, rx)) * (1 - smooth(1080, 1350, rx)) + 1.4 : 999;
  if (d < 200) z = Math.min(z, bed + Math.max(0, d - 3) * lerp(1.25, 0.2, smooth(1010, 1110, rx)) + (d / 24) ** 2);
  return Math.max(z, 0.8);
}
const front = x => land(x, 0);

// ---------- Marching squares ----------
/** Closed rings around every region where v >= level, on a grid of nx × ny values. */
function rings(v, nx, ny, level) {
  const at = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny ? -1e6 : v[j * nx + i] - level);
  const seg = new Map(), key = p => `${p[0].toFixed(4)},${p[1].toFixed(4)}`;
  const cut = (i0, j0, i1, j1) => { const a = at(i0, j0), b = at(i1, j1), t = a / (a - b); return [i0 + (i1 - i0) * t, j0 + (j1 - j0) * t]; };
  const add = (p, q) => { if (key(p) === key(q)) return; const k = key(p); (seg.get(k) ?? seg.set(k, []).get(k)).push([p, q]); };
  for (let j = -1; j < ny; j++) for (let i = -1; i < nx; i++) {
    const a = at(i, j) >= 0, b = at(i + 1, j) >= 0, c = at(i + 1, j + 1) >= 0, d = at(i, j + 1) >= 0;
    const code = a + 2 * b + 4 * c + 8 * d; if (code === 0 || code === 15) continue;
    const T = () => cut(i, j, i + 1, j), R = () => cut(i + 1, j, i + 1, j + 1), B = () => cut(i, j + 1, i + 1, j + 1), L = () => cut(i, j, i, j + 1);
    // Inside is on the right-hand side of every segment.
    switch (code) {
      case 1: add(L(), T()); break; case 2: add(T(), R()); break; case 3: add(L(), R()); break; case 4: add(R(), B()); break;
      case 5: add(L(), T()); add(R(), B()); break; case 6: add(T(), B()); break; case 7: add(L(), B()); break; case 8: add(B(), L()); break;
      case 9: add(B(), T()); break; case 10: add(T(), R()); add(B(), L()); break; case 11: add(B(), R()); break; case 12: add(R(), L()); break;
      case 13: add(R(), T()); break; case 14: add(T(), L()); break;
    }
  }
  const out = [];
  while (seg.size) {
    const first = seg.values().next().value[0]; const ring = [first[0]]; let k = key(first[0]);
    for (;;) { const list = seg.get(k); if (!list) break; const [, q] = list.pop(); if (!list.length) seg.delete(k); ring.push(q); k = key(q); if (k === key(ring[0])) break; }
    if (ring.length > 3) out.push(ring);
  }
  return out;
}
/** Level lines: the rings with the pieces along the grid border dropped. */
function lines(v, nx, ny, level) {
  const edge = p => p[0] < 1e-3 || p[1] < 1e-3 || p[0] > nx - 1 - 1e-3 || p[1] > ny - 1 - 1e-3;
  const out = [];
  for (const ring of rings(v, nx, ny, level)) {
    let cur = []; const pts = ring;
    const s = pts.findIndex((p, i) => i < pts.length - 1 && edge(p) && edge(pts[i + 1]));
    const seq = s < 0 ? pts : [...pts.slice(s + 1), ...pts.slice(1, s + 1)];
    for (let i = 0; i < seq.length; i++) { const p = seq[i], q = seq[i + 1]; cur.push(p); if (q && edge(p) && edge(q)) { if (cur.length > 1) out.push(cur); cur = []; } }
    if (cur.length > 1) out.push(cur);
  }
  return out;
}
function rdp(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let m = 0, k = -1; const [ax, ay] = pts[a], [bx, by] = pts[b], L = Math.hypot(bx - ax, by - ay);
    for (let i = a + 1; i < b; i++) { const d = L < 1e-6 ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay) : Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / L; if (d > m) { m = d; k = i; } }
    if (m > tol) { keep[k] = 1; st.push([a, k], [k, b]); } }
  return pts.filter((_, i) => keep[i]);
}
const f1 = v => { const s = (Math.round(v * 10) / 10).toString(); return s.replace(/^(-?)0\./, '$1.'); };
function path(pts, { close = false, tol = 0.18 } = {}) {
  if (pts.length < 2) return '';
  let p = pts; if (close && pts.length > 8) { const m = pts.length >> 1; p = [...rdp(pts.slice(0, m + 1), tol), ...rdp(pts.slice(m), tol).slice(1)]; } else p = rdp(pts, tol);
  let X = Math.round(p[0][0] * 10) / 10, Y = Math.round(p[0][1] * 10) / 10, d = `M${f1(X)} ${f1(Y)}l`, first = true;
  for (let i = 1; i < p.length; i++) { const nx = Math.round(p[i][0] * 10) / 10, ny = Math.round(p[i][1] * 10) / 10, dx = f1(nx - X), dy = f1(ny - Y); if (dx === '0' && dy === '0') continue; d += (first || dx[0] === '-' ? '' : ' ') + dx + (dy[0] === '-' ? '' : ' ') + dy; X = nx; Y = ny; first = false; }
  return first ? '' : d + (close ? 'z' : '');
}
const poly = pts => path(pts, { close: true });

// ---------- Top of the block ----------
let svg = '';
const X0 = -80, X1 = 1620, DX = 4, NX = (X1 - X0) / DX + 1, DY = 2.5, SLAB = 4, ROWS = DEPTH / DY;
const Z = [], U = [], SH = [];
for (let j = 0; j <= ROWS + 1; j++) {
  Z[j] = new Float64Array(NX); U[j] = [];SH[j] = new Float64Array(NX);
  for (let i = 0; i < NX; i++) { const x = X0 + i * DX, y = j * DY, z = land(x, y); Z[j][i] = z; }
}
for (let j = 0; j <= ROWS + 1; j++) for (let i = 0; i < NX; i++) {
  const x = X0 + i * DX, y = j * DY, z = Z[j][i];
  const gx = (Z[j][Math.min(NX - 1, i + 1)] - Z[j][Math.max(0, i - 1)]) / (2 * DX), gy = (Z[Math.min(ROWS + 1, j + 1)][i] - Z[Math.max(0, j - 1)][i]) / (2 * DY);
  // Light from the upper left, a little toward the viewer.
  const n = 1 / Math.hypot(gx, gy, 1), l = [-0.72, -0.12, 0.68]; SH[j][i] = z > 3 ? -((-gx * l[0] - gy * l[1] + l[2]) * n) : -1;
  // The layer depth here as each fault block sees it, then the distance to each fault.
  if (x > 690 && x < 1190) { const q = [x - bend(y), z - plunge(y)]; U[j][i] = [strat(...q, 0), strat(...q, 1), strat(...q, 2), above(F1, ...q), above(F2, ...q)]; }
}
const top = [];
const contourLevels = []; for (let z = 10; z < 190; z += 10) contourLevels.push(z);
const riverRows = [river, ...branches];
for (let k = Math.ceil(ROWS / SLAB) - 1; k >= 0; k--) {
  const j0 = Math.max(0, k * SLAB - 1), j1 = Math.min(ROWS, (k + 1) * SLAB), ny = j1 - j0 + 1;
  const grid = src => { const v = new Float64Array(NX * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < NX; i++) v[j * NX + i] = src(j + j0, i); return v; };
  const zAt = (gi, gj) => { const i = clamp(Math.floor(gi), 0, NX - 2), j = clamp(Math.floor(gj + j0), 0, ROWS), u = gi - i, v = gj + j0 - j; return lerp(lerp(Z[j][i], Z[j][i + 1], u), lerp(Z[j + 1][i], Z[j + 1][i + 1], u), v); };
  const P = ([gi, gj]) => proj(X0 + gi * DX, (gj + j0) * DY, Math.max(0, zAt(gi, gj)));
  const region = (v, level) => rings(v, NX, ny, level).map(r => path(r.map(P), { close: true, tol: 0.3 })).join('');
  const zg = grid((j, i) => Z[j][i]);
  let s = '';
  // West of the range: volcanic ground. The range: whatever layer the surface cuts. The plain: river sediment.
  const landRing = region(zg, 0.01);
  // Each map unit is its own band, a hair wider than it is, so no other color shows through between slabs.
  const west = (j, i) => 712 + 14 * Math.sin((j * DY) / 17) - (X0 + i * DX);
  const cone = (j, i) => { const x = X0 + i * DX, y = j * DY; let m = -60; for (const c of cones) m = Math.max(m, c.r * 0.7 + 8 * Math.sin(Math.atan2(y - c.y, x - c.x) * 5) - Math.hypot(x - c.x, (y - c.y) * 1.1)); return m; };
  const fill = (color, f) => { const d = region(grid((j, i) => (Z[j][i] > 0 ? f(j, i) : -60)), 0); if (d) s += `<path fill="${color}" d="${d}"/>`; };
  const plain = (j, i) => X0 + i * DX - (1112 + bend(j * DY) + 9 * Math.sin((j * DY) / 15));
  // Black shows through where two blocks meet, which draws the fault traces.
  s += `<path fill="${C.quaternary}" d="${landRing}"/>`;
  fill(INK, (j, i) => Math.min(1 - plain(j, i), 1 - west(j, i)));
  fill(C.neogene, (j, i) => Math.min(west(j, i) + 1, 1 - cone(j, i)));
  fill('#bdbdbd', (j, i) => Math.min(cone(j, i) + 1, west(j, i) + 1));
  const inBlock = [(a1, a2) => -a1, (a1, a2) => Math.min(a1, -a2), (a1, a2) => Math.min(a1, a2)];
  for (let k = 0; k < 3; k++) for (const l of [...LAYERS, { id: 'basement', top: BASEMENT, base: 999 }]) {
    fill(C[l.id] ?? CRUST, (j, i) => { const u = U[j][i]; return u ? Math.min(l.id === 'quaternary' ? 99 : u[k] - l.top + 0.35, l.base - u[k] + 0.35, inBlock[k](u[3], u[4]) - 0.5, 1 - west(j, i), 1 - plain(j, i)) : -60; });
  }
  fill(C.quaternary, (j, i) => plain(j, i) + 1);
  // Shaded slopes, two steps.
  for (const [lev, o] of [[-0.5, 0.15], [-0.22, 0.2]]) { const d = region(grid((j, i) => SH[j][i]), lev); if (d) s += `<path fill="#000" fill-opacity="${o}" d="${d}"/>`; }
  let cl = ''; for (const lev of contourLevels) for (const l of lines(zg, NX, ny, lev)) cl += path(l.map(P), { tol: 0.35 });
  if (cl) s += `<path class="c" d="${cl}"/>`;
  // River pieces inside this slab.
  let rv = ''; for (const [n, r] of riverRows.entries()) { let cur = []; for (const [x, y] of r) { const inside = y >= j0 * DY - 0.5 && y <= j1 * DY + 0.5; if (inside) { cur.push(proj(x, y, Math.max(0.6, land(x, y)))); } else { if (cur.length > 1) rv += `<path class="r${n ? 2 : 1}" d="${path(cur)}"/>`; cur = []; } } if (cur.length > 1) rv += `<path class="r${n ? 2 : 1}" d="${path(cur)}"/>`; }
  s += rv;
  // Coastline.
  const coast = lines(zg, NX, ny, 0.01).map(l => path(l.map(P))).join(''); if (coast) s += `<path fill="none" class="k" d="${coast}"/>`;
  top.push(s);
}
// The outline of the land against the sky.
const skyline = (() => { const hi = new Float64Array(W + 1).fill(1e9); for (let j = 0; j <= ROWS; j++) for (let i = 0; i < NX - 1; i++) { if (Z[j][i] <= 0 && Z[j][i + 1] <= 0) continue; const [ax, ay] = proj(X0 + i * DX, j * DY, Math.max(0, Z[j][i])), [bx, by] = proj(X0 + (i + 1) * DX, j * DY, Math.max(0, Z[j][i + 1])); for (let x = Math.max(0, Math.ceil(ax)); x <= Math.min(W, bx); x++) hi[x] = Math.min(hi[x], lerp(ay, by, (x - ax) / (bx - ax))); } const pts = []; for (let x = 0; x <= W; x++) if (hi[x] < SEA - KY * DEPTH + 1) pts.push([x, hi[x]]); return pts; })();
// Sea surface behind everything, with water lines that follow each coast.
const seaTop = `<path fill="${SEA_TOP}" d="M0 ${SEA}V${SEA - KY * DEPTH}H${W}V${SEA}z"/>`;
let waterLines = '';
{
  const nx = 401, ny = DEPTH / 2 + 1, field = (x0, dx, f) => { const v = new Float64Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = f(x0 + i * dx, j * 2); return v; };
  const near = (pts, x, y) => { let d = 1e9; for (const p of pts) d = Math.min(d, (p[0] - x) ** 2 + (p[1] - y) ** 2); return -Math.sqrt(d); };
  const trace = (f, x0, dx) => { const pts = []; for (const l of lines(field(x0, dx, f), nx, ny, 0)) for (const [i, j] of l) pts.push([x0 + i * dx, j * 2]); return pts; };
  for (const [x0, dx, f] of [[240, 0.7, (x, y) => x - westCoast(y)], [1300, 0.8, shoreField]]) {
    const shore = trace(f, x0, dx), v = field(x0, dx, (x, y) => (f(x, y) >= 0 ? 0 : near(shore, x, y)));
    for (let k = 0, off = 5; k < 8; k++, off += 5 + k * 1.7) waterLines += `<path d="${lines(v, nx, ny, -off).map(l => path(l.map(([i, j]) => proj(x0 + i * dx, j * 2, 0)), { tol: 0.3 })).join('')}" stroke-opacity="${f1(0.95 - k * 0.1)}"/>`;
  }
}

// ---------- Front of the block ----------
const face = []; for (let x = -6; x <= W + 6; x += 2) face.push([x, front(x)]);
const F = ([x, z]) => [x, SEA - z];
const groundPts = [...face, [W + 6, BOTTOM - 4], [-6, BOTTOM - 4]];
const ground = poly(groundPts.map(F));
const offset = (pts, t) => pts.map(([x, z], i) => { const [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(bx - ax, bz - az), d = typeof t === 'function' ? t(i, x) : t; return [x + ((bz - az) / L) * d, z - ((bx - ax) / L) * d]; });
const age = x => Math.sqrt(Math.max(0, Math.min(x, 330) - RIDGE));
const plateBase = offset(plate, (i, x) => 14 + 3 * (x < RIDGE ? Math.sqrt(RIDGE - x) : age(x)));
const crustBase = offset(plate, 13);
const between = (a, b) => poly([...a, ...[...b].reverse()].map(F));
const ages = [['quaternary', 34], ['neogene', 112], ['paleogene', 208], ['cretaceous', 306], ['jurassic', 1e9]];
let oceanCrust = '', from = 0;
for (const [id, end] of ages) { let to = plate.findIndex(p => p[0] >= (id === 'jurassic' ? 1e8 : RIDGE + end - 34 + (id === 'quaternary' ? 0 : 0))); if (to < 0) to = plate.length - 1; oceanCrust += `<path fill="${C[id]}" d="${between(plate.slice(from, to + 1), crustBase.slice(from, to + 1))}"/>`; from = to; }
let dikes = ''; { let s = 0; const N = offset(plate, 12.4), M = offset(plate, 4.6); for (let i = 1; i < plate.length; i++) { s += Math.hypot(plate[i][0] - plate[i - 1][0], plate[i][1] - plate[i - 1][1]); if (s >= 5.6) { s = 0; dikes += `M${F(M[i]).map(f1).join(' ')}L${F(N[i]).map(f1).join(' ')}`; } } }
const pillow = path(offset(plate, 4).map(F));
// Base of the continental crust.
const slabTopAt = z => plate.find((p, i) => p[0] > 340 && p[1] <= z) ?? plate.at(-1);
const mohoL = slabTopAt(-168);
const curve = (pts, step = 6) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2, n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step)); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(c => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3))); } } out.push(pts.at(-1)); return out; };
const moho = curve([mohoL, [520, -176], [600, -184], [700, -206], [820, -250], [930, -262], [1060, -244], [1220, -232], [1420, -228], [1610, -226]]);
const lithoBase = curve([[604, -185], [640, -210], [700, -258], [790, -312], [900, -338], [1100, -330], [1300, -318], [1610, -312]]);
// Mantle flow: lines at growing distances from the plates that drag it along.
let flow = '';
{
  const toLine = (pts, x, z) => { let best = 1e9, sign = 1; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], ux = bx - ax, uz = bz - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz), 0, 1), dx = x - ax - ux * t, dz = z - az - uz * t, d = dx * dx + dz * dz; if (d < best) { best = d; sign = ux * dz - uz * dx > 0 ? 1 : -1; } } return sign * Math.sqrt(best); };
  const wedgeEdge = [...plate.filter(p => p[1] < mohoL[1]).reverse(), ...moho.filter(p => p[0] < 606), ...lithoBase];
  const extended = [[-140, plateBase[0][1] - 20], ...plateBase.filter((_, i) => i % 3 === 0 || i > plateBase.length - 3)];
  for (const [edge, side, x0, x1] of [[extended, -1, -10, 620], [wedgeEdge, -1, 420, 1612]]) {
    const gs2 = 5, nx = Math.round((x1 - x0) / gs2) + 1, nz = Math.round((-96 - (BOTTOM - 6)) / gs2) + 1, v = new Float64Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = side * toLine(edge, x0 + i * gs2, -96 - j * gs2);
    for (let n = 0; n < 14; n++) { const w = v.slice(); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = (di, dj) => w[clamp(j + dj, 0, nz - 1) * nx + clamp(i + di, 0, nx - 1)]; v[j * nx + i] = (a(0, 0) * 2 + a(1, 0) + a(-1, 0) + a(0, 1) + a(0, -1)) / 6; } }
    for (let k = 1, off = 11; k < 18; k++, off += 9 + k * 1.15) for (const l of lines(v, nx, nz, off)) if (l.length > 14) flow += path(l.map(([i, j]) => [x0 + i * gs2, SEA + 96 + j * gs2]), { tol: 0.3 });
  }
}
const crust = poly([...face.filter(p => p[0] > TRENCH), [W + 6, moho.at(-1)[1]], ...[...moho].reverse(), ...plate.filter(p => p[0] >= TRENCH && p[1] > mohoL[1]).reverse()].map(F));

// Sedimentary layers, block by block, so no line is ever drawn across a fault.
const gx0 = 640, gx1 = 1612, gs = 3, gz0 = -290, gz1 = 156;
const clipLine = (f, side) => { const dx = Math.cos(rad(f.dip)), dz = Math.sin(rad(f.dip)), A = [f.x + dx * 400, f.z + dz * 400], B = [f.x - dx * 700, f.z - dz * 700], n = side > 0 ? [-dz, dx] : [dz, -dx]; return [A, B, [B[0] + n[0] * 1500, B[1] + n[1] * 1500], [A[0] + n[0] * 1500, A[1] + n[1] * 1500]]; };
const blocks = [{ id: 0, clip: [clipLine(F1, -1)], x: [800, gx1] }, { id: 1, clip: [clipLine(F1, 1), clipLine(F2, -1)], x: [760, 1130] }, { id: 2, clip: [clipLine(F1, 1), clipLine(F2, 1)], x: [gx0, 1010] }];
let defs = `<clipPath id="g"><path d="${ground}"/></clipPath>`, sediments = '', basement = '';
const westEdge = z => 668 + 7 * Math.sin(z / 19) + 5 * Math.sin(z / 7.3 + 1);
for (const b of blocks) {
  const nx = Math.round((b.x[1] - b.x[0]) / gs) + 1, nz = Math.round((gz1 - gz0) / gs) + 1, v = new Float64Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = strat(b.x[0] + i * gs, gz1 - j * gs, b.id);
  const P = ([i, j]) => [b.x[0] + i * gs, SEA - gz1 + j * gs];
  const near = p => { const z = SEA - p[1], x = p[0]; return blockOf(x, z) === b.id && z < front(x) + 2 && x > westEdge(z) - 2; };
  let c = ''; const st = { sand: '', shale: '', lime: '', tick: '', contact: '' };
  const trimmed = level => lines(v, nx, nz, level).flatMap(l => { const out = []; let cur = []; const m = l.map(P); m.forEach((p, i) => { const ok = near(p) || near(m[i - 1] ?? p) || near(m[i + 1] ?? p); if (ok) cur.push(p); else { if (cur.length > 1) out.push(cur); cur = []; } }); if (cur.length > 1) out.push(cur); return out; });
  for (const l of LAYERS) {
    c += `<path fill="${C[l.id]}" d="${rings(v, nx, nz, l.top).map(r => poly(r.map(P))).join('')}"/>`;
    st.contact += trimmed(l.top).map(p => path(p)).join('');
    const t = l.base - l.top, gap = l.bed === 'lime' ? 6 : 5.2, n = Math.max(1, Math.round(t / gap)), h = t / n;
    if (l.id === 'quaternary') continue;
    if (l.bed === 'lime') {
      for (let k = 0; k < n; k++) {
        if (k) for (const p of trimmed(l.top + k * h)) st.lime += path(p);
        for (const p of trimmed(l.top + (k + 0.5) * h)) { let s = k % 2 ? 0 : 5.5; for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dy = p[i][1] - p[i - 1][1], L = Math.hypot(dx, dy); s += L; if (s >= 11) { s -= 11; const nxn = -dy / L, nyn = dx / L, q = p[i]; st.tick += `M${f1(q[0] - (nxn * h) / 2)} ${f1(q[1] - (nyn * h) / 2)}l${f1(nxn * h)} ${f1(nyn * h)}`; } } }
      }
    } else for (let k = 0; k < n; k++) for (const p of trimmed(l.top + (k + 0.5) * h)) { const d = path(p); st[l.bed] += d; }
  }
  const deep = v.map((s, n) => { const i = n % nx, j = (n / nx) | 0, x = b.x[0] + i * gs, z = gz1 - j * gs; return x > westEdge(z) && [[0, 0], [gs, 0], [-gs, 0], [0, gs], [0, -gs]].some(([dx, dz]) => blockOf(x + dx, z + dz) === b.id) ? s : -99; });
  basement += rings(deep, nx, nz, BASEMENT).map(r => poly(r.map(P))).join('');
  c += `<path fill="${CRUST}" d="${rings(v, nx, nz, BASEMENT).map(r => poly(r.map(P))).join('')}"/>`;
  st.contact += trimmed(BASEMENT).map(p => path(p)).join('');
  defs += b.clip.map((q, i) => `<clipPath id="b${b.id}${i}"${i ? ` clip-path="url(#b${b.id}0)"` : ''}><path d="${poly(q.map(F))}"/></clipPath>`).join('');
  sediments += `<g clip-path="url(#b${b.id}${b.clip.length - 1})">${c}<path class="s" d="${st.sand}"/><path class="h" d="${st.shale}"/><path class="l" d="${st.lime}${st.tick}"/><path fill="none" class="k" d="${st.contact}"/></g>`;
}
const sedClip = (() => { const pts = []; for (let z = 170; z > -300; z -= 4) pts.push([westEdge(z), z]); return poly([...pts, [W + 6, -300], [W + 6, 170]].map(F)); })();
defs += `<clipPath id="e" clip-path="url(#g)"><path d="${sedClip}"/></clipPath><clipPath id="n"><path d="${crust}"/></clipPath><clipPath id="m" clip-path="url(#n)"><path d="${basement}${poly([[380, 60], ...Array.from({ length: 90 }, (_, i) => [westEdge(60 - i * 4), 60 - i * 4]), [380, -300]].map(F))}"/></clipPath>`;

// Basement gneiss: wavy foliation lines across the whole crust, drawn under the sediments.
let gneiss = ''; for (let z = 10; z > -262; z -= 8.5) { const pts = []; for (let x = 380; x <= W + 8; x += 6) pts.push([x, z + 5 * Math.sin(x / 13 + z * 0.35) * (0.6 + 0.6 * noise(x / 60, z / 30)) + 9 * (noise(x / 90, z / 50) - 0.5) * 2]); gneiss += path(pts.map(F), { tol: 0.55 }); }

// Granite: an old batholith beside the volcano's plumbing, with cross symbols.
const blob = (cx, cz, rx, rz, seed, n = 90, k = 0.16) => Array.from({ length: n + 1 }, (_, i) => { const a = (i % n) / n * 2 * Math.PI, r = 1 + k * (noise(3 + 2.2 * Math.cos(a) + seed, 3 + 2.2 * Math.sin(a)) - 0.5) * 2; return [cx + rx * r * Math.cos(a), cz + rz * r * Math.sin(a)]; });
const granite = blob(662, -92, 45, 86, 4.2, 90, 0.2);
let crosses = ''; for (let r = 0; r < 17; r++) for (let q = 0; q < 10; q++) { const x = 604 + q * 14 + (r % 2) * 7, z = 12 - r * 12.5; if (noise(x * 3.1, z) > -1) crosses += `M${f1(x - 3)} ${f1(SEA - z)}h6m-3-3v6`; }
defs += `<clipPath id="p"><path d="${poly(granite.map(F))}"/></clipPath>`;

// The volcano in section: ash and lava layers parallel to its flanks, a conduit and a magma chamber.
const V = cones[0];
let cone = '';
{
  const base = x => lerp(21 - 9 * Math.cos(((x - V.x) / V.r) * 1.5), front(x), smooth(V.x + V.r - 40, V.x + V.r - 2, x)), xs = Array.from({ length: V.r + 1 }, (_, i) => V.x - V.r + i * 2);
  const left = xs.filter(x => x > WEST + 6), under = left.map(x => [x, Math.min(front(x), base(x))]).reverse();
  for (let k = 0; k < 7; k++) { const f = 1 - k * 0.145; cone += `<path fill="${k % 2 ? '#555' : '#c4c4c4'}" d="${poly([...left.map(x => [x, base(x) + Math.max(0, front(x) - base(x)) * f]), ...under].map(F))}"/>`; }
  cone += `<path fill="none" class="k" d="${path(under.map(F))}"/>`;
}
const chamber = blob(V.x, -78, 42, 22, 1.4, 90, 0.12), chamberIn = blob(V.x + 1, -80, 26, 11, 2.4, 60, 0.12);
const conduit = [[V.x - 3.5, -58], [V.x - 3, 0], [V.x - 3, 60], [V.x - 5, V.h + 19], [V.x + 5, V.h + 19], [V.x + 3, 60], [V.x + 3.6, 0], [V.x + 5, -58]];
const feeder = [[V.x - 8, -182], [V.x - 3, -140], [V.x - 5, -98], [V.x + 5, -98], [V.x + 5, -140], [V.x + 10, -182]];
let melt = ''; for (const [x, z, r] of [[556, -206, 6.5], [570, -222, 5], [551, -234, 5.5], [566, -247, 4], [557, -262, 4.6], [571, -272, 3.2], [563, -286, 3.2]]) melt += `<path fill="${MAGMA}" d="M${f1(x)} ${f1(SEA - z - r * 1.9)}c${f1(r * 0.9)} ${f1(r)} ${f1(r)} ${f1(r * 1.3)} ${f1(r)} ${f1(r * 1.9)}a${r} ${r} 0 0 1-${2 * r} 0c0-${f1(r * 0.6)} ${f1(r * 0.1)}-${f1(r * 0.9)} ${r}-${f1(r * 1.9)}z"/>`;
const ridgeMelt = (() => { const t = oceanFloor(RIDGE) - 13, q = (sx, w) => Array.from({ length: 13 }, (_, i) => [RIDGE + sx * (1.5 + w * (i / 12) ** 1.7), t - 78 * (i / 12)]); return poly([...q(-1, 40), ...Array.from({ length: 9 }, (_, i) => [RIDGE - 40 + i * 10, t - 78 - 9 * Math.sin((i / 8) * Math.PI)]), ...q(1, 40).reverse()].map(F)); })();
// Wedge of sediment scraped off at the trench, sliced by small thrusts.
const wedgeTop = face.filter(p => p[0] >= TRENCH - 2 && p[0] <= 462), wedgeBot = plate.filter(p => p[0] >= TRENCH - 2 && p[0] <= 446);
const wedge = poly([...wedgeTop, ...curve([[468, 15], [469, -14], [464, -56], [450, -104], wedgeBot.at(-1)]), ...[...wedgeBot].reverse()].map(F));
let slices = ''; for (let k = 0; k < 8; k++) { const x = 384 + k * 11.5, thrust = d => curve([[x + d - 14, -190], [x + d - 2, -130], [x + d + 16, -72], [x + d + 44, 8]]); slices += `<path fill="${[C.neogene, C.paleogene][k % 2]}" class="k" d="${poly([...thrust(0), ...thrust(11.5).reverse()].map(F))}"/>`; }
defs += `<clipPath id="w"><path d="${wedge}"/></clipPath>`;

// Delta in section: river sand laid down in sloping foreset beds.
const ec0 = eastC(0); let fore = '';
const deltaBase = x => front(1116) - 54 * smooth(1116, 1450, x);
const delta = poly([...face.filter(p => p[0] >= 1112 && p[0] <= 1500), ...Array.from({ length: 98 }, (_, i) => [1500 - i * 4, Math.min(front(1500 - i * 4), deltaBase(1500 - i * 4))])].map(F));
for (let x = 1232; x < ec0 + 60; x += 13) fore += `M${f1(x)} ${f1(SEA + 1)}c10 3 20 ${f1(14)} 48 ${f1(34)}`;
defs += `<clipPath id="d"><path d="${delta}"/></clipPath>`;

// Water on the front face.
const westSea = poly([...face.filter(p => p[0] <= WEST + 12 && p[1] <= 0), [WEST, 0], [-6, 0]].map(F));
const eastSea = poly([[ec0, 0], ...face.filter(p => p[0] >= ec0), [W + 6, 0]].map(F));
let swell = ''; for (let k = 0, z = -6; k < 8; k++, z -= 5 + k * 1.6) swell += `M-6 ${f1(SEA - z)}H${W + 6}`;
defs += `<clipPath id="o"><path d="${westSea}${eastSea}"/></clipPath>`;

// Faults, the focus and its wavefronts.
const onFault = (f, d) => [f.x - d * Math.cos(rad(f.dip)), f.z - d * Math.sin(rad(f.dip))];
const surfaceD = f => { let d = -200; while (d < 400 && onFault(f, d)[1] > front(onFault(f, d)[0])) d += 1; return d; };
const d1 = surfaceD(F1), d2 = surfaceD(F2);
const join = (() => { for (let d = d2; d < 500; d += 1) { const p = onFault(F2, d); if (above(F1, ...p) <= 0) return p; } })();
const faults = `<path d="M${F(onFault(F1, d1)).map(f1).join(' ')}L${F(onFault(F1, 318)).map(f1).join(' ')}"/><path d="M${F(onFault(F2, d2)).map(f1).join(' ')}L${F(join).map(f1).join(' ')}"/>`;
const focus = onFault(F1, 196);
let waves = ''; for (const [k, r] of [15, 31, 49, 69, 91, 115].entries()) waves += `<circle cx="${f1(focus[0])}" cy="${f1(SEA - focus[1])}" r="${r}" stroke-opacity="${f1(1 - k * 0.13)}"/>`;

// Dike: a sheet of basalt that cuts the lower layers and stops at the next erosion surface.
const dikeX = 1500, dikeTop = (() => { let z = 0; while (strat(dikeX, z) < 46) z -= 1; return z; })();
const dike = poly([...curve([[dikeX - 16, -262], [dikeX - 9, -190], [dikeX - 7, -120], [dikeX - 4, dikeTop]]), ...curve([[dikeX - 6, -262], [dikeX + 1, -190], [dikeX + 2, -120], [dikeX + 4, dikeTop + 1]]).reverse()].map(F));

// Cloud and rain over the upwind slope of the range.
const cloud = (x, y, s = 1) => { const c = [[-46, 0, 13], [-29, -10, 17], [-6, -18, 22], [20, -11, 17], [40, -1, 13]]; let d = `M${f1(x - 46 * s)} ${f1(y + 13 * s)}`; let a = [x - 46 * s, y + 13 * s]; const pts = [[-57, -7], [-43, -21], [-24, -33], [13, -31], [34, -18], [52, -7], [40, 13]]; const rr = [13, 15, 20, 22, 17, 14, 14]; pts.forEach(([px, py], i) => { a = [x + px * s, y + py * s]; d += `A${f1(rr[i] * s)} ${f1(rr[i] * s)} 0 0 1 ${f1(a[0])} ${f1(a[1])}`; }); return d + 'z'; };
const CLOUD = { x: 748, y: 174 }; let rain = '';
for (let r = 0; r < 5; r++) for (let q = 0; q < 8; q++) { const x = CLOUD.x - 40 + q * 11.4 + (r % 2) * 5.6 - r * 3, y = CLOUD.y + 22 + r * 13; rain += `M${f1(x)} ${f1(y)}l-2.2 8`; }

const epi = [focus[0], front(focus[0])];
const star = ([x, z], R) => `M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? R * 0.42 : R; return `${f1(x + r * Math.cos(a))} ${f1(SEA - z + r * Math.sin(a))}`; }).join('L')}z`;
const stations = [[1000, 34], [1186, 112], [1262, 26]].map(([x, y]) => { const [px, py] = proj(x, y, land(x, y)); return `M${f1(px)} ${f1(py - 15)}l7.5 13h-15z`; }).join('');
// Where each lab happens in the drawing. The home page hangs the lab's label above this point.
const skyAt = x => skyline.find(p => p[0] >= x)[1];
const bendPoint = river.find(p => p[0] > 1306), riverPoint = proj(...bendPoint, land(...bendPoint));
const PLACES = {
  'plate-tectonics': F([TRENCH - 4, plateTop(TRENCH - 4)]),
  'plate-map': F([RIDGE, oceanFloor(RIDGE)]),
  'rock-cycle': F([V.x, front(V.x)]),
  'water-cycle': [CLOUD.x - 26, CLOUD.y - 10],
  'contour-map': [1056, skyAt(1056)],
  'earthquake-epicenter': [epi[0], SEA - epi[1] - 17],
  'river-erosion': riverPoint,
  'rock-layers': F([1420, -112]),
};

const css = `.c{fill:none;stroke:${INK};stroke-width:.55;stroke-opacity:.62}.k{stroke:${INK};stroke-width:.9;stroke-linejoin:round}.r1,.r2{fill:none;stroke:${SEA_FACE};stroke-linecap:round;stroke-linejoin:round;stroke-width:3}.r2{stroke-width:1.8}`
  + `.s{fill:none;stroke:${INK};stroke-width:1.5;stroke-linecap:round;stroke-dasharray:0 5.4;stroke-opacity:.72}.h{fill:none;stroke:${INK};stroke-width:.9;stroke-dasharray:8 4.5;stroke-opacity:.72}.l{fill:none;stroke:${INK};stroke-width:.75;stroke-opacity:.66}`;
svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><style>${css}</style><defs>${defs}</defs>`
  + seaTop + `<g fill="none" stroke="#fff" stroke-width="1">${waterLines}</g>`
  + `<path fill="none" class="k" d="M0 ${SEA - KY * DEPTH}H${W}"/>`
  + `<g>${top.join('')}</g><path fill="none" class="k" d="${path(skyline)}"/>`
  + `<path fill="none" stroke="${SEA_FACE}" stroke-width="1.7" stroke-linecap="round" d="${rain}"/><path fill="#fff" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" d="${cloud(CLOUD.x, CLOUD.y)}"/>`
  // Front face
  + `<path fill="${MANTLE}" d="${ground}"/>`
  + `<g clip-path="url(#g)"><path fill="none" stroke="${FLOW}" stroke-width="1.1" d="${flow}"/></g>`
  + `<path fill="${LITHO}" d="${between(plate, plateBase)}"/><path fill="${LITHO}" d="${poly([...moho.filter(p => p[0] > 604), ...[...lithoBase].reverse()].map(F))}"/><path fill="none" class="k" d="${path(lithoBase.map(F))}"/>`
  + `<path fill="${MAGMA}" d="${ridgeMelt}"/>`
  + `<path fill="${CRUST}" d="${crust}"/><g clip-path="url(#n)"><g clip-path="url(#e)">${sediments}</g></g>`
  + `<g clip-path="url(#m)"><path fill="none" stroke="#fff" stroke-opacity=".36" stroke-width=".8" d="${gneiss}"/></g>`
  + `<g clip-path="url(#g)"><path fill="${C.quaternary}" d="${delta}"/><g clip-path="url(#d)"><path class="l" style="stroke-width:1" d="${fore}"/></g><path fill="none" class="k" d="${delta}"/>`
  + `<g clip-path="url(#n)"><path fill="${CRUST}" stroke="#fff" stroke-width="1" d="${dike}"/></g>`
  + `<path fill="${C.permian}" d="${poly(granite.map(F))}"/><g clip-path="url(#p)"><path fill="none" stroke="${INK}" stroke-width="1" d="${crosses}"/></g><path fill="none" class="k" d="${poly(granite.map(F))}"/>`
  + `<path fill="${C.neogene}" d="${wedge}"/><g clip-path="url(#w)">${slices}</g><path fill="none" class="k" d="${wedge}"/>`
  + `<g>${cone}</g></g>`
  + oceanCrust + `<path class="l" d="${pillow}${dikes}"/><path fill="none" class="k" d="${between(plate, crustBase)}"/><path fill="none" class="k" d="${path(plateBase.map(F))}"/><path fill="none" class="k" d="${path(moho.map(F))}"/>`
  + melt + `<path fill="${MAGMA}" d="${poly(feeder.map(F))}${poly(conduit.map(F))}"/><path fill="${MAGMA}" stroke="${INK}" stroke-width=".9" d="${poly(chamber.map(F))}"/><path fill="${GLOW}" d="${poly(chamberIn.map(F))}"/>`
  + `<path fill="${SEA_FACE}" d="${westSea}${eastSea}"/><g clip-path="url(#o)"><path fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".9" d="${swell}"/></g><path fill="none" class="k" d="${westSea}${eastSea}"/>`
  + `<g clip-path="url(#g)"><g fill="none" stroke="#fff" stroke-width="3.4">${faults}</g><g fill="none" stroke="${INK}" stroke-width="1.8">${faults}</g><g fill="none" stroke="#fff" stroke-width="1.7">${waves}</g></g>`
  + `<circle cx="${f1(focus[0])}" cy="${f1(SEA - focus[1])}" r="5.5" fill="${C.permian}" stroke="#fff" stroke-width="2"/>`
  + `<path fill="${INK}" stroke="#fff" stroke-width="1.4" d="${stations}"/>`
  + `<path fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round" d="${path(face.map(p => F([p[0], Math.max(0, p[1])])))}"/>`
  + `<path fill="${C.permian}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" d="${star(epi, 11)}"/>`
  + `</svg>`;
fs.writeFileSync(new URL('../public/cutaway.svg', import.meta.url), svg);
const places = Object.fromEntries(Object.entries(PLACES).map(([k, p]) => [k, p.map(Math.round)]));
fs.writeFileSync(new URL('../src/lib/cutaway.json', import.meta.url), JSON.stringify({ width: W, height: H, places }, null, 2) + '\n');
console.log(`public/cutaway.svg: ${(svg.length / 1024).toFixed(0)} KB`, places);
