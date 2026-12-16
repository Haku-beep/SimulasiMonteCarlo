/* Mesin Monte Carlo 2D: perjalanan foton di kulit 3 lapis (tanpa dependensi).
   Konsep kuliah: random sampling (langkah, jenis interaksi, sudut) + random walk.
   Penyederhanaan: 2D, foton analog (diserap -> berhenti), tanpa pantulan Fresnel,
   cos(theta) dari Henyey-Greenstein dipakai sebagai sudut belok 2D bertanda +/- acak. */
(function (root) {
  const CM = 0.1; // cm^-1 -> mm^-1
  const FATE = { ABSORBED: 0, UP: 1, TRANS: 2, SIDE: 3, MAXEV: 4 };

  // Nilai REPRESENTATIF (orde besaran). Verifikasi ke Jacques 2013 & Setchfield 2023 sebelum dipakai di laporan.
  const BLOOD = { rendah: 1.2, normal: 2.5, tinggi: 4.5 }; // mu_a dermis (cm^-1)
  const FIXED = { ledWidth: 0.4, pdWidth: 0.4, halfWidth: 20, maxEvents: 40000 };

  function makeLayers(blood) {
    return [
      { name: 'Epidermis', thick: 0.10, mua: 10.0, mus: 400, g: 0.80 },
      { name: 'Dermis',    thick: 1.20, mua: BLOOD[blood], mus: 250, g: 0.80 },
      { name: 'Subkutis',  thick: 2.00, mua: 0.8,  mus: 100, g: 0.90 },
    ];
  }

  function prepare(layers) {
    const zb = [0]; layers.forEach(l => zb.push(zb[zb.length - 1] + l.thick));
    return {
      nl: layers.length, zb,
      mut: layers.map(l => (l.mua + l.mus) * CM),
      pabs: layers.map(l => l.mua / (l.mua + l.mus)),
      g: layers.map(l => l.g),
    };
  }

  function hash(seed, i) {
    let h = (seed >>> 0) ^ Math.imul(i + 1, 0x9E3779B1);
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hgCos(g, xi) {
    if (Math.abs(g) < 1e-6) return 1 - 2 * xi;
    const t = (1 - g * g) / (1 - g + 2 * g * xi);
    return (1 + g * g - t * t) / (2 * g);
  }

  // Satu foton. Tiap foton punya generator acak sendiri dari (seed, i) -> hasil foton ke-i
  // tidak bergantung pada N, dan lintasannya bisa direproduksi persis untuk animasi.
  function trace(i, seed, P, rec, out) {
    const rnd = mulberry32(hash(seed, i));
    const { nl, zb, mut, pabs, g } = P;
    let x = (rnd() - 0.5) * FIXED.ledWidth, z = 0, a = 0, lay = 0;
    let tau = -Math.log(1 - rnd());
    let nscat = 0, zmax = 0, fate = FATE.MAXEV, absLayer = -1, exitX = NaN;
    const path = rec ? [x, z] : null;
    for (let it = 1; it <= FIXED.maxEvents; it++) {
      const ux = Math.sin(a), uz = Math.cos(a);
      const top = zb[lay], bot = zb[lay + 1];
      const dist = uz > 1e-12 ? (bot - z) / uz : (uz < -1e-12 ? (top - z) / uz : Infinity);
      const s = tau / mut[lay];
      let ended = false;
      if (s >= dist) {                       // mencapai batas lapisan
        x += ux * dist; z = uz > 0 ? bot : top; tau -= dist * mut[lay];
        lay += uz > 0 ? 1 : -1;
        if (lay < 0) { fate = FATE.UP; exitX = x; ended = true; }
        else if (lay >= nl) { fate = FATE.TRANS; ended = true; }
      } else {                               // interaksi di dalam lapisan
        x += ux * s; z += uz * s;
        if (rnd() < pabs[lay]) { fate = FATE.ABSORBED; absLayer = lay; ended = true; }
        else {
          const th = Math.acos(Math.max(-1, Math.min(1, hgCos(g[lay], rnd()))));
          a += rnd() < 0.5 ? -th : th;
          tau = -Math.log(1 - rnd()); nscat++;
        }
      }
      if (z > zmax) zmax = z;
      if (!ended && Math.abs(x) > FIXED.halfWidth) { fate = FATE.SIDE; ended = true; }
      if (rec && (ended || it % 3 === 0)) path.push(x, z);
      if (ended) break;
    }
    out.fate = fate; out.absLayer = absLayer; out.exitX = exitX; out.zmax = zmax; out.nscat = nscat;
    return path;
  }

  // Jalankan N foton secara bertahap agar halaman tidak membeku.
  function runBatch(N, seed, layers, onProgress) {
    const P = prepare(layers);
    const R = { N, P, layers, fate: new Uint8Array(N), absLayer: new Int8Array(N),
      exitX: new Float32Array(N), zmax: new Float32Array(N), nscat: new Uint16Array(N) };
    const tmp = {}; let i = 0; const CH = 8000;
    return new Promise(resolve => {
      (function chunk() {
        const end = Math.min(N, i + CH);
        for (; i < end; i++) {
          trace(i, seed, P, false, tmp);
          R.fate[i] = tmp.fate; R.absLayer[i] = tmp.absLayer; R.exitX[i] = tmp.exitX;
          R.zmax[i] = tmp.zmax; R.nscat[i] = Math.min(65535, tmp.nscat);
        }
        if (onProgress) onProgress(i / N);
        if (i < N) setTimeout(chunk, 0); else resolve(R);
      })();
    });
  }

  function summarize(R, rho) {
    const N = R.N, hw = FIXED.pdWidth / 2;
    let ab = 0, up = 0, det = 0, tr = 0, mx = 0, sc = 0, zs = 0; const abL = [0, 0, 0];
    for (let i = 0; i < N; i++) {
      const f = R.fate[i]; sc += R.nscat[i];
      if (f === FATE.ABSORBED) { ab++; abL[R.absLayer[i]]++; }
      else if (f === FATE.UP) { up++; if (Math.abs(R.exitX[i] - rho) <= hw) { det++; zs += R.zmax[i]; } }
      else if (f === FATE.MAXEV) mx++; else tr++;
    }
    return { N, absorbed: ab / N, up: up / N, detected: det / N, undetected: (up - det) / N,
      trans: tr / N, maxev: mx / N, nDet: det, scatMean: sc / N,
      depthDet: det ? zs / det : NaN, absLayer: abL.map(v => v / N),
      sigma: Math.sqrt(Math.max(det, 1)) / N };
  }

  // Pilih foton contoh (urut indeks) supaya setiap nasib terlihat, lalu lacak ulang dengan perekaman lintasan.
  function sample(R, seed, rho, quota) {
    const hw = FIXED.pdWidth / 2, q = Object.assign({ det: 8, esc: 16, abs: 34, tr: 2 }, quota || {});
    const pick = { det: [], esc: [], abs: [], tr: [] };
    for (let i = 0; i < R.N; i++) {
      const f = R.fate[i]; let k;
      if (f === FATE.UP) k = Math.abs(R.exitX[i] - rho) <= hw ? 'det' : 'esc';
      else if (f === FATE.ABSORBED) k = 'abs'; else if (f === FATE.MAXEV) continue; else k = 'tr';
      if (pick[k].length < q[k]) pick[k].push(i);
      if (pick.det.length >= q.det && pick.esc.length >= q.esc && pick.abs.length >= q.abs && pick.tr.length >= q.tr) break;
    }
    const out = [], tmp = {};
    for (const k of ['abs', 'esc', 'tr', 'det']) for (const i of pick[k]) {
      const path = trace(i, seed, R.P, true, tmp); out.push({ kind: k, path, n: path.length / 2 });
    }
    return out;
  }

  root.MC = { FATE, BLOOD, FIXED, makeLayers, runBatch, summarize, sample };
})(window);
