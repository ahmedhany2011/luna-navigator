/* South Pole explorer: positions, distances, permanent shadow */
(function () {
  const $ = id => document.getElementById(id);
  const R = 1737.4;

  const rad = x => x * Math.PI / 180;
  function surfaceKm(a, b) {
    const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  const poleKm = s => (90 - Math.abs(s.lat)) * Math.PI / 180 * R;

  LUNA.page(async d => {
    const pts = d.sites.map(s => {
      const m = LUNA.byKey(s.key);
      return { lat: s.lat, lon: s.lon, color: m.color, label: m.ar };
    });

    LUNA.chart.poleMap($('poleMap'), { points: pts, maxKm: 160, height: 340 });

    /* distances */
    let rows = '';
    const ks = ['Site01', 'Site07', 'Site23'];
    for (let i = 0; i < ks.length; i++) {
      for (let j = i + 1; j < ks.length; j++) {
        const a = d.siteOf(ks[i]), b = d.siteOf(ks[j]);
        rows += '<div class="kv-row"><span class="k">' + LUNA.byKey(ks[i]).ar + ' ↔ ' + LUNA.byKey(ks[j]).ar + '</span>' +
          '<span class="v">' + Math.round(surfaceKm(a, b)).toLocaleString('en-US') + ' km</span></div>';
      }
    }
    ks.forEach(k => {
      rows += '<div class="kv-row"><span class="k">' + LUNA.byKey(k).ar + ' ← القطب</span><span class="v">' +
        Math.round(poleKm(d.siteOf(k))).toLocaleString('en-US') + ' km</span></div>';
    });
    $('distances').innerHTML = rows +
      '<p class="panel-foot" style="border:0;padding:8px 0 0">مسافات سطحية على كرة نصف قطرها 1737.4 كم، من الإحداثيات المنشورة.</p>';

    /* permanent shadow */
    LUNA.plot.bars($('psrBars'), ks.map(k => {
      const s = d.siteOf(k), m = LUNA.byKey(k);
      return { label: m.ar, dot: m.color, color: m.color, frac: s.psr_pct / 100, value: s.psr_pct.toFixed(1) + '%' };
    }));
    $('psrBars').insertAdjacentHTML('beforeend',
      '<p class="panel-foot" style="border:0;padding:8px 0 0">نسبة المساحة التي لا تصلها الشمس إطلاقًا داخل مربع 15×15 كم، ' +
      'من خريطة الظل الدائم المنشورة بدقة 60 مترًا.</p>');
  });
})();
