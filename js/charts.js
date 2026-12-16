/* Grafik kecil di canvas (tanpa pustaka). */
(function (root) {
  const FG = '#cfd8e3', GRID = 'rgba(255,255,255,.12)';
  function setup(cv, h) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth || 400;
    cv.style.height = h + 'px'; cv.width = w * dpr; cv.height = h * dpr;
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    g.font = '12px system-ui,sans-serif'; return { g, w, h };
  }
  // line chart: pts=[{x,y,err}], opts: {logY, xlabel, ylabel, color, yfmt, mark}
  function line(cv, pts, o) {
    const { g, w, h } = setup(cv, 250); const m = { l: 54, r: 14, t: 12, b: 38 };
    const xs = pts.map(p => p.x), x0 = Math.min(...xs), x1 = Math.max(...xs);
    const ys = pts.map(p => p.y).filter(v => v > 0 || !o.logY);
    let y0 = o.logY ? Math.pow(10, Math.floor(Math.log10(Math.min(...ys) * 0.6))) : 0;
    let y1 = o.logY ? Math.pow(10, Math.ceil(Math.log10(Math.max(...ys)))) : Math.max(...ys) * 1.1;
    const fy = v => o.logY ? Math.log10(v) : v, A = fy(y0), B = fy(y1);
    const X = x => m.l + (x - x0) / (x1 - x0) * (w - m.l - m.r), Y = y => m.t + (1 - (fy(y) - A) / (B - A)) * (h - m.t - m.b);
    g.strokeStyle = GRID; g.fillStyle = FG; g.textAlign = 'right';
    const ticks = o.logY ? (() => { const t = []; for (let e = Math.log10(y0); e <= Math.log10(y1) + 1e-9; e++) t.push(Math.pow(10, e)); return t; })()
      : [0, 1, 2, 3, 4].map(i => y1 * i / 4);
    ticks.forEach(v => { g.beginPath(); g.moveTo(m.l, Y(v)); g.lineTo(w - m.r, Y(v)); g.stroke(); g.fillText(o.yfmt(v), m.l - 6, Y(v) + 4); });
    g.textAlign = 'center'; pts.forEach(p => g.fillText(p.x % 0.5 === 0 ? String(p.x) : '', X(p.x), h - m.b + 16));
    g.fillText(o.xlabel, (m.l + w - m.r) / 2, h - 6);
    g.save(); g.translate(13, (m.t + h - m.b) / 2); g.rotate(-Math.PI / 2); g.fillText(o.ylabel, 0, 0); g.restore();
    g.strokeStyle = o.color; g.lineWidth = 2; g.beginPath();
    let first = true; pts.forEach(p => { if (!(p.y > 0) && o.logY) return; g[first ? 'moveTo' : 'lineTo'](X(p.x), Y(p.y)); first = false; }); g.stroke();
    pts.forEach(p => {
      if (!(p.y > 0) && o.logY) return;
      if (p.err) { g.strokeStyle = o.color; g.lineWidth = 1; g.beginPath(); g.moveTo(X(p.x), Y(Math.max(p.y - p.err, y0))); g.lineTo(X(p.x), Y(p.y + p.err)); g.stroke(); }
      const on = o.mark !== undefined && Math.abs(p.x - o.mark) < 1e-9;
      g.fillStyle = on ? '#fff' : o.color; g.beginPath(); g.arc(X(p.x), Y(p.y), on ? 5 : 3.5, 0, 7); g.fill();
      if (on) { g.strokeStyle = o.color; g.lineWidth = 2; g.stroke(); }
    });
  }
  // bar chart: bars=[{label,value,err,color}]
  function bars(cv, bs, o) {
    const { g, w, h } = setup(cv, 230); const m = { l: 54, r: 14, t: 24, b: 44 };
    const ymax = Math.max(...bs.map(b => b.value + (b.err || 0))) * 1.2;
    const Y = v => m.t + (1 - v / ymax) * (h - m.t - m.b);
    g.strokeStyle = GRID; g.fillStyle = FG; g.textAlign = 'right';
    [0, 1, 2, 3, 4].forEach(i => { const v = ymax * i / 4; g.beginPath(); g.moveTo(m.l, Y(v)); g.lineTo(w - m.r, Y(v)); g.stroke(); g.fillText(o.yfmt(v), m.l - 6, Y(v) + 4); });
    const bw = (w - m.l - m.r) / bs.length;
    bs.forEach((b, i) => {
      const cx = m.l + bw * (i + 0.5), x = cx - bw * 0.28;
      g.fillStyle = b.color; g.fillRect(x, Y(b.value), bw * 0.56, Y(0) - Y(b.value));
      if (b.err) { g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(cx, Y(b.value - b.err)); g.lineTo(cx, Y(b.value + b.err)); g.stroke(); }
      g.fillStyle = FG; g.textAlign = 'center'; g.fillText(o.yfmt(b.value), cx, Y(b.value + (b.err || 0)) - 6);
      g.fillText(b.label, cx, h - m.b + 16); if (b.sub) { g.fillStyle = '#8f9bab'; g.fillText(b.sub, cx, h - m.b + 31); }
    });
    g.fillStyle = FG; g.save(); g.translate(13, (m.t + h - m.b) / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText(o.ylabel, 0, 0); g.restore();
  }
  root.Charts = { line, bars };
})(window);
