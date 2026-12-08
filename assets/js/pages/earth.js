/* Earth visibility */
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
      const eMin = Math.min.apply(null, w.earth_el_3h), eMax = Math.max.apply(null, w.earth_el_3h);

      $('mEarth').textContent = pct(w.earth_frac);
      $('mCentre').textContent = pct(w.earth_frac_centre);
      $('mOutage').textContent = w.earth_longest_outage_h + ' h';
      $('mRange').textContent = (eMin >= 0 ? '+' : '') + eMin.toFixed(1) + '…' + (eMax >= 0 ? '+' : '') + eMax.toFixed(1) + '°';

      LUNA.plot.elevation($('earthChart'), null, w, {
        kind: 'earth', color: '#a99bff', autoY: true,
        onHover: h => {
          $('earthReadout').textContent = h
            ? 'الساعة ' + h.hour + ' · ارتفاع الأرض ' + (h.el >= 0 ? '+' : '') + h.el.toFixed(2) + '° · ' +
              (h.vis > 0.5 ? 'الأرض فوق الأفق' : 'الأرض تحت الأفق')
            : '';
        },
      });

      const per = d.byDate[state.date];
      LUNA.plot.bars($('earthCompare'), LUNA.SITES.map(s => {
        const p = per[s.key];
        return {
          label: s.ar, dot: s.color, color: s.color,
          frac: p.earth_frac,
          value: pct(p.earth_frac, 0) + ' · ' + p.earth_longest_outage_h + 'h',
        };
      }));
      $('earthCompare').insertAdjacentHTML('beforeend',
        '<div style="margin-top:10px;font-size:10px;color:var(--dim);line-height:1.8">' +
        'التاريخ: ' + LUNA.dateAr(state.date) + ' · الشريط = نسبة الوقت الذي تكون فيه الأرض فوق الأفق، ' +
        'والرقم الثاني = أطول انقطاع متصل داخل 156 ساعة.</div>');
    }

    draw();
    LUNA.plot.polarDates($('earthPolar'), d, 'earth_frac', { height: 330 });
  });
})();
