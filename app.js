// LUNA NAVIGATOR — المقارنة والترتيب
const SITE_COLOR = { Site01: '#1f6feb', Site07: '#2e9e4f', Site23: '#c2740a' };
const SITE_PAGE = { Site01: 'site-01.html', Site07: 'site-07.html', Site23: 'site-23.html' };
const pct = (x, d = 1) => (x * 100).toFixed(d) + '%';
const num = (x, d = 1) => Number(x).toFixed(d);

let DATA = null;

fetch('data.json').then(r => r.json()).then(d => { DATA = d; init(); })
  .catch(e => { document.body.insertAdjacentHTML('afterbegin',
    '<p style="padding:20px;color:#b3261e">تعذّر تحميل data.json. شغّل الصفحة عبر سيرفر محلي أو من GitHub Pages.</p>'); });

function init() {
  renderTable();
  renderScores([1 / 3, 1 / 3, 1 / 3]);
  renderTriangle([1 / 3, 1 / 3, 1 / 3]);
  renderShares();
  renderFlips();
  renderDates();
  document.getElementById('npts').textContent = DATA.sensitivity.points.toLocaleString('en-US');
  wireSliders();
}

/* ---------------------------------------------------------------- table */
function renderTable() {
  const S = DATA.sites;
  const cols = [
    { k: 'slope_mean', t: 'متوسط الميل', d: 1, suf: '°', low: true },
    { k: 'slope_median', t: 'وسيط الميل', d: 1, suf: '°', low: true },
    { k: 'slope_max', t: 'أقصى ميل', d: 1, suf: '°', low: true },
    { k: 'pct_under_10', t: 'مساحة أقل من 10°', d: 1, suf: '%', high: true },
    { k: 'pct_under_15', t: 'مساحة أقل من 15°', d: 1, suf: '%', high: true },
    { k: 'illum_mean', t: 'متوسط الإضاءة', d: 1, suf: '%', high: true, scale: 100 },
    { k: 'earth_mean', t: 'متوسط رؤية الأرض', d: 1, suf: '%', high: true, scale: 100 },
  ];
  let html = '<table><thead><tr><th>المنطقة</th><th class="num">المركز</th>' +
    cols.map(c => `<th class="num">${c.t}</th>`).join('') + '</tr></thead><tbody>';
  for (const s of S) {
    html += `<tr><td><span class="dot" style="background:${SITE_COLOR[s.key]}"></span><a href="${SITE_PAGE[s.key]}">${s.name_ar}</a><div class="small muted">${s.name}</div></td>`;
    html += `<td class="num small">${num(Math.abs(s.lat), 2)}° ج<br>${num(s.lon, 1)}° ش</td>`;
    for (const c of cols) {
      const vals = S.map(x => x[c.k]);
      const best = c.high ? Math.max(...vals) : Math.min(...vals);
      const v = s[c.k];
      const txt = num(c.scale ? v * c.scale : v, c.d) + c.suf;
      const cls = Math.abs(v - best) < 1e-9 ? 'num best' : 'num';
      html += `<td class="${cls}">${txt}</td>`;
    }
    html += '</tr>';
  }
  html += '</tbody></table>';
  document.getElementById('table').innerHTML = html;
}

/* --------------------------------------------------------------- sliders */
function wireSliders() {
  const ids = ['wt', 'wi', 'wc'];
  ids.forEach((id, idx) => {
    document.getElementById(id).addEventListener('input', () => {
      const v = ids.map(i => +document.getElementById(i).value);
      const cur = v[idx];
      const others = [0, 1, 2].filter(i => i !== idx);
      const rest = 100 - cur;
      const sumO = v[others[0]] + v[others[1]] || 1;
      const a = Math.round(rest * v[others[0]] / sumO);
      const b = rest - a;
      const out = [];
      out[idx] = cur; out[others[0]] = a; out[others[1]] = b;
      ids.forEach((i, k) => {
        document.getElementById(i).value = out[k];
        document.getElementById(i + 'v').textContent = out[k] + '%';
      });
      const w = out.map(x => x / 100);
      renderScores(w); renderTriangle(w);
    });
  });
}

function renderScores(w) {
  const S = DATA.sites;
  const sc = S.map(s => w[0] * s.score.terrain + w[1] * s.score.illum + w[2] * s.score.comm);
  const max = Math.max(...sc);
  let html = '';
  S.forEach((s, i) => {
    const col = SITE_COLOR[s.key];
    html += `<div class="score"><div class="name"><span class="dot" style="background:${col}"></span>${s.name_ar}</div>
      <div class="bar"><i style="width:${(sc[i] * 100).toFixed(1)}%;background:${col}"></i></div>
      <div class="num">${sc[i].toFixed(3)}</div></div>`;
  });
  document.getElementById('scores').innerHTML = html;
  const win = S[sc.indexOf(max)];
  document.getElementById('winnerBox').innerHTML =
    `<span class="winner"><span class="dot" style="background:${SITE_COLOR[win.key]}"></span>الفائز الآن: ${win.name_ar}</span>`;
}

