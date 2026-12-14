/* LUNA NAVIGATOR v2 — comparison, ranking, sensitivity (bilingual) */
const SITE_COLOR = { Site01:'#4aa3ff', Site07:'#2fd39a', Site23:'#f5a524' };
const SITE_PAGE  = { Site01:'site-01.html', Site07:'site-07.html', Site23:'site-23.html' };
const NAMES = {
  ar:{ Site01:'حرف الوصل', Site07:'قمّة قرب شاكليتون', Site23:'كتلة مالابير' },
  en:{ Site01:'Connecting Ridge', Site07:'Peak near Shackleton', Site23:'Malapert Massif' }
};
const MO = {
  ar:['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
  en:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
};
const L = () => window.LUNA.lang;
const T = (a,e) => window.LUNA.T(a,e);
const nm = k => NAMES[L()][k];
const pct = (x,d=1) => (x*100).toFixed(d) + '%';
const num = (x,d=1) => Number(x).toFixed(d);
const dstr = x => { const [y,m,dd]=x.split('-'); return `${+dd} ${MO[L()][+m-1]} ${y}`; };

let DATA = null, W = [1/3,1/3,1/3];

fetch('data.json').then(r => r.json()).then(d => { DATA = d; init(); })
  .catch(() => { document.body.insertAdjacentHTML('afterbegin',
    '<p style="padding:20px;color:#f26d6d">data.json did not load. Serve the folder over HTTP (GitHub Pages or python3 -m http.server).</p>'); });

function init(){
  wireSliders();
  document.getElementById('npts').textContent = DATA.sensitivity.points.toLocaleString('en-US');
  renderAll();
  window.LUNA.onLang(() => renderAll());
}
function renderAll(){ renderTable(); renderScores(W); renderTriangle(W); renderShares(); renderFlips(); renderDates(); }

/* ------------------------------------------------------------------ table */
function renderTable(){
  const S = DATA.sites;
  const cols = [
    { k:'slope_mean',   ar:'الميل المتوسط',      en:'Mean slope',      d:1, suf:'°', low:true },
    { k:'slope_median', ar:'وسيط الميل',         en:'Median slope',    d:1, suf:'°', low:true },
    { k:'slope_max',    ar:'أقصى ميل',           en:'Max slope',       d:1, suf:'°', low:true },
    { k:'pct_under_10', ar:'أقل من 10°',         en:'Area < 10%',      d:1, suf:'%', high:true },
    { k:'pct_under_15', ar:'أقل من 15°',         en:'Area < 15%',      d:1, suf:'%', high:true },
    { k:'illum_mean',   ar:'الإضاءة',            en:'Illumination',    d:1, suf:'%', high:true, scale:100 },
    { k:'earth_mean',   ar:'رؤية الأرض',         en:'Earth view',      d:1, suf:'%', high:true, scale:100 }
  ];
  let h = '<div class="tbl-wrap"><table><thead><tr><th>'+T('المنطقة','Site')+'</th><th class="num">'+T('المركز','Centre')+'</th>' +
    cols.map(c => `<th class="num">${T(c.ar,c.en)}</th>`).join('') + '</tr></thead><tbody>';
  for (const s of S){
    h += `<tr><td><span class="dot" style="background:${SITE_COLOR[s.key]}"></span><a href="${SITE_PAGE[s.key]}">${nm(s.key)}</a>` +
         `<div class="small muted" style="font-size:11px">${s.name}</div></td>`;
    h += `<td class="num" style="font-size:11.5px" dir="ltr">${num(Math.abs(s.lat),2)}°S · ${num(s.lon,1)}°E</td>`;
    for (const c of cols){
      const vals = S.map(x => x[c.k]);
      const best = c.high ? Math.max(...vals) : Math.min(...vals);
      const v = s[c.k];
      const txt = num(c.scale ? v*c.scale : v, c.d) + c.suf;
      h += `<td class="num ${Math.abs(v-best)<1e-9?'best':''}">${txt}</td>`;
    }
    h += '</tr>';
  }
  h += '</tbody></table></div>';
  document.getElementById('table').innerHTML = h;
}

/* ---------------------------------------------------------------- sliders */
function wireSliders(){
  const ids = ['wt','wi','wc'];
  ids.forEach((id, idx) => {
    document.getElementById(id).addEventListener('input', () => {
      const v = ids.map(i => +document.getElementById(i).value);
      const cur = v[idx], others = [0,1,2].filter(i => i !== idx), rest = 100 - cur;
      const sumO = v[others[0]] + v[others[1]] || 1;
      const a = Math.round(rest * v[others[0]] / sumO), b = rest - a;
      const out = []; out[idx] = cur; out[others[0]] = a; out[others[1]] = b;
      ids.forEach((i,k) => {
        document.getElementById(i).value = out[k];
        document.getElementById(i+'v').textContent = out[k] + '%';
      });
      W = out.map(x => x/100);
      renderScores(W); renderTriangle(W);
    });
  });
}

function renderScores(w){
  const S = DATA.sites;
  const sc = S.map(s => w[0]*s.score.terrain + w[1]*s.score.illum + w[2]*s.score.comm);
  const max = Math.max(...sc);
  let h = '';
  S.forEach((s,i) => {
    h += `<div class="score"><div class="name"><span class="dot" style="background:${SITE_COLOR[s.key]}"></span>${nm(s.key)}</div>
      <div class="bar"><i style="width:${(sc[i]*100).toFixed(1)}%;background:${SITE_COLOR[s.key]}"></i></div>
      <div class="num">${sc[i].toFixed(3)}</div></div>`;
  });
  document.getElementById('scores').innerHTML = h;
  const win = S[sc.indexOf(max)];
  document.getElementById('winnerBox').innerHTML =
    `<span class="winner"><span class="dot" style="background:${SITE_COLOR[win.key]}"></span>${T('الفائز الآن:','Winner now:')} <b>${nm(win.key)}</b></span>`;
}

/* --------------------------------------------------------------- triangle */
const TV = { T:[200,30], I:[366,300], C:[34,300] };
const bary = w => [ w[0]*TV.T[0] + w[1]*TV.I[0] + w[2]*TV.C[0], w[0]*TV.T[1] + w[1]*TV.I[1] + w[2]*TV.C[1] ];

function renderTriangle(w){
  const svg = document.getElementById('tri');
  let out = `<polygon points="${TV.T} ${TV.I} ${TV.C}" fill="#070d14" stroke="#1f2e3e" stroke-width="1.5"/>`;
  for (const g of DATA.sensitivity.grid){
    const [x,y] = bary(g.w);
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="${SITE_COLOR[g.wins]}" opacity="0.8"/>`;
  }
  out += `<polygon points="${TV.T} ${TV.I} ${TV.C}" fill="none" stroke="#2a3c4f" stroke-width="1.4"/>`;
  const [mx,my] = bary(w);
  out += `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="7" fill="#04121b" stroke="#38bdf8" stroke-width="2.5"/>`;
  svg.innerHTML = out;
  document.getElementById('triLegend').innerHTML = DATA.sites.map(s =>
    `<span><span class="dot" style="background:${SITE_COLOR[s.key]}"></span>${nm(s.key)}</span>`).join('') +
    `<span><span class="dot" style="background:#04121b;border:2px solid #38bdf8"></span>${T('وزنك الحالي','Your weights')}</span>`;
}

/* ----------------------------------------------------------------- shares */
const barRow = (label, key, val, maxVal) =>
  `<div class="score"><div class="name">${label}</div>
   <div class="bar"><i style="width:${(val/maxVal*100).toFixed(1)}%;background:${SITE_COLOR[key]}"></i></div>
   <div class="num">${pct(val,1)}</div></div>`;

function renderShares(){
  const s = DATA.sensitivity, keys = ['Site01','Site07','Site23'];
  let h = `<p class="small muted" style="margin:0 0 6px">${T('على كل فضاء الأوزان (التضاريس وحدها متغيّرة)','Across the whole weight space (terrain only varying)')}</p>`;
  for (const k of keys) h += barRow(nm(k), k, s.winner_share_weights_only[k], 1);
  h += `<p class="small muted" style="margin:18px 0 6px">${T('الأوزان × 48 تاريخ هبوط','Weights × 48 landing dates')}</p>`;
  for (const k of keys) h += barRow(nm(k), k, s.winner_share_weights_x_dates[k], 1);
  h += `<p class="small" style="margin-top:16px">${T('بأوزان متساوية على الأوزان وحدها:','With equal weights over weights only:')} <strong>${nm(s.default_equal_weights_static_winner)}</strong>.</p>`;
  document.getElementById('shares').innerHTML = h;
}

function renderFlips(){
  const f = DATA.sensitivity.flip_paths;
  const rows = [[T('التضاريس','Terrain'), f.terrain], [T('الإضاءة','Illumination'), f.illum], [T('الاتصال','Comms'), f.comm]];
  let h = `<p class="small muted" style="margin:0 0 8px">${T('عند رفع وزن عامل واحد والباقي متساوٍ، يتغيّر الفائز عند:','Raising one factor while the others stay equal flips the winner at:')}</p><ul class="small">`;
  for (const [label, arr] of rows){
    if (!arr || arr.length < 2){ h += `<li>${label}: ${T('لا انقلاب في المدى كله.','no flip across the whole range.')}</li>`; continue; }
    const parts = arr.slice(1).map(x => T(`عند <strong>${(x.w*100).toFixed(0)}%</strong> يصبح الفائز <strong>${nm(x.leader)}</strong>`,
                                            `at <strong>${(x.w*100).toFixed(0)}%</strong> the winner becomes <strong>${nm(x.leader)}</strong>`));
    h += `<li>${label}: ${parts.join(T('، و','; and '))}.</li>`;
  }
  h += '</ul>';
  document.getElementById('flips').innerHTML = h;
}

function renderDates(){
  const s = DATA.sensitivity, keys = ['Site01','Site07','Site23'];
  const tot = Object.values(s.default_equal_weights_dates).reduce((a,b) => a+b, 0);
  let h = `<p class="small muted" style="margin:0 0 6px">${T(`بأوزان متساوية، الفائز على كل تاريخ هبوط (${tot} تاريخًا):`, `With equal weights, the winner on each landing date (${tot} dates):`)}</p>`;
  for (const k of keys){
    const n = s.default_equal_weights_dates[k] || 0;
    h += barRow(`${nm(k)} <span class="muted small">(${n} ${T('تاريخ','dates')})</span>`, k, n/tot, 1);
  }
  const pd = s.per_date_equal_weights, dates = Object.keys(pd).sort();
  h += `<p class="small muted" style="margin:16px 0 4px">${T('أول 12 تاريخًا:','First 12 dates:')}</p><div class="pill-row">`;
  for (const d of dates.slice(0,12))
    h += `<span class="pill"><span class="dot" style="background:${SITE_COLOR[pd[d]]}"></span>${dstr(d)} — ${nm(pd[d])}</span>`;
  h += '</div>';
  document.getElementById('dates').innerHTML = h;
}
