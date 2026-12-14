/* LUNA NAVIGATOR v2 — one dynamic site page for the three regions (bilingual) */
const KEY = document.body.getAttribute('data-site');
const COLOR = { Site01:'#4aa3ff', Site07:'#2fd39a', Site23:'#f5a524' };
const L = () => window.LUNA.lang;
const T = (a,e) => window.LUNA.T(a,e);
const n1 = x => Number(x).toFixed(1);
const p1 = x => (x*100).toFixed(1) + '%';
const MO = { ar:['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
             en:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] };

let D = null, S = null, C = null, maxDark = 0, maxOut = 0;

fetch('data.json').then(r => r.json()).then(d => {
  D = d;
  S = d.sites.find(s => s.key === KEY);
  C = d.checks[KEY];
  const win = d.windows.filter(w => w.site === KEY);
  maxDark = Math.max(...win.map(w => w.dark_longest_h));
  maxOut  = Math.max(...win.map(w => w.earth_longest_outage_h));
  render();
  window.LUNA.onLang(render);
}).catch(() => {
  document.getElementById('siteMain').innerHTML =
    '<p style="padding:20px;color:#f26d6d">data.json did not load. Serve the folder over HTTP.</p>';
});

function row(label, val){ return `<tr><td>${label}</td><td class="num">${val}</td></tr>`; }

