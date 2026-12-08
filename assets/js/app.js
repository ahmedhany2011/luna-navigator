/* ============================================================
   LUNA NAVIGATOR — shared runtime
   ============================================================ */
(function () {
  const LUNA = window.LUNA = window.LUNA || {};

  LUNA.SITES = [
    { key: 'Site01', slug: 'site-01.html', ar: 'حرف الوصل', en: 'Connecting Ridge', color: '#57a8ff' },
    { key: 'Site07', slug: 'site-07.html', ar: 'قمّة قرب شاكليتون', en: 'Peak near Shackleton', color: '#5ed6a0' },
    { key: 'Site23', slug: 'site-23.html', ar: 'كتلة مالابير', en: 'Malapert Massif', color: '#f2a94a' },
  ];
  LUNA.byKey = k => LUNA.SITES.find(s => s.key === k);
  LUNA.C = { cyan: '#6fe3f0', green: '#63d59b', amber: '#f2b661', red: '#f4787c', violet: '#a99bff' };

  /* ------------------------------------------------ formatters */
  LUNA.f = {
    pct: (v, d = 1) => (v * 100).toFixed(d) + '%',
    n: (v, d = 1) => (v === null || v === undefined || Number.isNaN(v)) ? '—' : Number(v).toFixed(d),
    int: v => Math.round(v).toLocaleString('en-US'),
    signed: (v, d = 2) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d),
    km: v => Math.round(v).toLocaleString('en-US') + ' كم',
    m: v => Math.round(v).toLocaleString('en-US') + ' م',
  };
  const MO = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  LUNA.dateAr = iso => { const [y, m, d] = iso.split('-'); return `${+d} ${MO[+m - 1]} ${y}`; };
  LUNA.dateShort = iso => { const [, m, d] = iso.split('-'); return `${+d} ${MO[+m - 1].slice(0, 3)}`; };
  LUNA.months = MO;

  /* ------------------------------------------------ data */
  let cache = null;
  LUNA.load = function () {
    if (cache) return cache;
    cache = fetch('data.json', { cache: 'no-cache' })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(d => {
        const byDate = {};
        d.windows.forEach(w => { (byDate[w.date] = byDate[w.date] || {})[w.site] = w; });
        d.byDate = byDate;
        d.dates = Object.keys(byDate).sort();
        d.siteOf = k => d.sites.find(s => s.key === k);
        LUNA.data = d;
        return d;
      });
    return cache;
  };
  LUNA.meta = function () {
    return fetch('meta.json', { cache: 'no-cache' }).then(r => r.json()).then(m => { LUNA._meta = m; return m; });
  };

  /* boot a page: wraps load + error state */
  LUNA.page = function (fn) {
    const go = () => LUNA.load().then(fn).catch(err => {
      console.error(err);
      document.querySelectorAll('[data-live]').forEach(n => {
        n.innerHTML = '<div class="empty"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>' +
          '<b>تعذّر تحميل data.json</b><span>الصفحة تحتاج سيرفرًا يقدّم الملفات (GitHub Pages أو python3 -m http.server).</span></div>';
      });
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
    else go();
  };

  /* ------------------------------------------------ shell */
  function initShell() {
    const page = document.body.dataset.page;
    document.querySelectorAll('.nav-link').forEach(a => {
      if (a.dataset.slug === page) a.classList.add('is-active');
    });

    const clock = document.getElementById('utc');
    if (clock) {
      const tick = () => {
        const d = new Date();
        const p = n => String(n).padStart(2, '0');
        clock.textContent = `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} UTC`;
      };
      tick(); setInterval(tick, 1000);
    }

    const burger = document.getElementById('burger');
    const side = document.getElementById('sidebar');
    const back = document.getElementById('backdrop');
    const close = () => { side.classList.remove('open'); back.classList.remove('on'); };
    if (burger) {
      burger.addEventListener('click', () => {
        side.classList.toggle('open'); back.classList.toggle('on');
      });
      back.addEventListener('click', close);
      side.addEventListener('click', e => { if (e.target.closest('.nav-link')) close(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    }

    /* staggered reveal */
    document.querySelectorAll('.reveal').forEach((n, i) => { n.style.animationDelay = Math.min(i * 45, 320) + 'ms'; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initShell);
  else initShell();
})();
