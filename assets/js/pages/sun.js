/* Sun & illumination */
(function () {
  const $ = id => document.getElementById(id);
  const pct = (v, d = 1) => (v * 100).toFixed(d) + '%';
  const state = { site: 'Site01', date: null };

  LUNA.page(async d => {
    state.date = d.dates[0];
    const sel = $('dateSel');
    sel.innerHTML = d.dates.map(x => '<option value="' + x + '">' + LUNA.dateAr(x) + '</option>').join('');
    sel.value = state.date;

    sel.addEventListener('change', () => { state.date = sel.value; draw(); });
    $('siteSel').addEventListener('click', ev => {
      const b = ev.target.closest('button[data-site]');
      if (!b) return;
      state.site = b.dataset.site;
      [...$('siteSel').querySelectorAll('button')].forEach(x => x.classList.toggle('is-on', x === b));
      draw();
    });

    function draw() {
      const w = d.byDate[state.date][state.site];
      const col = LUNA.byKey(state.site).color;

      $('mSunlit').textContent = pct(w.sunlit_frac);
      $('mCentre').textContent = pct(w.sunlit_frac_centre);
      $('mDark').textContent = w.dark_longest_h + ' h';
      $('mRange').textContent = (w.sun_min_el >= 0 ? '+' : '') + w.sun_min_el.toFixed(1) + '…' +
        (w.sun_max_el >= 0 ? '+' : '') + w.sun_max_el.toFixed(1) + '°';

      LUNA.plot.elevation($('sunChart'), null, w, {
        kind: 'sun', color: '#f2b661', yDomain: [-10, 13],
        onHover: h => {
          $('sunReadout').textContent = h
            ? 'الساعة ' + h.hour + ' · ارتفاع الشمس ' + (h.el >= 0 ? '+' : '') + h.el.toFixed(2) + '° · ' +
              (h.vis > 0.5 ? 'الشمس مرئية' : 'محجوبة بخط الأفق المحلي')
            : '';
        },
      });
    }

    draw();

    LUNA.plot.polarDates($('sunPolar'), d, 'sunlit_frac', { height: 330 });

    /* light hours in one 6.5-day surface mission */
    const w = d.byDate[state.date];
    LUNA.plot.bars($('sunHours'), LUNA.SITES.map(s => {
      const f = w[s.key].sunlit_frac;
      return {
        label: s.ar, dot: s.color, color: s.color,
        frac: f, value: (f * 156).toFixed(0) + ' h',
      };
    }));
    $('sunHours').insertAdjacentHTML('beforeend',
      '<div style="margin-top:10px;font-size:10px;color:var(--dim);line-height:1.8">' +
      'التاريخ: ' + LUNA.dateAr(state.date) + ' · مدة السطح 156 ساعة · متوسط المناطق الثلاث: ' +
      (LUNA.SITES.reduce((a, s) => a + w[s.key].sunlit_frac, 0) / 3 * 156).toFixed(0) + ' ساعة.</div>');
  });
})();