/* -------------------------------------------------------------- triangle */
const TV = { T: [200, 30], I: [366, 300], C: [34, 300] };
function bary(w) {
  const x = w[0] * TV.T[0] + w[1] * TV.I[0] + w[2] * TV.C[0];
  const y = w[0] * TV.T[1] + w[1] * TV.I[1] + w[2] * TV.C[1];
  return [x, y];
}
function renderTriangle(w) {
  const svg = document.getElementById('tri');
  let out = `<polygon points="${TV.T} ${TV.I} ${TV.C}" fill="#fbfbf8" stroke="#d9d8d1" stroke-width="1.5"/>`;
  for (const g of DATA.sensitivity.grid) {
    const [x, y] = bary(g.w);
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="${SITE_COLOR[g.wins]}" opacity="0.78"/>`;
  }
  out += `<polygon points="${TV.T} ${TV.I} ${TV.C}" fill="none" stroke="#0d1b34" stroke-width="1.6"/>`;
  const [mx, my] = bary(w);
  out += `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="7" fill="#fff" stroke="#0d1b34" stroke-width="2.5"/>`;
  svg.innerHTML = out;

  const names = { Site01: 'حرف الوصل', Site07: 'قمّة قرب شاكليتون', Site23: 'كتلة مالابير' };
  document.getElementById('triLegend').innerHTML = DATA.sites.map(s =>
    `<span><span class="dot" style="background:${SITE_COLOR[s.key]}"></span>${names[s.key]}</span>`).join('') +
    '<span><span class="dot" style="background:#fff;border:2px solid #0d1b34"></span>وزنك الحالي</span>';
}

/* ---------------------------------------------------------------- shares */
function barRow(label, key, val, maxVal) {
  return `<div class="score"><div class="name">${label}</div>
    <div class="bar"><i style="width:${(val / maxVal * 100).toFixed(1)}%;background:${SITE_COLOR[key]}"></i></div>
    <div class="num">${pct(val, 1)}</div></div>`;
}
function renderShares() {
  const s = DATA.sensitivity;
  const names = { Site01: 'حرف الوصل', Site07: 'قمّة قرب شاكليتون', Site23: 'كتلة مالابير' };
  const keys = ['Site01', 'Site07', 'Site23'];
  let h = '<p class="small muted" style="margin:0 0 6px">على كل فضاء الأوزان (التضاريس وحدها متغيّرة)</p>';
  for (const k of keys) h += barRow(names[k], k, s.winner_share_weights_only[k], 1);
  h += '<p class="small muted" style="margin:18px 0 6px">الأوزان × 48 تاريخ هبوط</p>';
  for (const k of keys) h += barRow(names[k], k, s.winner_share_weights_x_dates[k], 1);
  h += `<p class="small" style="margin-top:16px">بأوزان متساوية على الأوزان وحدها: <strong>${names[s.default_equal_weights_static_winner]}</strong>.</p>`;
  document.getElementById('shares').innerHTML = h;
}

function renderFlips() {
  const f = DATA.sensitivity.flip_paths;
  const names = { Site01: 'حرف الوصل', Site07: 'قمّة قرب شاكليتون', Site23: 'كتلة مالابير' };
  const rows = [
    ['التضاريس', f.terrain], ['الإضاءة', f.illum], ['الاتصال', f.comm],
  ];
  let h = '<p class="small muted" style="margin:0 0 8px">عند رفع وزن عامل واحد والباقي متساوٍ، يتغيّر الفائز عند:</p><ul class="limits small">';
  for (const [label, arr] of rows) {
    if (!arr || arr.length < 2) { h += `<li>${label}: لا انقلاب في المدى كله.</li>`; continue; }
    const parts = arr.slice(1).map(x => `عند <strong>${(x.w * 100).toFixed(0)}%</strong> يصبح الفائز <strong>${names[x.leader]}</strong>`);
    h += `<li>${label}: ${parts.join('، و')}.</li>`;
  }
  h += '</ul>';
  document.getElementById('flips').innerHTML = h;
}

function renderDates() {
  const s = DATA.sensitivity;
  const names = { Site01: 'حرف الوصل', Site07: 'قمّة قرب شاكليتون', Site23: 'كتلة مالابير' };
  const keys = ['Site01', 'Site07', 'Site23'];
  const tot = Object.values(s.default_equal_weights_dates).reduce((a, b) => a + b, 0);
  let h = `<p class="small muted" style="margin:0 0 6px">بأوزان متساوية، الفائز على كل تاريخ هبوط (${tot} تاريخًا):</p>`;
  for (const k of keys) {
    const n = s.default_equal_weights_dates[k] || 0;
    h += barRow(`${names[k]} <span class="muted small">(${n} تاريخ)</span>`, k, n / tot, 1);
  }
  const pd = s.per_date_equal_weights;
  const dates = Object.keys(pd).sort();
  h += '<p class="small muted" style="margin:16px 0 4px">أول 12 تاريخًا:</p><div class="pill-row">';
  const MO = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  const arDate = x => { const [y, m, dd] = x.split('-'); return `${+dd} ${MO[+m - 1]} ${y}`; };
  for (const d of dates.slice(0, 12)) {
    h += `<span class="pill"><span class="dot" style="background:${SITE_COLOR[pd[d]]}"></span>${arDate(d)} — ${names[pd[d]]}</span>`;
  }
  h += '</div>';
  document.getElementById('dates').innerHTML = h;
}
