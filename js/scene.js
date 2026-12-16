/* Ilustrasi jam tangan + kulit 3 lapis dan animasi foton (canvas 2D).
   Gambar jaringan (kapiler, pembuluh, sel lemak, serat) hanya hiasan visual; tidak ikut disimulasikan. */
(function (root) {
  const ZT = -0.62, ZB = 2.15;           // rentang z tampilan (mm)
  const COL = { det: '#2fd16b', abs: '#ff4d4f', esc: '#9aa3ae', tr: '#4d8dff' };

  function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function buildSkin(W, H, x0, S, layers) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); const r = rng(7);
    const Z = z => (z - ZT) * S, X = x => (x - x0) * S;
    const e = layers[0].thick, d = layers[1].thick;
    // lapisan dasar (gradien)
    let gr = g.createLinearGradient(0, Z(0), 0, Z(e));
    gr.addColorStop(0, '#f6e1cd'); gr.addColorStop(0.75, '#e6c3a4'); gr.addColorStop(1, '#c99a78');
    g.fillStyle = gr; g.fillRect(0, Z(0), W, Z(e) - Z(0));
    gr = g.createLinearGradient(0, Z(e), 0, Z(e + d));
    gr.addColorStop(0, '#e6958c'); gr.addColorStop(1, '#d4807c');
    g.fillStyle = gr; g.fillRect(0, Z(e), W, Z(e + d) - Z(e));
    g.fillStyle = '#f7e08c'; g.fillRect(0, Z(e + d), W, Z(ZB) - Z(e + d));
    // serat kolagen
    g.lineWidth = 1; g.strokeStyle = 'rgba(255,205,195,.45)';
    for (let k = 0; k < 700; k++) {
      const x = x0 + r() * W / S, z = e + 0.02 + r() * d, L = 0.05 + r() * 0.18, a = (r() - .5) * .7;
      g.beginPath(); g.moveTo(X(x), Z(z)); g.lineTo(X(x + L * Math.cos(a)), Z(z + L * Math.sin(a))); g.stroke();
    }
    // sel lemak
    for (let k = 0; k < 360; k++) {
      const x = x0 + r() * W / S, z = e + d + 0.04 + r() * (ZB - e - d), rad = 0.045 + r() * 0.04;
      g.beginPath(); g.arc(X(x), Z(z), rad * S, 0, 7);
      g.fillStyle = 'rgba(255,243,180,.9)'; g.fill(); g.strokeStyle = 'rgba(214,170,80,.8)'; g.stroke();
    }
    // kapiler papiler & pembuluh (hiasan)
    g.fillStyle = '#b01e28';
    for (let x = x0 + 0.1; x < x0 + W / S; x += 0.14 + r() * 0.08) { g.beginPath(); g.arc(X(x), Z(e + 0.035), 0.018 * S, 0, 7); g.fill(); }
    [[.55, .42, .09, .03], [1.45, .78, .11, .035], [2.05, .55, .08, .03], [-.35, .65, .1, .03], [3.1, .7, .1, .03], [3.9, .5, .09, .03]].forEach(([x, z, rx, rz]) => {
      g.beginPath(); g.ellipse(X(x), Z(z), rx * S, rz * S, 0, 0, 7); g.fillStyle = '#96141f'; g.fill();
      g.strokeStyle = 'rgba(230,140,140,.8)'; g.stroke();
    });
    // batas lapisan
    g.strokeStyle = 'rgba(110,60,50,.8)'; g.lineWidth = 1.2;
    [e, e + d].forEach(z => { g.beginPath(); g.moveTo(0, Z(z)); g.lineTo(W, Z(z)); g.stroke(); });
    // tekstur halus
    const n = g.getImageData(0, Z(0), W, Z(ZB) - Z(0)); const rr = rng(3);
    for (let p = 0; p < n.data.length; p += 4) { const v = (rr() - .5) * 14; n.data[p] += v; n.data[p + 1] += v; n.data[p + 2] += v; }
    g.putImageData(n, 0, Z(0));
    return c;
  }

  function Scene(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.samples = []; this.anim = null; this.rho = 1; this.layers = MC.makeLayers('normal'); this.bg = null;
    this.layout();
  }
  Scene.prototype.layout = function () {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.cv.clientWidth || 800;
    this.x0 = -1.0; this.x1 = this.rho + 1.7;
    this.S = w / (this.x1 - this.x0);                // px per mm (CSS)
    const h = (ZB - ZT) * this.S;
    this.cv.style.height = h + 'px'; this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.dpr = dpr; this.w = w; this.h = h; this.fs = w < 560 ? 11 : 13;
    const off = buildSkin(Math.round(w), Math.round(h), this.x0, this.S, this.layers);
    this.bg = off; this.draw(0);
  };
  Scene.prototype.setConfig = function (rho, layers) { this.rho = rho; this.layers = layers; this.layout(); };
  Scene.prototype.X = function (x) { return (x - this.x0) * this.S; };
  Scene.prototype.Z = function (z) { return (z - ZT) * this.S; };

  Scene.prototype.drawWatch = function (g, t) {
    const X = x => this.X(x), Z = z => this.Z(z), S = this.S, rho = this.rho;
    g.fillStyle = '#262c35'; g.fillRect(0, Z(ZT), this.w, Z(-0.13) - Z(ZT));
    g.strokeStyle = '#47515f'; g.strokeRect(0, Z(ZT), this.w, Z(-0.13) - Z(ZT));
    g.fillStyle = 'rgba(160,200,220,.5)'; g.fillRect(0, Z(-0.13), this.w, 0.1 * S);
    g.fillStyle = '#0b0d10'; g.fillRect(0, Z(-0.03), this.w, 0.03 * S);
    const glow = 0.55 + 0.45 * Math.sin(t * 6);
    const lg = g.createRadialGradient(X(0), Z(-0.03), 2, X(0), Z(-0.03), 0.55 * S);
    lg.addColorStop(0, `rgba(80,255,140,${0.55 * glow})`); lg.addColorStop(1, 'rgba(80,255,140,0)');
    g.fillStyle = lg; g.fillRect(X(-0.6), Z(-0.03), 1.2 * S, 0.6 * S);
    g.fillStyle = '#39e072'; g.fillRect(X(-0.2), Z(-0.2), 0.4 * S, 0.17 * S);
    g.fillStyle = '#5d7089'; g.fillRect(X(rho - 0.2), Z(-0.2), 0.4 * S, 0.17 * S);
    g.strokeStyle = '#cfe3f5'; g.strokeRect(X(rho - 0.2), Z(-0.2), 0.4 * S, 0.17 * S);
    g.font = `${this.fs}px system-ui,sans-serif`; g.textAlign = 'center'; g.fillStyle = '#c5f5d6';
    g.fillText('LED hijau', X(0), Z(-0.27)); g.fillStyle = '#d6e6f7'; g.fillText('Photodiode', X(rho), Z(-0.27));
    g.strokeStyle = '#e8edf2'; g.lineWidth = 1; g.beginPath();
    g.moveTo(X(0), Z(-0.43)); g.lineTo(X(rho), Z(-0.43)); g.stroke();
    g.fillStyle = '#e8edf2'; g.fillText(`ρ = ${rho.toFixed(2).replace(/\.?0+$/, '')} mm`, X(rho / 2), Z(-0.47));
    g.textAlign = 'left'; g.fillStyle = '#8f9bab'; g.fillText('Jam tangan (ilustrasi)', 8, Z(ZT) + 18);
  };

  Scene.prototype.drawLabels = function (g) {
    const L = this.layers, e = L[0].thick, d = L[1].thick;
    g.font = `${this.fs}px system-ui,sans-serif`; g.textAlign = 'right';
    [['Epidermis (0,1 mm)', e / 2], ['Dermis (1,2 mm)', e + d / 2], ['Subkutis (lemak)', e + d + 0.4]].forEach(([t, z]) => {
      const tw = g.measureText(t).width + 12, x = this.w - 8;
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x - tw + 4, this.Z(z) - 11, tw, 22);
      g.fillStyle = '#fff'; g.fillText(t, x - 2, this.Z(z) + 4);
    });
  };

  Scene.prototype.draw = function (t, idx) {
    const g = this.ctx; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = '#0f1419'; g.fillRect(0, 0, this.w, this.h);
    g.drawImage(this.bg, 0, 0, this.w, this.h);
    this.drawWatch(g, t);
    let moving = 0;
    g.lineWidth = 1.2; g.lineJoin = 'round';
    for (const s of this.samples) {
      const last = Math.min(idx === undefined ? s.n - 1 : idx, s.n - 1), fin = idx === undefined || idx >= s.n - 1;
      if (!fin) moving++;
      g.strokeStyle = fin ? COL[s.kind] : 'rgba(255,255,255,.9)'; g.globalAlpha = fin ? 0.85 : 0.7;
      g.beginPath(); g.moveTo(this.X(s.path[0]), this.Z(s.path[1]));
      for (let k = 1; k <= last; k++) g.lineTo(this.X(s.path[2 * k]), this.Z(s.path[2 * k + 1]));
      g.stroke(); g.globalAlpha = 1;
      const px = this.X(s.path[2 * last]), pz = this.Z(s.path[2 * last + 1]);
      if (fin) {
        g.fillStyle = g.strokeStyle = COL[s.kind];
        if (s.kind === 'abs') { g.lineWidth = 2; g.beginPath(); g.moveTo(px - 3, pz - 3); g.lineTo(px + 3, pz + 3); g.moveTo(px + 3, pz - 3); g.lineTo(px - 3, pz + 3); g.stroke(); g.lineWidth = 1.2; }
        else { g.beginPath(); g.arc(px, pz, 3.2, 0, 7); g.fill(); }
      } else { g.fillStyle = '#fff'; g.beginPath(); g.arc(px, pz, 2.4, 0, 7); g.fill(); }
    }
    this.drawLabels(g);
    return moving;
  };

  Scene.prototype.play = function (samples, onState) {
    this.samples = samples; cancelAnimationFrame(this.raf);
    const Lmax = Math.max(1, ...samples.map(s => s.n)), T = 7000, hold = 1500, t0 = performance.now();
    const step = now => {
      const el = now - t0, f = Math.min(1, el / T), idx = Math.round(Math.pow(Lmax, f)) - 1;
      this.draw(el / 1000, f >= 1 ? undefined : idx);
      if (el < T + hold) this.raf = requestAnimationFrame(step); else { this.draw(el / 1000); if (onState) onState('done'); }
    };
    if (onState) onState('playing'); this.raf = requestAnimationFrame(step);
  };
  Scene.prototype.showFinal = function (samples) { this.samples = samples; cancelAnimationFrame(this.raf); this.draw(0); };

  root.Scene = Scene; root.SCENE_COL = COL;
})(window);
