/* LUNA NAVIGATOR — shared shell (rail, top bar, footer, mobile nav) + i18n */
(function () {
  const ICON = {
    home: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="8.5"></circle><circle cx="12" cy="12" r="3"></circle></svg>',
    moon: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="8.5"></circle><path d="M8 6.5c3 2.5 3 8.5 0 11M16 6.5c-3 2.5-3 8.5 0 11"></path></svg>',
    pole: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3l4 15-4-3-4 3z"></path></svg>',
    sites: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 17l6-9 4 6 2-3 6 6z"></path></svg>',
    compare: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 20V9M10 20V4M16 20v-7M22 20H2"></path></svg>',
    sun: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"></path></svg>',
    earth: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="8.5"></circle><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17"></path></svg>',
    data: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5"><ellipse cx="12" cy="6" rx="7" ry="3"></ellipse><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6"></path></svg>',
    about: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="8.5"></circle><path d="M12 11v6M12 7.6v.6"></path></svg>'
  };
  const NAV = [
    ['home', 'index.html', 'nav.home', 'home'],
    ['moon', 'south-pole.html', 'nav.moon', 'moon'],
    ['pole', 'south-pole.html', 'nav.pole', 'pole'],
    ['sites', 'sites.html', 'nav.sites', 'sites'],
    ['compare', 'compare.html', 'nav.compare', 'compare'],
    ['sun', 'sky.html?m=sun', 'nav.sun', 'sun'],
    ['earth', 'sky.html?m=earth', 'nav.earth', 'earth'],
    ['data', 'data.html', 'nav.data', 'data'],
    ['about', 'about.html', 'nav.about', 'about']
  ];
  const MOB = [
    ['index.html', 'mob.home', 'home', 'home'],
    ['south-pole.html', 'mob.moon', 'moon', 'moon'],
    ['south-pole.html', 'mob.pole', 'pole', 'pole'],
    ['sites.html', 'mob.sites', 'sites', 'sites'],
    ['compare.html', 'mob.compare', 'compare', 'compare']
  ];

  const BASE = {
    ar: {
      'rail.context': 'CLPS / القطب الجنوبي للقمر', 'rail.live': 'عرض حي', 'rail.notes': 'ملاحظات المشروع',
      'nav.home': 'الرئيسية', 'nav.moon': 'مستكشف القمر', 'nav.pole': 'القطب الجنوبي', 'nav.sites': 'مواقع الهبوط',
      'nav.compare': 'المقارنة', 'nav.sun': 'الشمس والإضاءة', 'nav.earth': 'رؤية الأرض', 'nav.data': 'مركز البيانات', 'nav.about': 'عن المشروع',
      'status.title': 'حالة النظام', 'status.ok': 'كل الوحدات سليمة', 'status.sub': 'آخر مزامنة · بيانات محسوبة',
      'top.link': 'وصلة مدارية', 'top.stream': 'بث بيانات 04', 'top.nominal': 'سليم', 'top.search': 'ابحث عن موقع هبوط',
      'foot.left': 'LUNA NAVIGATOR / ناسا سبيس آبس 2026', 'foot.right': 'كل رقم يُتتبَّع إلى مصدره · المصادر في مركز البيانات',
      'mob.home': 'الرئيسية', 'mob.moon': 'القمر', 'mob.pole': 'القطب', 'mob.sites': 'المواقع', 'mob.compare': 'المقارنة'
    },
    en: {
      'rail.context': 'CLPS / LUNAR SOUTH POLE', 'rail.live': 'LIVE DEMO', 'rail.notes': 'Project notes',
      'nav.home': 'Mission home', 'nav.moon': 'Moon Explorer', 'nav.pole': 'South Pole', 'nav.sites': 'Landing Sites',
      'nav.compare': 'Compare', 'nav.sun': 'Sun & Illumination', 'nav.earth': 'Earth Visibility', 'nav.data': 'Data Center', 'nav.about': 'About',
      'status.title': 'SYSTEM STATUS', 'status.ok': 'ALL MODULES NOMINAL', 'status.sub': 'Last sync · COMPUTED DATA',
      'top.link': 'ORBITAL LINK', 'top.stream': 'DATA STREAM 04', 'top.nominal': 'NOMINAL', 'top.search': 'Find a landing site',
      'foot.left': 'LUNA NAVIGATOR / NASA SPACE APPS 2026 CONCEPT', 'foot.right': 'Every number traced to its source · Sources in Data Center',
      'mob.home': 'Home', 'mob.moon': 'Explore', 'mob.pole': 'Pole', 'mob.sites': 'Sites', 'mob.compare': 'Compare'
    }
  };

  const qp = new URLSearchParams(location.search);
  let lang = qp.get('lang') || localStorage.getItem('luna.lang') || 'ar';
  const PAGE = window.PAGE || { kicker: 'MISSION HOME', title: 'LUNA NAVIGATOR', active: 'home' };
  const EXTRA = window.PAGE_I18N || { ar: {}, en: {} };

  const dict = () => Object.assign({}, BASE[lang], EXTRA[lang] || {});

  function rail() {
    return `<div class="brand-lockup">
      <div class="brand-glyph"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="12" r="9"></circle><path d="M4.5 15.5c4-1.5 9.5-2 15-1"></path></svg></div>
      <div class="brand-wordmark">LUNA<span>NAVIGATOR</span></div></div>
    <div class="rail-context"><span class="context-dot"></span><span data-i="rail.context"></span><span class="context-status" data-i="rail.live"></span></div>
    <nav class="primary-nav">${NAV.map(([id, href, key, ico]) =>
      `<a class="rail-link${id === PAGE.active ? ' active' : ''}" href="${href}"><span class="nav-ico">${ICON[ico]}</span><span class="nav-txt" data-i="${key}"></span>${id === PAGE.active ? '<i class="nav-active-line"></i>' : ''}</a>`).join('')}
    </nav>
    <div class="rail-bottom">
      <div class="rail-status"><div class="eyebrow" data-i="status.title"></div>
        <div><span class="live-dot"></span><span data-i="status.ok"></span></div>
        <div class="status-sub" data-i="status.sub"></div></div>
      <a class="rail-settings" href="about.html" data-i="rail.notes"></a>
    </div>`;
  }

  function topbar() {
    return `<div class="topbar-left">
        <button class="menu-button icon-button" aria-label="menu"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 7h16M4 12h16M4 17h16"></path></svg></button>
        <div><div class="topbar-kicker">${lang === 'ar' ? PAGE.kicker_ar : PAGE.kicker}</div>
          <div class="topbar-title">${lang === 'ar' ? PAGE.title_ar : PAGE.title}</div></div></div>
      <div class="topbar-right">
        <div class="topbar-telemetry"><span data-i="top.link"></span><span data-i="top.stream"></span>
          <span class="cyan-text"><span class="live-dot"></span><span data-i="top.nominal"></span></span></div>
        <button class="lang-toggle" id="langBtn" dir="ltr"></button>
        <a class="topbar-search" href="sites.html">
          <svg class="search-ico" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="6.5"></circle><path d="M16 16l4.5 4.5"></path></svg>
          <span data-i="top.search"></span><kbd>⌘ K</kbd></a>
      </div>`;
  }

  function footer() {
    return `<span><span class="signal-bracket">[</span><span data-i="foot.left"></span><span class="signal-bracket">]</span></span>
      <span data-i="foot.right"></span>`;
  }

  function mobilenav() {
    return MOB.map(([href, key, ico, id]) =>
      `<a href="${href}" class="${id === PAGE.active ? 'active' : ''}">${ICON[ico]}<span class="mob-txt" data-i="${key}"></span></a>`).join('');
  }

  function apply() {
    const d = dict();
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    const tb = document.getElementById('topbar');
    if (tb) tb.innerHTML = topbar();
    document.querySelectorAll('[data-i]').forEach(n => { if (d[n.dataset.i]) n.textContent = d[n.dataset.i]; });
    const lb = document.getElementById('langBtn');
    if (lb) {
      lb.innerHTML = lang === 'ar' ? '<b>AR</b><span>/</span><span>EN</span>' : '<span>AR</span><span>/</span><b>EN</b>';
      lb.onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; localStorage.setItem('luna.lang', lang); apply(); document.dispatchEvent(new CustomEvent('langchange', { detail: lang })); };
    }
    if (typeof window.onLang === 'function') window.onLang(lang);
  }

  function build() {
    const r = document.getElementById('rail'); if (r) r.innerHTML = rail();
    const t = document.getElementById('topbar'); if (t) t.innerHTML = topbar();
    const f = document.getElementById('footer'); if (f) f.innerHTML = footer();
    const m = document.getElementById('mobilenav'); if (m) m.innerHTML = mobilenav();
    const btn = document.querySelector('.menu-button');
    document.addEventListener('click', e => {
      const railEl = document.querySelector('.side-rail');
      if (e.target.closest('.menu-button')) { railEl.classList.toggle('open'); return; }
      if (e.target.closest('.side-rail a') || e.target.closest('.main-stage')) railEl.classList.remove('open');
      if (e.target.closest('.side-rail') && e.target.closest('a')) document.querySelector('.side-rail').classList.remove('open');
    });
    apply();
  }

  window.LUNA = { dict: dict, get lang() { return lang; }, apply };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
