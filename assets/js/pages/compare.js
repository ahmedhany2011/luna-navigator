/* site comparison: weights, ranking, sensitivity */
(function () {
  const $ = id => document.getElementById(id);
  const ids = ['wt', 'wi', 'wc'];
  let D = null, w = [1 / 3, 1 / 3, 1 / 3];

  const keys = () => ['Site01', 'Site07', 'Site23'];

  function scoreOf(k, ww) {
    const s = D.siteOf(k).score;
    return ww[0] * s.terrain + ww[1] * s.illum + ww[2] * s.comm;
  }

  function render() {
    const ks = keys();
    const sc = {};
    ks.forEach(k => { sc[k] = scoreOf(k, w); });
    const win = ks.reduce((a, b) => sc[a] >= sc[b] ? a : b);

    $('rankBars').innerHTML = ks.map(k => {
      const s = LUNA.byKey(k);
      return '<div class="bar-row"><div class="lbl"><span class="site-dot" style="background:' + s.color + '"></span>' + s.ar + '</div>' +
        '<div class="val">' + sc[k].toFixed(3) + '</div>' +
        '<div class="bar-track"><i class="bar-fill" style="width:' + Math.max(1, sc[k] * 100).toFixed(1) + '%;background:' + s.color + '"></i></div></div>';
    }).join('');

    $('winnerBox').innerHTML =
      '<div style="display:flex;align-items:center;gap:9px;padding:10px 12px;border:1px solid var(--line);border-radius:9px;background:linear-gradient(120deg,rgba(111,227,240,.10),rgba(111,227,240,.02))">' +
      '<span class="site-dot" style="background:' + LUNA.byKey(win).color + '"></span>' +
      '<div><div style="font-size:10px;color:var(--dim)">المتصدّر بهذه الأوزان</div>' +
      '<div style="font-family:var(--kufi);font-size:13px">' + LUNA.byKey(win).ar + '</div></div>' +
      '<span class="num" style="margin-inline-start:auto;color:var(--cyan);font-size:15px">' + sc[win].toFixed(3) + '</span></div>';

    /* weight-space triangle */
    LUNA.chart.triangle($('triMap'), {
      points: D.sensitivity.grid.map(g => ({ w: g.w, color: LUNA.byKey(g.wins).color })),
      cursor: w,
      height: 300,
    });

    /* shares */
    const sh = D.sensitivity;
    const row = (label, val, color) =>
      '<div class="bar-row"><div class="lbl"><span class="site-dot" style="background:' + color + '"></span>' + label + '</div>' +
      '<div class="val">' + (val * 100).toFixed(1) + '%</div>' +
      '<div class="bar-track"><i class="bar-fill" style="width:' + Math.max(1, val * 100).toFixed(1) + '%;background:' + color + '"></i></div></div>';
    $('shares').innerHTML =
      '<div style="font-size:10px;color:var(--dim);margin-bottom:6px">على فضاء الأوزان كله</div>' +
      keys().map(k => row(LUNA.byKey(k).ar, sh.winner_share_weights_only[k], LUNA.byKey(k).color)).join('') +
      '<div style="font-size:10px;color:var(--dim);margin:14px 0 6px">الأوزان × 48 تاريخًا</div>' +
      keys().map(k => row(LUNA.byKey(k).ar, sh.winner_share_weights_x_dates[k], LUNA.byKey(k).color)).join('');

    /* table */
    const tb = $('cmpTable').querySelector('tbody');
    tb.innerHTML = keys().map(k => {
      const s = D.siteOf(k), col = LUNA.byKey(k).color;
      return '<tr><td><span class="site-dot" style="background:' + col + '"></span>' + LUNA.byKey(k).ar + '</td>' +
        '<td class="n">' + s.score.terrain.toFixed(3) + '</td>' +
        '<td class="n">' + s.score.illum.toFixed(3) + '</td>' +
        '<td class="n">' + s.score.comm.toFixed(3) + '</td>' +
        '<td class="n' + (k === win ? ' best' : '') + '">' + sc[k].toFixed(3) + '</td></tr>';
    }).join('');
  }

  function renderDates() {
    const sh = D.sensitivity;
    const ks = keys();
    const tot = Object.values(sh.default_equal_weights_dates).reduce((a, b) => a + b, 0);
    let h = '<div style="font-size:10px;color:var(--dim);margin-bottom:6px">بأوزان متساوية، الفائز على كل تاريخ (' + tot + ' تاريخًا)</div>';
    h += ks.map(k => {
      const n = sh.default_equal_weights_dates[k] || 0;
      return '<div class="bar-row"><div class="lbl"><span class="site-dot" style="background:' + LUNA.byKey(k).color + '"></span>' + LUNA.byKey(k).ar +
        ' <span style="color:var(--dim);font-size:10px">(' + n + ')</span></div>' +
        '<div class="val">' + (n / tot * 100).toFixed(1) + '%</div>' +
        '<div class="bar-track"><i class="bar-fill" style="width:' + (n / tot * 100).toFixed(1) + '%;background:' + LUNA.byKey(k).color + '"></i></div></div>';
    }).join('');
    const pd = sh.per_date_equal_weights;
    const dates = Object.keys(pd).sort();
    h += '<div style="font-size:10px;color:var(--dim);margin:14px 0 7px">أول 12 تاريخًا</div><div style="display:flex;flex-wrap:wrap;gap:5px">';
    dates.slice(0, 12).forEach(dt => {
      h += '<span class="tag" style="height:23px"><span class="site-dot" style="background:' + LUNA.byKey(pd[dt]).color + ';margin:0"></span>' +
        LUNA.dateShort(dt) + '</span>';
    });
    h += '</div>';
    $('datesBox').innerHTML = h;
  }

  const FILL = ['#6fe3f0', '#f2b661', '#a99bff'];
  function paintTrack() {
    ids.forEach((id, k) => {
      const el = $(id);
      el.style.setProperty('--p', el.value + '%');
      el.style.setProperty('--fill', FILL[k]);
    });
  }

  function syncSliders(changed) {
    const v = ids.map(i => +$(i).value);
    const cur = v[changed];
    const others = [0, 1, 2].filter(i => i !== changed);
    const rest = 100 - cur;
    const sumO = v[others[0]] + v[others[1]] || 1;
    const a = Math.round(rest * v[others[0]] / sumO);
    const b = rest - a;
    const out = [];
    out[changed] = cur; out[others[0]] = a; out[others[1]] = b;
    ids.forEach((id, k) => { $(id).value = out[k]; $(id + 'v').textContent = out[k] + '%'; });
    w = out.map(x => x / 100);
    $('wTotal').textContent = out.reduce((x, y) => x + y, 0) + '%';
    paintTrack();
    render();
  }

  LUNA.page(async d => {
    D = d;
    ids.forEach((id, idx) => $(id).addEventListener('input', () => syncSliders(idx)));
    $('resetW').addEventListener('click', () => {
      [33, 33, 34].forEach((v, k) => { $(ids[k]).value = v; $(ids[k] + 'v').textContent = v + '%'; });
      w = [0.33, 0.33, 0.34];
      $('wTotal').textContent = '100%';
      paintTrack();
      render();
    });
    paintTrack();
    render();
    renderDates();
  });
})();
