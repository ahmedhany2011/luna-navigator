/* LUNA NAVIGATOR — shared shell: sidebar, topbar, mobile tab bar */
(function(){
  var PAGE = (document.body.getAttribute('data-page') || 'home');
  var ICONS = {
    home:'<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3"/>',
    bars:'<path d="M4 19V11M9.5 19V5M15 19v-6M20.5 19V8"/>',
    cal:'<rect x="3.5" y="5.5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    cube:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
    list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    pin:'<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.2"/>'
  };
  function ico(k){ return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[k]||'') + '</svg>'; }

  var SITES = [
    { p:'site01', href:'site-01.html', cls:'s1',  ar:'حرف الوصل',            en:'Connecting Ridge' },
    { p:'site07', href:'site-07.html', cls:'s7',  ar:'قمّة قرب شاكليتون',   en:'Peak near Shackleton' },
    { p:'site23', href:'site-23.html', cls:'s23', ar:'كتلة مالابير',        en:'Malapert Massif' }
  ];
  var MAIN = [
    { p:'home',    href:'index.html',   ico:'home', ar:'الرئيسية',        en:'Mission home' },
    { p:'compare', href:'index.html#compare', ico:'bars', ar:'المقارنة والترتيب', en:'Compare & rank' },
    { p:'mission', href:'mission.html', ico:'cal',  ar:'تواريخ المهمة',    en:'Mission dates' },
    { p:'surface', href:'surface.html', ico:'cube', ar:'التضاريس 3D',      en:'Terrain 3D' },
    { p:'method',  href:'method.html',  ico:'list', ar:'المنهجية والبيانات', en:'Method & data' }
  ];

  var side = '';
  side += '<a class="brand" href="index.html"><span class="mark"></span><span class="bt"><b>LUNA NAVIGATOR</b><i>EXPLORE · ANALYZE · DECIDE</i></span></a>';
  side += '<div class="sysline"><i></i>CLPS / LUNAR SOUTH POLE<br>LIVE DEMO · v2 BILINGUAL</div>';
  side += '<nav class="side">';
  side += '<div class="grp" data-t-ar="المنصة" data-t-en="PLATFORM">المنصة</div>';
  MAIN.forEach(function(m){
    side += '<a href="'+m.href+'" class="'+(PAGE===m.p?'on':'')+'">'+ico(m.ico)+
            '<span data-t-ar="'+m.ar+'" data-t-en="'+m.en+'">'+m.ar+'</span></a>';
  });
  side += '<div class="grp" data-t-ar="المواقع الثلاثة" data-t-en="THE THREE SITES">المواقع الثلاثة</div>';
  SITES.forEach(function(s){
    side += '<a href="'+s.href+'" class="'+(PAGE===s.p?'on':'')+'">'+ico('pin')+
            '<span><span class="dot '+s.cls+'"></span><span data-t-ar="'+s.ar+'" data-t-en="'+s.en+'">'+s.ar+'</span></span></a>';
  });
  side += '</nav>';
  side += '<div class="side-foot"><b data-t-ar="المصادر" data-t-en="SOURCES">المصادر</b>' +
          '<span data-t-ar="LOLA 5 m DEM · LOLA illumination · JPL Horizons · NASA 2022 candidate regions" ' +
          'data-t-en="LOLA 5 m DEM · LOLA illumination · JPL Horizons · NASA 2022 candidate regions">' +
          'LOLA 5 m DEM · LOLA illumination · JPL Horizons · NASA 2022 candidate regions</span></div>';

  var CRUMB = { home:'CLPS / SOUTH POLE', compare:'MISSION HOME / COMPARE', mission:'MISSION / DATES',
                surface:'MISSION / TERRAIN 3D', method:'MISSION / METHOD',
                site01:'SITES / 01', site07:'SITES / 07', site23:'SITES / 23' };
  var TITLE = {};
  MAIN.forEach(function(m){ TITLE[m.p] = m; });
  SITES.forEach(function(s){ TITLE[s.p] = s; });
  var cur = TITLE[PAGE] || MAIN[0];

  var top = '';
  top += '<button class="menu-btn" id="menuBtn" aria-label="menu"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>';
  top += '<div class="crumb">' + (CRUMB[PAGE]||'MISSION HOME') +
         '<b data-t-ar="'+cur.ar+'" data-t-en="'+cur.en+'">'+cur.ar+'</b></div>';
  top += '<div class="topright">' +
         '<span class="stat">DATA STREAM</span>' +
         '<span class="stat">NOMINAL</span>' +
         '<div class="lang"><button data-lang-btn="ar">AR</button><button data-lang-btn="en">EN</button></div>' +
         '</div>';

  var tabs = '';
  [['home','index.html','home'],['compare','index.html#compare','bars'],['mission','mission.html','cal'],
   ['surface','surface.html','cube'],['method','method.html','list']].forEach(function(t){
    var m = MAIN.filter(function(x){ return x.p===t[0]; })[0];
    tabs += '<a href="'+t[1]+'" class="'+(PAGE===t[0]?'on':'')+'">'+ico(t[2])+
            '<span data-t-ar="'+m.ar.split(' ')[0]+'" data-t-en="'+m.en.split(' ')[0]+'">'+m.ar.split(' ')[0]+'</span></a>';
  });

  var shell = document.querySelector('.shell');
  if (shell){
    var sb = document.createElement('aside'); sb.className = 'sidebar'; sb.innerHTML = side;
    shell.insertBefore(sb, shell.firstChild);
    var tb = document.createElement('header'); tb.className = 'topbar'; tb.innerHTML = top;
    var mainEl = shell.querySelector('main');
    shell.insertBefore(tb, mainEl);
    var tbar = document.createElement('nav'); tbar.className = 'tabbar'; tbar.innerHTML = tabs;
    document.body.appendChild(tbar);
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('#menuBtn')) document.body.classList.toggle('nav-open');
    else if (e.target.closest('nav.side a')) document.body.classList.remove('nav-open');
  });
})();
