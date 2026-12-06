// Shapes and fabric patterns for the Habesha kemis, the shawl (netela) and the sleeves
// in the 3D fitting room.
//
// Everything is made in code (no files to download):
//  - the dress follows the measured body of /models/human.glb (the mannequin is 1.85 tall,
//    feet on y = 0, facing +z)
//  - the cotton fabric and the woven "tilet" borders are drawn on a canvas and used as a texture
import * as THREE from "three";

/* ───────────────────────── body-fitted shapes ───────────────────────── */

export const DRESS_TOP = 1.585;
export const DRESS_BOTTOM = 0.07;

// Dress outline from neck to hem: [y, half-width, front z, back z]
// The numbers come from measuring the mannequin, plus about 1.5 cm of room for the cloth.
export const DRESS_ROWS = [
  [1.585, 0.072, 0.092, -0.088], // neckline
  [1.565, 0.115, 0.075, -0.112],
  [1.54, 0.17, 0.055, -0.125], // shoulder slope
  [1.5, 0.212, 0.08, -0.135],
  [1.45, 0.214, 0.115, -0.135],
  [1.38, 0.2, 0.152, -0.12], // bust
  [1.3, 0.165, 0.148, -0.1],
  [1.22, 0.135, 0.145, -0.085], // waist
  [1.12, 0.165, 0.14, -0.115],
  [1.02, 0.198, 0.126, -0.155], // hips
  [0.9, 0.208, 0.142, -0.162], // skirt starts to flare
  [0.7, 0.265, 0.19, -0.195],
  [0.45, 0.335, 0.245, -0.245],
  [0.2, 0.39, 0.3, -0.3],
  [0.07, 0.42, 0.33, -0.33], // hem, just above the floor
];

// Shawl (netela / gabi) hangs over the shoulders and is open at the front
export const SHAWL_TOP = 1.575;
export const SHAWL_BOTTOM = 0.8;
export const SHAWL_ROWS = [
  [1.575, 0.09, 0.1, -0.1],
  [1.55, 0.19, 0.085, -0.14],
  [1.5, 0.27, 0.12, -0.17],
  [1.4, 0.29, 0.17, -0.17],
  [1.2, 0.3, 0.2, -0.19],
  [1.0, 0.31, 0.21, -0.2],
  [0.8, 0.32, 0.22, -0.21],
];
export const SHAWL_GAP = 0.55; // radians left open on each side of the front

// Sleeve: [y, centre x (left arm), centre z, half-width x, half-depth z].
// Measured from the arm of the model (the upper arm hangs a little behind the body's centre line).
export const SLEEVE_TOP = 1.545;
export const SLEEVE_BOTTOM = 0.86;
export const SLEEVE_ROWS = [
  [1.545, 0.135, -0.035, 0.03, 0.03], // rounded shoulder cap, tucked under the dress
  [1.52, 0.155, -0.045, 0.05, 0.055],
  [1.5, 0.165, -0.048, 0.058, 0.062],
  [1.4, 0.178, -0.042, 0.052, 0.068],
  [1.3, 0.19, -0.055, 0.05, 0.056],
  [1.2, 0.2, -0.052, 0.056, 0.056],
  [1.1, 0.21, -0.03, 0.05, 0.052],
  [1.0, 0.224, -0.006, 0.04, 0.05],
  [0.86, 0.222, 0.016, 0.04, 0.053],
];

// Monotone cubic interpolation (no wobble between measured points)
function curve(xs, ys) {
  const n = xs.length;
  const d = [];
  const m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let k = 0;
    while (x > xs[k + 1]) k++;
    const h = xs[k + 1] - xs[k];
    const t = (x - xs[k]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * ys[k] +
      (t3 - 2 * t2 + t) * h * m[k] +
      (-2 * t3 + 3 * t2) * ys[k + 1] +
      (t3 - t2) * h * m[k + 1]
    );
  };
}

// Turns a coarse table into smooth functions of height y.
// Rows go from top to bottom; the curve needs bottom to top, so they are reversed.
function sampler(rows, cols) {
  const asc = [...rows].reverse();
  const ys = asc.map((r) => r[0]);
  return cols.map((c) => curve(ys, asc.map((r) => r[c])));
}

