/* site detail pages */
(function () {
  const $ = id => document.getElementById(id);
  const key = 'Site' + ((location.pathname.match(/site-(\d+)/) || [, '01'])[1]);
  const pct = (v, d = 1) => (v * 100).toFixed(d) + '%';

  LUNA.page(async d => {
    const col = LUNA.byKey(key).color;
    const sel = $('dateSel');
    sel.innerHTML = d.dates.map(x => '<option value="' + x + '">' + LUNA.dateAr(x) + '</option>').join('');

    function draw(date) {
      const w = d.byDate[date][key];

      LUNA.plot.elevation($('sunChart'), null, w, {
        kind: 'sun', color: '#f2b661', yDomain: [-10, 13],
        onHover: h => {
          $('sunReadout').textContent = h
            ? 'الساعة ' + h.hour + ' · ارتفاع الشمس ' + (h.el >= 0 ? '+' : '') + h.el.toFixed(2) + '° · ' + (h.vis > 0.5 ? 'الشمس مرئية' : 'محجوبة بخط الأفق')
            : '';
        },
      });
      $('sunKv').innerHTML =
        kv('الوقت المضاء (المنطقة)', pct(w.sunlit_frac)) +
        kv('الوقت المضاء (المركز)', pct(w.sunlit_frac_centre)) +
        kv('أطول ظلام متصل', w.dark_longest_h + ' ساعة') +
        kv('مدى ارتفاع الشمس', w.sun_min_el.toFixed(2) + '° … ' + w.sun_max_el.toFixed(2) + '°');

      LUNA.plot.elevation($('earthChart'), null, w, {
        kind: 'earth', color: '#a99bff', autoY: true,
        onHover: h => {
          $('earthReadout').textContent = h
            ? 'الساعة ' + h.hour + ' · ارتفاع الأرض ' + (h.el >= 0 ? '+' : '') + h.el.toFixed(2) + '° · ' + (h.vis > 0.5 ? 'الأرض فوق الأفق' : 'الأرض تحت الأفق')
            : '';
        },
      });
      const eMin = Math.min.apply(null, w.earth_el_3h), eMax = Math.max.apply(null, w.earth_el_3h);
      $('earthKv').innerHTML =
        kv('الأرض فوق الأفق (المنطقة)', pct(w.earth_frac)) +
        kv('الأرض فوق الأفق (المركز)', pct(w.earth_frac_centre)) +
        kv('أطول انقطاع متصل', w.earth_longest_outage_h + ' ساعة') +
        kv('مدى ارتفاع الأرض', eMin.toFixed(2) + '° … ' + eMax.toFixed(2) + '°');
    }

    function kv(k, v) {
      return '<div class="kv-row"><span class="k">' + k + '</span><span class="v">' + v + '</span></div>';
    }

    sel.addEventListener('change', () => draw(sel.value));
    draw(sel.value);

    /* slope histogram straight from the published 40 m grid */
    try {
      const buf = await fetch(key + '_slope.bin').then(r => r.arrayBuffer());
      const arr = new Uint8Array(buf);
      const NB = 16, STEP = 2, counts = new Array(NB).fill(0);
      for (let i = 0; i < arr.length; i++) {
        const b = Math.min(NB - 1, Math.floor(arr[i] / STEP));
        counts[b]++;
      }
      const total = arr.length;
      const colorFor = i => {
        const deg = i * STEP;
        return deg < 10 ? '#32c78e' : deg < 15 ? '#a3db5c' : deg < 25 ? '#f2af42' : '#f25c66';
      };
      LUNA.chart.histogram($('slopeHist'), {
        values: counts.map(c => c / total),
        colorFor,
        height: 150,
        xLabels: [{ v: 0.06, l: '0°' }, { v: 0.3, l: '10°' }, { v: 0.45, l: '15°' }, { v: 0.72, l: '25°' }, { v: 0.96, l: '30°+' }],
      });
    } catch (e) { /* grid missing: leave the panel empty */ }
  });
})();
