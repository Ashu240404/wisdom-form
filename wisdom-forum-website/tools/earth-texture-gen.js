// Generates equirectangular Earth textures from Natural Earth land data (world-atlas).
const fs = require('fs'), topo = require('topojson-client'), jpeg = require('jpeg-js'), { PNG } = require('pngjs');
const W = 2048, H = 1024;
const t = JSON.parse(fs.readFileSync(require.resolve('world-atlas/land-50m.json')));
const land = topo.feature(t, t.objects.land);
const mask = new Uint8Array(W * H);
const polys = land.features.flatMap(f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates);
for (const poly of polys) {
  const rows = new Map();
  for (const ring0 of poly) {
    // unwrap longitudes
    const u = []; let o = 0; for (let i = 0; i < ring0.length; i++) { if (i) { const d = ring0[i][0] - ring0[i - 1][0]; if (d > 180) o -= 360; else if (d < -180) o += 360; } u.push([ring0[i][0] + o, ring0[i][1]]); }
    for (let i = 0; i < u.length - 1; i++) {
      const [x1, y1] = u[i], [x2, y2] = u[i + 1];
      const py1 = (90 - y1) / 180 * H, py2 = (90 - y2) / 180 * H;
      if (py1 === py2) continue;
      const lo = Math.ceil(Math.min(py1, py2) - .5), hi = Math.floor(Math.max(py1, py2) - .5);
      for (let r = Math.max(0, lo); r <= Math.min(H - 1, hi); r++) {
        const yc = r + .5; if ((yc - py1) * (yc - py2) > 0) continue;
        const lon = x1 + (x2 - x1) * (yc - py1) / (py2 - py1);
        if (!rows.has(r)) rows.set(r, []); rows.get(r).push((lon + 180) / 360 * W);
      }
    }
  }
  for (const [r, xs] of rows) { xs.sort((a, b) => a - b); if (xs.length % 2) continue;
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) mask[r * W + (((x % W) + W) % W)] = 1; }
}
// Antarctica fix: fill everything south of the coast
for (let x = 0; x < W; x++) for (let r = Math.floor(H * (168 / 180)); r < H; r++) mask[r * W + x] = 1;
{ const top = Math.floor(H * 32 / 180), cp = mask.slice(); for (let r = 2; r < top; r++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -3; k <= 3; k++) s += cp[Math.max(0, r + k) * W + x]; mask[r * W + x] = s >= 4 ? 1 : 0; } }

// value noise
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, s, o = 5) { let v = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { v += a * vnoise(x * f, y * f, s + i); f *= 2.03; a *= .5; } return v; }
// periodic in x: sample on cylinder
function n3(px, py, s, o, sc) { const a = px / W * Math.PI * 2; const cx = Math.cos(a) * sc, cy = Math.sin(a) * sc; return (fbm(cx + 50, py / H * sc * 3.1 + cy, s, o) + fbm(cy + 90, py / H * sc * 3.1 - cx, s + 7, o)) / 2; }

// distance-to-coast (for shelf), simple box blur of mask
function blur(src, rad) { const tmp = new Float32Array(W * H), out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) { let acc = 0; for (let x = -rad; x <= rad; x++) acc += src[y * W + ((x + W) % W)]; for (let x = 0; x < W; x++) { tmp[y * W + x] = acc / (2 * rad + 1); acc += src[y * W + ((x + rad + 1) % W)] - src[y * W + ((x - rad + W) % W)]; } }
  for (let x = 0; x < W; x++) { let acc = 0; for (let y = -rad; y <= rad; y++) acc += tmp[Math.min(H - 1, Math.max(0, y)) * W + x]; for (let y = 0; y < H; y++) { out[y * W + x] = acc / (2 * rad + 1); acc += tmp[Math.min(H - 1, y + rad + 1) * W + x] - tmp[Math.max(0, y - rad) * W + x]; } }
  return out; }