// The mannequin's body is boxier than an oval at the bust and hips, so the dress uses a
// slightly squared oval there (exponent < 1) and turns into a round skirt towards the hem.
export function dressExponent(y) {
  const hips = 0.8 + 0.2 * Math.min(1, Math.max(0, (1.0 - y) / 0.45));
  const neck = Math.min(1, Math.max(0, (y - 1.5) / 0.06)); // round at the neckline
  return hips + (1 - hips) * neck;
}

// Rows of rings for the dress / shawl: { y, cx, cz, rx, rz, e }
function shellRows(rows, top, bottom, count, grow = 0, expFn = null) {
  const [hw, zf, zb] = sampler(rows, [1, 2, 3]);
  const out = [];
  for (let i = 0; i < count; i++) {
    const y = top + ((bottom - top) * i) / (count - 1);
    const f = zf(y) + grow;
    const b = zb(y) - grow;
    out.push({ y, cx: 0, cz: (f + b) / 2, rx: hw(y) + grow, rz: (f - b) / 2, e: expFn ? expFn(y) : 1 });
  }
  return out;
}

// Sweeps rings into a surface. u goes around the body (0 = front centre), v goes top to
// bottom, so the canvas textures below line up with it. `folds` adds soft pleats that
// grow towards the hem.
function sweep(rows, { segments = 96, phiStart = 0, phiLength = Math.PI * 2, folds = 0, foldCount = 22 } = {}) {
  const yTop = rows[0].y;
  const yBottom = rows[rows.length - 1].y;
  const pos = [];
  const uv = [];
  const idx = [];
  rows.forEach((r) => {
    const t = (yTop - r.y) / (yTop - yBottom); // 0 top .. 1 bottom
    const amp = folds * Math.max(0, (t - 0.45) / 0.55);
    for (let j = 0; j <= segments; j++) {
      const phi = phiStart + (phiLength * j) / segments;
      const k = 1 + amp * Math.sin(phi * foldCount);
      const e = r.e || 1;
      const sn = Math.sin(phi);
      const cs = Math.cos(phi);
      pos.push(
        r.cx + r.rx * k * Math.sign(sn) * Math.abs(sn) ** e,
        r.y,
        r.cz + r.rz * k * Math.sign(cs) * Math.abs(cs) ** e
      );
      uv.push(phi / (Math.PI * 2), t);
    }
  });
  const row = segments + 1;
  for (let i = 0; i < rows.length - 1; i++) {
    for (let j = 0; j < segments; j++) {
      const a = i * row + j;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildDressGeometry() {
  return sweep(shellRows(DRESS_ROWS, DRESS_TOP, DRESS_BOTTOM, 72, 0, dressExponent), { segments: 112, folds: 0.016 });
}

export function buildShawlGeometry() {
  return sweep(shellRows(SHAWL_ROWS, SHAWL_TOP, SHAWL_BOTTOM, 24), {
    segments: 96,
    phiStart: SHAWL_GAP,
    phiLength: Math.PI * 2 - SHAWL_GAP * 2,
    folds: 0.012,
    foldCount: 14,
  });
}

// side = 1 for the model's left arm (+x), -1 for the right arm
export function buildSleeveGeometry(side = 1) {
  const [cx, cz, rx, rz] = sampler(SLEEVE_ROWS, [1, 2, 3, 4]);
  const rows = [];
  const count = 34;
  for (let i = 0; i < count; i++) {
    const y = SLEEVE_TOP + ((SLEEVE_BOTTOM - SLEEVE_TOP) * i) / (count - 1);
    rows.push({ y, cx: side * cx(y), cz: cz(y), rx: rx(y), rz: rz(y) });
  }
  return sweep(rows, { segments: 40 });
}

// z of the dress surface at height y, sideways position x; side = 1 front, -1 back
export function dressZ(y, x, side = 1) {
  const d = dressSurface(y);
  const n = 2 / dressExponent(y);
  const t = Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / d.rx), n));
  return d.cz + side * d.rz * Math.pow(t, 1 / n);
}

// Shape of the dress at height y (used to rest the necklace on the cloth)
export function dressSurface(y) {
  const [hw, zf, zb] = sampler(DRESS_ROWS, [1, 2, 3]);
  const f = zf(y);
  const b = zb(y);
  return { rx: hw(y), cz: (f + b) / 2, rz: (f - b) / 2 };
}

