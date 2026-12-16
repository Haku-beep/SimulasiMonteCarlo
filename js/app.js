(function () {
  const $ = id => document.getElementById(id);
  const NS = [10000, 30000, 60000, 100000, 300000];
  const fmt = n => n.toLocaleString('id-ID');
  const dec = (v, d) => v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });

  const scene = new Scene($('scene'));
  let cache = null, running = false;

  const st = () => ({
    N: NS[+$('nRange').value], rho: +$('rhoRange').value,
    blood: document.querySelector('input[name=blood]:checked').value,
  });

  function syncLabels() {
    const s = st();
    $('nOut').textContent = fmt(s.N);
    $('rhoOut').textContent = dec(s.rho, 2).replace(/,00$/, ',0').replace(/(,\d)0$/, '$1') + ' mm';
    $('muaDerm').textContent = dec(MC.BLOOD[s.blood], 1);
  }

  const row = (label, v, cls) => `<tr class="${cls || ''}"><td>${label}</td><td>${fmt(v)}</td></tr>`;

  function render(animate) {
    if (!cache) return;
    const s = st(), R = cache.R, S = MC.summarize(R, s.rho), N = R.N;
    const c = k => Math.round(k * N);
    const abL = S.absLayer.map(c);
    $('resHead').textContent = `${fmt(N)} foton, seed 511, volume darah ${cache.blood}, ρ = ${dec(s.rho, 2)} mm.`;
    $('cnt').innerHTML =
      row('Terserap', c(S.absorbed)) +
      row('di epidermis', abL[0], 'sub') + row('di dermis', abL[1], 'sub') + row('di subkutis', abL[2], 'sub') +
      row('Keluar ke atas dan terdeteksi photodiode', S.nDet) +
      row('Keluar ke atas, tidak terdeteksi', c(S.undetected)) +
      row('Tembus ke bawah / keluar sisi', c(S.trans)) +
      (S.maxev > 0 ? row('Melewati batas langkah', c(S.maxev)) : '') +
      row('Total foton', N, 'tot') +
      `<tr class="sub"><td>Rata-rata hamburan per foton</td><td>${dec(S.scatMean, 1)}</td></tr>`;
    scene.setConfig(s.rho, MC.makeLayers(cache.blood));
    const smp = MC.sample(R, MC.SEED, s.rho);
    if (animate) scene.play(smp); else scene.showFinal(smp);
  }

  async function run() {
    if (running) return; running = true; const s = st(); syncLabels();
    $('runBtn').disabled = true; $('status').textContent = 'Menjalankan simulasi…';
    const R = await MC.runBatch(s.N, MC.SEED, MC.makeLayers(s.blood), p => { $('bar').style.width = (p * 100) + '%'; });
    cache = { R, blood: s.blood, N: s.N };
    $('status').textContent = 'Selesai. Geser ρ untuk melihat hasil langsung.';
    running = false; $('runBtn').disabled = false; render(true);
    setTimeout(() => { $('bar').style.width = '0'; }, 500);
  }

  function dirty() {
    const s = st();
    if (cache && (cache.N !== s.N || cache.blood !== s.blood)) $('status').textContent = 'Pengaturan berubah. Tekan "Jalankan simulasi".';
  }
  $('nRange').addEventListener('input', () => { syncLabels(); dirty(); });
  $('bloodSeg').addEventListener('change', () => { syncLabels(); dirty(); });
  $('rhoRange').addEventListener('input', () => { syncLabels(); if (cache && !running) render(false); });
  $('runBtn').addEventListener('click', run);
  $('replayBtn').addEventListener('click', () => { if (cache) render(true); });
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { cache ? render(false) : scene.layout(); }, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (cache && !running) render(false); });

  syncLabels(); scene.layout(); run();
})();
