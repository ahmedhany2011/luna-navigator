/* LUNA NAVIGATOR — bilingual switch (ar / en) */
(function(){
  var KEY = 'luna.lang';
  var LANG = 'ar';
  try { var s = localStorage.getItem(KEY); if (s === 'en' || s === 'ar') LANG = s; } catch(e){}
  try { var q = new URLSearchParams(location.search).get('lang'); if (q === 'en' || q === 'ar') LANG = q; } catch(e){}

  function T(ar, en){ return LANG === 'en' ? en : ar; }
  function pick(el, base){
    var en = el.getAttribute(base + '-en');
    var ar = el.getAttribute(base + '-ar');
    return LANG === 'en' ? (en != null ? en : ar) : (ar != null ? ar : en);
  }
  function apply(){
    var h = document.documentElement;
    h.lang = LANG === 'en' ? 'en' : 'ar';
    h.dir  = LANG === 'en' ? 'ltr' : 'rtl';
    document.querySelectorAll('[data-t-ar]').forEach(function(el){ el.textContent = pick(el,'data-t'); });
    document.querySelectorAll('[data-th-ar]').forEach(function(el){ el.innerHTML = pick(el,'data-th'); });
    document.querySelectorAll('[data-ph-ar]').forEach(function(el){ el.placeholder = pick(el,'data-ph'); });
    document.querySelectorAll('[data-lang-btn]').forEach(function(b){
      b.classList.toggle('on', b.getAttribute('data-lang-btn') === LANG);
    });
    var t = document.body && document.body.getAttribute('data-title-' + LANG);
    if (t) document.title = t;
    document.dispatchEvent(new CustomEvent('langchange', { detail:{ lang: LANG } }));
  }
  function setLang(l){
    if (l === LANG) return;
    LANG = l;
    try { localStorage.setItem(KEY, l); } catch(e){}
    apply();
  }
  window.LUNA = {
    get lang(){ return LANG; },
    T: T, setLang: setLang, applyLang: apply,
    onLang: function(fn){ document.addEventListener('langchange', function(e){ fn(e.detail.lang); }); }
  };
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-lang-btn]');
    if (b) setLang(b.getAttribute('data-lang-btn'));
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
})();