/* ───────────────────────── colours ───────────────────────── */

const luma = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};

// Cloth colour comes from the product photo when it can be read (else clean cotton white).
// Light cloth gets the classic green / gold / red tilet. Dark or strong cloth gets gold,
// cream and red so the border still shows.
export function kemisPalette(photoColor) {
  const base = photoColor || "#f6f1e7";
  if (luma(base) > 0.68) {
    return { base, a1: "#1f7a4d", a2: "#e3a72f", a3: "#c8332b", ink: "#2b2b2b" };
  }
  return { base, a1: "#e8b84a", a2: "#f6f1e7", a3: "#b3261e", ink: "#2b2b2b" };
}

/* ───────────────────────── fabric textures ───────────────────────── */

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}

function finish(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false; // row 0 of the canvas = top of the garment (v = 0)
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// Very light woven-cotton look
function weave(g, w, h) {
  g.fillStyle = "rgba(0,0,0,0.035)";
  for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  g.fillStyle = "rgba(255,255,255,0.05)";
  for (let x = 0; x < w; x += 3) g.fillRect(x, 0, 1, h);
}

function diamond(g, cx, cy, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(cx, cy - r);
  g.lineTo(cx + r, cy);
  g.lineTo(cx, cy + r);
  g.lineTo(cx - r, cy);
  g.closePath();
  g.fill();
}

function cross(g, cx, cy, arm, thick, color) {
  g.fillStyle = color;
  g.fillRect(cx - arm, cy - thick / 2, arm * 2, thick);
  g.fillRect(cx - thick / 2, cy - arm, thick, arm * 2);
}

const yToRow = (y, top, bottom, h) => ((top - y) / (top - bottom)) * h;

// Woven border (tilet) across the full width, from y0 down to y1
function hemBorder(g, w, y0, y1, pal) {
  const hh = y1 - y0;
  g.fillStyle = pal.a2;
  g.fillRect(0, y0, w, 6);
  g.fillStyle = pal.a1;
  g.fillRect(0, y0 + 6, w, 26);
  g.fillStyle = pal.a2;
  g.fillRect(0, y0 + 32, w, 4);
  // diamond chain
  const cy = y0 + 36 + (hh - 36 - 52) / 2 + 8;
  const size = Math.min(30, (hh - 100) / 2);
  for (let x = 0; x < w; x += size * 2 + 4) {
    diamond(g, x + size, cy, size, pal.a1);
    diamond(g, x + size, cy, size * 0.62, pal.a2);
    diamond(g, x + size, cy, size * 0.28, pal.a3);
    g.fillStyle = pal.a2;
    g.beginPath();
    g.arc(x, cy, 4, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = pal.a3;
  g.fillRect(0, y1 - 58, w, 5);
  g.fillStyle = pal.a1;
  g.fillRect(0, y1 - 50, w, 42);
  g.fillStyle = pal.a2;
  for (let x = 0; x < w; x += 24) {
    g.beginPath();
    g.moveTo(x, y1 - 50);
    g.lineTo(x + 12, y1 - 36);
    g.lineTo(x + 24, y1 - 50);
    g.closePath();
    g.fill();
  }
  g.fillStyle = pal.a2;
  g.fillRect(0, y1 - 8, w, 8);
}

// Woven chest panel, centred at x = cx
function chestPanel(g, cx, pw, y1, pal) {
  const x0 = cx - pw / 2;
  g.fillStyle = pal.base;
  g.fillRect(x0, 0, pw, y1);
  // edge stripes
  [[x0, 1], [x0 + pw, -1]].forEach(([x, s]) => {
    g.fillStyle = pal.a1;
    g.fillRect(s > 0 ? x : x - 16, 0, 16, y1);
    g.fillStyle = pal.a2;
    g.fillRect(s > 0 ? x + 16 : x - 22, 0, 6, y1);
    g.fillStyle = pal.a3;
    g.fillRect(s > 0 ? x + 24 : x - 28, 0, 3, y1);
  });
  // crosses and diamonds down the middle
  let n = 0;
  for (let y = 34; y < y1 - 60; y += 46) {
    cross(g, cx, y, 17, 8, n % 2 ? pal.a1 : pal.a2);
    diamond(g, cx - 62, y + 23, 6, pal.a3);
    diamond(g, cx + 62, y + 23, 6, pal.a3);
    diamond(g, cx, y + 23, 5, pal.a1);
    n += 1;
  }
  // thin cross-bands
  for (let y = 120; y < y1 - 60; y += 140) {
    g.fillStyle = pal.a1;
    g.fillRect(x0 + 30, y, pw - 60, 5);
    g.fillStyle = pal.a2;
    g.fillRect(x0 + 30, y + 8, pw - 60, 3);
  }
  // bottom border + fringe of triangles
  g.fillStyle = pal.a1;
  g.fillRect(x0, y1 - 54, pw, 14);
  g.fillStyle = pal.a2;
  g.fillRect(x0, y1 - 40, pw, 4);
  for (let x = x0, k = 0; x < x0 + pw; x += 32, k++) {
    g.fillStyle = k % 2 ? pal.a3 : pal.a1;
    g.beginPath();
    g.moveTo(x, y1 - 36);
    g.lineTo(x + 32, y1 - 36);
    g.lineTo(x + 16, y1);
    g.closePath();
    g.fill();
  }
}

export function makeKemisTexture(pal) {
  const W = 1536;
  const H = 1152;
  const [c, g] = makeCanvas(W, H);
  g.fillStyle = pal.base;
  g.fillRect(0, 0, W, H);
  weave(g, W, H);

  // hem border, from about 30 cm above the floor
  hemBorder(g, W, Math.round(yToRow(0.3, DRESS_TOP, DRESS_BOTTOM, H)), H, pal);

  // neckline trim
  g.fillStyle = pal.a1;
  g.fillRect(0, 0, W, 20);
  g.fillStyle = pal.a2;
  g.fillRect(0, 20, W, 6);

  // chest panel at the front (u = 0 and u = 1 are the same seam, so draw both halves)
  const pw = 250;
  const y1 = Math.round(yToRow(1.08, DRESS_TOP, DRESS_BOTTOM, H));
  chestPanel(g, 0, pw, y1, pal);
  chestPanel(g, W, pw, y1, pal);
  return finish(c);
}

export function makeSleeveTexture(pal) {
  const W = 256;
  const H = 640;
  const [c, g] = makeCanvas(W, H);
  g.fillStyle = pal.base;
  g.fillRect(0, 0, W, H);
  weave(g, W, H);
  // cuff bands at the wrist
  g.fillStyle = pal.a1;
  g.fillRect(0, H - 92, W, 40);
  g.fillStyle = pal.a2;
  g.fillRect(0, H - 52, W, 8);
  g.fillStyle = pal.a3;
  g.fillRect(0, H - 44, W, 8);
  g.fillStyle = pal.a1;
  g.fillRect(0, H - 36, W, 36);
  for (let x = 0; x < W; x += 26) diamond(g, x + 13, H - 18, 9, pal.a2);
  return finish(c);
}

export function makeShawlTexture(pal) {
  const W = 1024;
  const H = 512;
  const [c, g] = makeCanvas(W, H);
  g.fillStyle = pal.base;
  g.fillRect(0, 0, W, H);
  weave(g, W, H);
  // border along the bottom edge
  g.fillStyle = pal.a2;
  g.fillRect(0, H - 86, W, 6);
  g.fillStyle = pal.a1;
  g.fillRect(0, H - 80, W, 34);
  g.fillStyle = pal.a3;
  g.fillRect(0, H - 44, W, 6);
  g.fillStyle = pal.a2;
  g.fillRect(0, H - 36, W, 6);
  g.fillStyle = pal.a1;
  g.fillRect(0, H - 28, W, 28);
  for (let x = 0; x < W; x += 28) diamond(g, x + 14, H - 63, 10, pal.a2);
  // stripes down the two front edges
  const e = Math.round((SHAWL_GAP / (Math.PI * 2)) * W);
  [[e, 1], [W - e, -1]].forEach(([x, s]) => {
    g.fillStyle = pal.a1;
    g.fillRect(s > 0 ? x : x - 22, 0, 22, H);
    g.fillStyle = pal.a2;
    g.fillRect(s > 0 ? x + 22 : x - 28, 0, 6, H);
    g.fillStyle = pal.a3;
    g.fillRect(s > 0 ? x + 30 : x - 34, 0, 4, H);
  });
  return finish(c);
}