const mf = Float32Array.from(mask); const shelf = blur(mf, 10), inland = blur(mf, 18);
const day = Buffer.alloc(W * H * 4), night = Buffer.alloc(W * H * 4), clouds = new PNG({ width: 1024, height: 512 });
const lerp = (a, b, t) => a + (b - a) * t, mix = (c1, c2, t) => c1.map((v, i) => lerp(v, c2[i], Math.max(0, Math.min(1, t))));
for (let y = 0; y < H; y++) {
  const lat = 90 - (y + .5) / H * 180, al = Math.abs(lat);
  for (let x = 0; x < W; x++) {
    const i = y * W + x, o = i * 4; let c;
    const n = n3(x, y, 1, 5, 4), n2 = n3(x, y, 9, 4, 10);
    if (mask[i]) {
      const lon = (x + .5) / W * 360 - 180;
      // aridity: subtropical belts + continental interiors
      let arid = Math.exp(-((al - 24) ** 2) / 120) * (.1 + .35 * inland[i]) + (n - .5) * .5;
      const g = (la, lo, sla, slo) => Math.exp(-((lat - la) ** 2) / (2 * sla * sla) - ((lon - lo) ** 2) / (2 * slo * slo));
      arid += .75 * g(23, 15, 7, 26) + .6 * g(23, 47, 7, 10) + .55 * g(-25, 132, 7, 13) + .4 * g(42, 85, 6, 22) + .35 * g(30, 66, 5, 8) + .35 * g(-24, 18, 6, 6) + .3 * g(33, -110, 6, 8) + .3 * g(-25, -68, 9, 4);
      arid -= .5 * Math.exp(-(lat * lat) / 80) + .3 * g(-5, -60, 10, 15) + .25 * g(20, 100, 12, 15);
      const forest = [34, 58, 34], grass = [74, 86, 46], desert = [168, 140, 98], rock = [104, 92, 78], tundra = [118, 112, 98];
      c = mix(forest, grass, n2 * 1.2); c = mix(c, desert, arid - .15); c = mix(c, rock, (n2 - .62) * 3);
      c = mix(c, tundra, (al - 52) / 14);
      const ice = al > 71 || (lat > 60 && lon > -60 && lon < -15); c = mix(c, [228, 234, 240], ice ? 1 : (al - 62) / 6);
      // night lights
      let L = 0; const hab = (!ice && al < 62 && arid < .85) ? 1 : 0;
      if (hab) { const r = hash(x, y, 77); const d = n3(x, y, 21, 3, 14); if (r > .985 - d * .05 - .02 * (lat > 20 && lat < 55)) L = .6 + .4 * hash(x, y, 5); else if (d > .62 && r > .9) L = .25; }
      night[o] = 255 * L; night[o + 1] = 200 * L; night[o + 2] = 120 * L; night[o + 3] = 255;
    } else {
      const deep = [8, 24, 52], mid = [16, 48, 92], sh = [30, 86, 124];
      c = mix(deep, mid, n * .8); c = mix(c, sh, (shelf[i] - .05) * 2.2);
      c = mix(c, [214, 224, 234], (al - 73) / 5);
      night[o] = night[o + 1] = night[o + 2] = 0; night[o + 3] = 255;
    }
    const sh2 = .92 + (n2 - .5) * .16; day[o] = c[0] * sh2; day[o + 1] = c[1] * sh2; day[o + 2] = c[2] * sh2; day[o + 3] = 255;
  }
}
for (let y = 0; y < 512; y++) for (let x = 0; x < 1024; x++) {
  const v = n3(x * 2, y * 2, 40, 6, 6) * .7 + n3(x * 2, y * 2, 55, 4, 18) * .3; const lat = Math.abs(90 - y / 512 * 180);
  const band = .55 + .25 * Math.exp(-((lat - 55) ** 2) / 200) + .15 * Math.exp(-(lat ** 2) / 60);
  const a = Math.max(0, Math.min(1, (v - (1 - band * .62)) * 3.2)); const o = (y * 1024 + x) * 4;
  clouds.data[o] = clouds.data[o + 1] = clouds.data[o + 2] = 255; clouds.data[o + 3] = a * 235;
}
fs.writeFileSync('earth.jpg', jpeg.encode({ data: day, width: W, height: H }, 86).data);
fs.writeFileSync('lights.jpg', jpeg.encode({ data: night, width: W, height: H }, 80).data);
fs.writeFileSync('clouds.png', PNG.sync.write(clouds));
console.log('done', fs.statSync('earth.jpg').size, fs.statSync('lights.jpg').size, fs.statSync('clouds.png').size);
