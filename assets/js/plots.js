/* ============================================================
   LUNA NAVIGATOR — shared plots (built on charts.js)
   ============================================================ */
(function () {
  const LUNA = window.LUNA;
  const pct = (v, d = 0) => (v * 100).toFixed(d) + '%';

  /* elevation vs local horizon, plus a visibility strip underneath */
  LUNA.plot = {};

  LUNA.plot.elevation = function (host, strip, w, o) {
    const isSun = o.kind === 'sun';
    const series = isSun ? w.sun_el_3h : w.earth_el_3h;
    const vis = isSun ? w.sun_vis_3h : w.earth_vis_3h;
    const xs = series.map((_, i) => i * 3);
    const pts = series.map((v, i) => [xs[i], v]);
    const ticks = [];
    for (let h = 0; h <= 156; h += 24) ticks.push({ v: h, l: h + 'h' });
    let yDomain = o.yDomain || [-10, 13];
    let yT = (o.yTicks || [-10, -5, 0, 5, 10]).map(v => ({ v, l: (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '°' }));
    if (o.autoY) {
      /* fit the axis to the data so a nearly flat series is still readable */
      let lo = Math.min.apply(null, series), hi = Math.max.apply(null, series);
      /* keep the horizon line in view when the series sits close to it */
      if (hi < 0 && hi > -12) hi = 0;
      if (lo > 0 && lo < 12) lo = 0;
      const pad = Math.max(0.8, (hi - lo) * 0.25);
      lo -= pad; hi += pad;
      const step = [1, 2, 5, 10].filter(s => (hi - lo) / s <= 6)[0] || 10;
      lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
      yDomain = [lo, hi];
      yT = [];
      for (let v = lo; v <= hi + 1e-9; v += step) yT.push({ v, l: (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '°' });
    }

    LUNA.chart.line(host, {
      series: [{ pts, color: o.color, width: 1.9 }],
      xDomain: [0, xs[xs.length - 1]],
      band: { lo: w.hor_lo_3h, hi: w.hor_hi_3h, xs },
      yDomain,
      yTicks: yT,
      xTicks: ticks,
      height: o.height || 230,
      hover: (idx, xv) => {
        if (!o.onHover) return;
        if (idx === null) return o.onHover(null);
        o.onHover({ hour: xv, el: series[idx], vis: vis[idx] });
      },
    });

    if (!strip && host.parentNode) {
      strip = host.parentNode.querySelector('[data-strip]');
      if (!strip) {
        strip = document.createElement('div');
        strip.setAttribute('data-strip', '1');
        strip.style.marginTop = '8px';
        host.parentNode.insertBefore(strip, host.nextSibling);
      }
    }
    if (strip) {
      let cells = '';
      for (let i = 0; i < vis.length; i++) {
        cells += '<i style="background:' + o.color + ';opacity:' + (0.07 + 0.93 * vis[i]).toFixed(2) + '"></i>';
      }
      strip.innerHTML = '<div style="display:grid;grid-template-columns:repeat(' + vis.length + ',1fr);gap:1px;height:9px;border-radius:3px;overflow:hidden">' + cells + '</div>' +
        '<div dir="ltr" style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:7.5px;color:var(--dim);margin-top:4px">' +
        '<span>0h</span><span>' + (o.kind === 'sun' ? 'الوقت المضاء' : 'الأرض فوق الأفق') + '</span><span>156h</span></div>';
    }
  };

  /* simple labelled bars */
  LUNA.plot.bars = function (host, rows) {
    host.innerHTML = rows.map(r =>
      '<div class="bar-row"><div class="lbl">' +
      (r.dot ? '<span class="site-dot" style="background:' + r.dot + '"></span>' : '') + r.label + '</div>' +
      '<div class="val">' + r.value + '</div>' +
      '<div class="bar-track"><i class="bar-fill" style="width:' + Math.max(1, r.frac * 100).toFixed(1) + '%;background:' + (r.color || 'rgba(111,227,240,.55)') + '"></i></div></div>'
    ).join('');
  };

  /* polar calendar from a per-date field */
  LUNA.plot.polarDates = function (host, d, field, opts) {
    const n = d.dates.length;
    let vmax = 0;
    d.dates.forEach(dt => LUNA.SITES.forEach(s => { vmax = Math.max(vmax, d.byDate[dt][s.key][field]); }));
    vmax = Math.ceil(vmax * 12) / 12 || 0.5;
    const series = LUNA.SITES.map(s => ({
      color: s.color,
      fill: opts && opts.fill === s.key,
      pts: d.dates.map((dt, i) => [i / n, d.byDate[dt][s.key][field] / vmax]).concat([[1, d.byDate[d.dates[0]][s.key][field] / vmax]]),
    }));
    const spokes = [];
    const MO = ['يناير', 'مارس', 'مايو', 'يوليو', 'سبتمبر', 'نوفمبر'];
    d.dates.forEach((dt, i) => {
      const [, m, dd] = dt.split('-');
      if (+dd === 1 && (+m - 1) % 2 === 0) spokes.push({ t: i / n, l: MO[(+m - 1) / 2] });
    });
    const pc = v => Math.round(vmax * v * 100) + '%';
    LUNA.chart.polar(host, {
      series,
      spokes,
      rings: [{ v: .25, l: pc(.25) }, { v: .5, l: pc(.5) }, { v: .75, l: pc(.75) }, { v: 1, l: pc(1) }],
      height: opts && opts.height || 330,
    });
  };

  LUNA.plot.legendSites = function () {
    return LUNA.SITES.map(s =>
      '<span><i style="background:' + s.color + '"></i>' + s.ar + '</span>').join('');
  };
})();
