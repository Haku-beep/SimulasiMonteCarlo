(function () {
  const $ = id => document.getElementById(id);
  const NS = [10000, 30000, 60000, 100000, 300000];
  const RHOS = []; for (let r = 0.5; r <= 3.0001; r += 0.25) RHOS.push(+r.toFixed(2));
  const BLOODS = ['rendah', 'normal', 'tinggi'];
  const fmtN = n => n.toLocaleString('id-ID');
  const pct = (v, d) => (v * 100).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%';
  const num = (v, d) => v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });

  const scene = new Scene($('scene'));
  let cache = null;         // {N, seed, runs:{blood:R}}
  let running = false;

  const st = () => ({
    N: NS[+$('nRange').value], rho: +$('rhoRange').value,
    blood: document.querySelector('input[name=blood]:checked').value,
    seed: Math.max(0, Math.floor(+$('seed').value || 0)),
  });

  function syncLabels() {
    const s = st();
    $('nOut').textContent = fmtN(s.N); $('rhoOut').textContent = num(s.rho, 2).replace(/,?0+$/, m => m === ',00' ? ',0' : m) + ' mm';
    $('muaDerm').textContent = num(MC.BLOOD[s.blood], 1);
  }

  function row(label, v, color, d) {
    return `<div class="frow"><span>${label}</span><div class="track"><div class="fill" style="width:${Math.min(100, v * 100)}%;background:${color}"></div></div><b>${pct(v, d || 1)}</b></div>`;
  }

  function render(animate) {
    const s = st(); if (!cache) return;
    const R = cache.runs[s.blood], S = MC.summarize(R, s.rho);
    const layers = MC.makeLayers(s.blood);
    $('resHead').textContent = `N = ${fmtN(R.N)} foton, seed ${cache.seed}, volume darah ${s.blood}, ρ = ${num(s.rho, 2)} mm.`;
    $('fates').innerHTML =
      row('Terserap', S.absorbed, SCENE_COL.abs) + row('Terdeteksi photodiode', S.detected, SCENE_COL.det, 2) +
      row('Keluar atas, tak terdeteksi', S.undetected, SCENE_COL.esc) + row('Tembus bawah / sisi', S.trans, SCENE_COL.tr) +
      (S.maxev > 0 ? row('Melewati batas langkah', S.maxev, '#777') : '');
    $('layerAbs').innerHTML = row('Epidermis', S.absLayer[0], '#b02a30') + row('Dermis', S.absLayer[1], '#ff4d4f') + row('Subkutis', S.absLayer[2], '#f29a9a');
    $('metrics').innerHTML =
      `<div><span>Foton terdeteksi</span><b>${fmtN(S.nDet)}</b></div>` +
      `<div><span>Estimasi ± σ</span><b>${pct(S.detected, 3)} ± ${pct(S.sigma, 3)}</b></div>` +
      `<div><span>Rata-rata hamburan/foton</span><b>${num(S.scatMean, 1)}</b></div>` +
      `<div><span>Kedalaman maks. (terdeteksi)</span><b>${isNaN(S.depthDet) ? '–' : num(S.depthDet, 2) + ' mm'}</b></div>`;

    const sw = RHOS.map(r => { const q = MC.summarize(R, r); return { x: r, y: q.detected * 100, err: q.sigma * 100, d: q.depthDet }; });
    Charts.line($('chRho'), sw, { logY: true, xlabel: 'Jarak LED–photodiode ρ (mm)', ylabel: 'Terdeteksi (%)', color: '#2fd16b', yfmt: v => v >= 1 ? String(v) : String(+v.toPrecision(1)).replace('.', ','), mark: s.rho });
    Charts.line($('chDepth'), sw.filter(p => !isNaN(p.d)).map(p => ({ x: p.x, y: p.d })), { xlabel: 'Jarak LED–photodiode ρ (mm)', ylabel: 'Kedalaman maks. rata-rata (mm)', color: '#e0a030', yfmt: v => num(v, 1), mark: s.rho });
    const bl = BLOODS.map(b => ({ b, q: MC.summarize(cache.runs[b], s.rho) }));
    Charts.bars($('chBlood'), bl.map(o => ({ label: o.b[0].toUpperCase() + o.b.slice(1), sub: `μₐ ${num(MC.BLOOD[o.b], 1)} cm⁻¹`, value: o.q.detected * 100, err: o.q.sigma * 100, color: o.b === s.blood ? '#2fd16b' : '#1f7a45' })),
      { ylabel: 'Terdeteksi (%)', yfmt: v => num(v, 2) });

    scene.setConfig(s.rho, layers);
    const smp = MC.sample(R, cache.seed, s.rho);
    if (animate) scene.play(smp); else scene.showFinal(smp);
  }

  async function run() {
    if (running) return; running = true; const s = st(); syncLabels();
    $('runBtn').disabled = true; $('status').textContent = 'Menjalankan simulasi…';
    const runs = {};
    for (let k = 0; k < BLOODS.length; k++) {
      runs[BLOODS[k]] = await MC.runBatch(s.N, s.seed, MC.makeLayers(BLOODS[k]), p => { $('bar').style.width = ((k + p) / 3 * 100) + '%'; });
    }
    cache = { N: s.N, seed: s.seed, runs }; $('bar').style.width = '100%';
    $('status').textContent = 'Selesai. Ubah ρ atau volume darah untuk melihat hasil langsung.';
    running = false; $('runBtn').disabled = false; render(true);
    setTimeout(() => { $('bar').style.width = '0'; }, 600);
  }

  function dirty() {
    const s = st();
    if (cache && (cache.N !== s.N || cache.seed !== s.seed)) $('status').textContent = 'Jumlah foton/seed berubah. Tekan "Jalankan simulasi".';
  }

  $('nRange').addEventListener('input', () => { syncLabels(); dirty(); });
  $('seed').addEventListener('input', dirty);
  $('rhoRange').addEventListener('input', () => { syncLabels(); if (cache && !running) render(false); });
  $('bloodSeg').addEventListener('change', () => { syncLabels(); if (cache && !running) render(false); });
  $('runBtn').addEventListener('click', run);
  $('seedBtn').addEventListener('click', () => { $('seed').value = Math.floor(Math.random() * 1e6); run(); });
  $('replayBtn').addEventListener('click', () => { if (cache) render(true); });
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (cache) render(false); else scene.layout(); }, 150); });

  syncLabels(); scene.layout(); run();
})();