function render(){
  const lang = L();
  const name = lang === 'en' ? S.name : S.name_ar;
  const shadowCentre = (1 - C.sunlit_fraction_centre_2027_2028) * 100;
  const frame = T(
    'من قائمة ناسا للمناطق المرشّحة لمهمة Artemis III (إعلان 2022) — تُستخدم هنا كتمرين لاختيار موقع هبوط، لا كخطة هبوط.' +
      (KEY === 'Site23' ? ' تحديث 2024 أبقى هذه المنطقة وحدها من الثلاث.' : ''),
    "From NASA's Artemis III candidate landing region list (August 2022 announcement) — used here as a landing-site exercise, not a landing plan." +
      (KEY === 'Site23' ? ' The 2024 update kept this region and dropped the other two.' : ''));

  const pros = {
    Site01: [
      T(`أعلى نقطة إضاءة في كل المنطقة القطبية: ${p1(S.illum_max)}، وهي داخل هذه المنطقة. أي مهمة تبحث عن قمة للطاقة تجدها هنا.`,
        `The highest illumination peak in the whole polar region, ${p1(S.illum_max)}, sits inside this area. Any mission looking for a power peak finds it here.`),
      T(`تضاريس متوسطة: ${n1(S.pct_under_10)}% من المساحة تحت 10° و${n1(S.pct_under_15)}% تحت 15°.`,
        `Moderate terrain: ${n1(S.pct_under_10)}% of the area is under 10° and ${n1(S.pct_under_15)}% under 15°.`),
      T('قريبة من فوهة شاكليتون، أي قريبة من هدف علمي أساسي (مواد قديمة وظلال دائمة).',
        'Close to Shackleton crater, and so close to a prime science target: ancient material and permanent shadow.')
    ],
    Site07: [
      T(`أقل ميلًا بين الثلاث (إشارة فرز لصالحها، وليست إقرارًا بأن الهبوط آمن): أقل متوسط ميل (${n1(S.slope_mean)}°)، و${n1(S.pct_under_15)}% من المساحة تحت 15°، و${n1(S.pct_under_10)}% تحت 10°.`,
        `Gentlest of the three (a screening signal, not a statement that landing is safe): lowest mean slope (${n1(S.slope_mean)}°), ${n1(S.pct_under_15)}% of the area under 15° and ${n1(S.pct_under_10)}% under 10°.`),
      T(`إضاءة جيدة على مستوى المنطقة (${p1(S.illum_mean)})، وفيها قمة تصل إلى ${p1(S.illum_max)}.`,
        `Good region-wide illumination (${p1(S.illum_mean)}), with a peak that reaches ${p1(S.illum_max)}.`),
      T('أقرب المناطق إلى القطب، أي أقصر مسافة إلى الظلال الدائمة والمواد المتطايرة.',
        'The closest of the three to the pole, and so the shortest distance to permanent shadow and volatiles.')
    ],
    Site23: [
      T(`أفضل إضاءة (${p1(S.illum_mean)}) وأفضل رؤية للأرض (${p1(S.earth_mean)}، وتصل إلى ${p1(S.earth_max)} في بعض النقاط) — أفضل منطقة للطاقة والاتصال معًا.`,
        `Best illumination (${p1(S.illum_mean)}) and best Earth visibility (${p1(S.earth_mean)}, reaching ${p1(S.earth_max)} at some points) — the strongest site for power and comms together.`),
      T(`أعلى ارتفاع بين المناطق (${Math.round(S.elev_min)}–${Math.round(S.elev_max)} مترًا)، أي إطلالة أوسع على الأفق.`,
        `The highest ground of the three (${Math.round(S.elev_min)}–${Math.round(S.elev_max)} m), which means a wider view of the horizon.`),
      T(`أقل نسبة ظل دائم داخل المساحة (${n1(S.psr_pct)}%)، فمعظم الأرض تتلقى ضوءًا في وقت ما.`,
        `The smallest permanently shadowed fraction inside the area (${n1(S.psr_pct)}%), so most of the ground receives light at some point.`)
    ]
  };
  const cons = {
    Site01: [
      T(`أقل متوسط إضاءة بين المناطق الثلاث على مستوى المساحة كلها (${p1(S.illum_mean)}).`,
        `Lowest area-wide mean illumination of the three (${p1(S.illum_mean)}).`),
      T(`أقل رؤية للأرض (${p1(S.earth_mean)}): الاتصال المباشر متقطع، وأطول انقطاع يبلغ ${maxOut} ساعة.`,
        `Lowest Earth visibility (${p1(S.earth_mean)}): direct comms are patchy, and the longest outage reaches ${maxOut} hours.`),
      T('أرضيتها أصعب من قمّة قرب شاكليتون: متوسط الميل 12.4° مقابل 10.9°.',
        'Rougher ground than Peak near Shackleton: mean slope 12.4° against 10.9°.')
    ],
    Site07: [
      T(`رؤية الأرض ${p1(S.earth_mean)} فقط، فالاتصال المباشر له نوافذ محدودة، وأطول انقطاع يبلغ ${maxOut} ساعة.`,
        `Earth visibility is only ${p1(S.earth_mean)}, so direct comms have limited windows, and the longest outage reaches ${maxOut} hours.`),
      T(`الظلام يمكن أن يستمر أيامًا: أطول فترة في التواريخ المختبرة تبلغ ${maxDark} ساعة، أي المهمة كلها.`,
        `Darkness can last for days: the longest stretch across the tested dates is ${maxDark} hours, the whole mission.`)
    ],
    Site23: [
      T(`أصعب أرض: متوسط الميل ${n1(S.slope_mean)}°، و${n1(S.pct_under_10)}% فقط من المساحة تحت 10°، وأقصى ميل ${n1(S.slope_max)}°. الهبوط هنا يحتاج دقة عالية جدًا.`,
        `The hardest ground: mean slope ${n1(S.slope_mean)}°, only ${n1(S.pct_under_10)}% of the area under 10°, and a maximum slope of ${n1(S.slope_max)}°. Landing here needs very high precision.`),
      T(`خط الأفق العالي (وسيط ${n1(S.horizon_median)}°) يعني أن الشمس تُحجب كثيرًا رغم أن ارتفاعها أعلى؛ النقطة المركزية نفسها مظللة ${shadowCentre.toFixed(0)}% من الوقت.`,
        `The high horizon (median ${n1(S.horizon_median)}°) means the Sun is blocked often even though it climbs higher; the centre point itself is in shadow ${shadowCentre.toFixed(0)}% of the time.`)
    ]
  };

  const lat = Math.abs(S.lat).toFixed(2), lon = S.lon.toFixed(1);
  const html = `
  <div class="eyebrow"><i></i><span>SITES / ${KEY.slice(4)}</span></div>
  <h1><span class="dot" style="background:${COLOR[KEY]};width:12px;height:12px"></span>${name}</h1>
  <p class="muted" style="margin-top:4px">${S.name} · ${T('المركز','Centre')} ${lat}° ${T('جنوبًا','S')}، ${lon}° ${T('شرقًا','E')} · ${T('المساحة: مربع 15×15 كم','Area: 15×15 km square')}</p>
  <p class="small muted">${frame}</p>
  <p style="margin:16px 0"><a class="btn btn-p" href="surface.html?site=${KEY}">${T('شوف المنطقة ثلاثية الأبعاد','EXPLORE THIS SITE IN 3D')} →</a></p>

  <div class="grid3">
    <div class="panel"><div class="kpi">${n1(S.slope_mean)}°<small>${T('متوسط الميل','MEAN SLOPE')}</small></div></div>
    <div class="panel"><div class="kpi">${p1(S.illum_mean)}<small>${T('متوسط الإضاءة','MEAN ILLUMINATION')}</small></div></div>
    <div class="panel"><div class="kpi">${p1(S.earth_mean)}<small>${T('متوسط رؤية الأرض','MEAN EARTH VISIBILITY')}</small></div></div>
  </div>

  <div class="grid2" style="margin-top:16px">
    <div class="panel">
      <h3>${T('التضاريس','Terrain')}</h3>
      <div class="tbl-wrap" style="border:0"><table>
        ${row(T('متوسط الميل','Mean slope'), n1(S.slope_mean)+'°')}
        ${row(T('وسيط الميل','Median slope'), n1(S.slope_median)+'°')}
        ${row(T('أقصى ميل','Max slope'), n1(S.slope_max)+'°')}
        ${row(T('مساحة أقل من 10°','Area under 10°'), n1(S.pct_under_10)+'%')}
        ${row(T('مساحة أقل من 15°','Area under 15°'), n1(S.pct_under_15)+'%')}
        ${row(T('مدى الارتفاع','Elevation range'), Math.round(S.elev_min)+' – '+Math.round(S.elev_max)+' '+T('م','m'))}
        ${row(T('وسيط خط الأفق','Median horizon'), n1(S.horizon_median)+'°')}
      </table></div>
      <p class="small muted">${T('من خريطة الميل المنشورة بدقة 5 متر/بكسل (Barker et al. 2021).','From the published 5 m/pixel slope map (Barker et al. 2021).')}</p>
    </div>
    <div class="panel">
      <h3>${T('الإضاءة والاتصال','Illumination and comms')}</h3>
      <div class="tbl-wrap" style="border:0"><table>
        ${row(T('متوسط الإضاءة (2009–2013، 60 م)','Mean illumination (2009–2013, 60 m)'), p1(S.illum_mean))}
        ${row(T('أعلى إضاءة في المساحة','Peak illumination in the area'), p1(S.illum_max))}
        ${row(T('متوسط رؤية الأرض (2009–2013)','Mean Earth visibility (2009–2013)'), p1(S.earth_mean))}
        ${row(T('أعلى رؤية للأرض في المساحة','Peak Earth visibility in the area'), p1(S.earth_max))}
        ${row(T('نسبة الظل الدائم','Permanently shadowed fraction'), n1(S.psr_pct)+'%')}
        ${row(T('إضاءة محسوبة 2027–2028 (تسع نقاط)','Computed illumination 2027–2028 (nine points)'), p1(C.sunlit_fraction_region_2027_2028))}
        ${row(T('رؤية الأرض محسوبة 2027–2028','Computed Earth visibility 2027–2028'), p1(C.earth_visible_fraction_region_2027_2028))}
      </table></div>
      <p class="small muted">${T('الخرائط المنشورة بدقة 60 متر/بكسل. الأرقام المحسوبة 2027–2028 من Horizons مع خط الأفق المحلي.','Published maps at 60 m/pixel. The 2027–2028 figures are computed from Horizons against the local horizon.')}</p>
    </div>
  </div>

  <div class="grid2" style="margin-top:16px">
    <div class="panel">
      <h3 style="color:#2fd39a">${T('نقاط القوة','Strengths')}</h3>
      <ul>${pros[KEY].map(x => `<li>${x}</li>`).join('')}</ul>
    </div>
    <div class="panel">
      <h3 style="color:#f5a524">${T('الحدود','Limits')}</h3>
      <ul>${cons[KEY].map(x => `<li>${x}</li>`).join('')}</ul>
    </div>
  </div>

  <p style="margin-top:22px"><a href="index.html#compare">← ${T('المقارنة الكاملة والترتيب','Full comparison and ranking')}</a> · <a href="mission.html">${T('اختبر تاريخ مهمة','Test a mission date')} →</a></p>

  <footer class="sitefoot">${T('كل الأرقام من بيانات LOLA وJPL Horizons، والسكربتات مرفقة مع المشروع.','Every number comes from LOLA data and JPL Horizons, with the scripts included.')}</footer>`;

  document.getElementById('siteMain').innerHTML = html;
  document.body.setAttribute('data-title-' + lang,
    `LUNA NAVIGATOR — ${name}`);
}
