// LUNA NAVIGATOR — تاريخ المهمة
const SITE_COLOR = { Site01: '#1f6feb', Site07: '#2e9e4f', Site23: '#c2740a' };
const NAMES = { Site01: 'حرف الوصل', Site07: 'قمّة قرب شاكليتون', Site23: 'كتلة مالابير' };
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const pct = (x, d = 0) => (x * 100).toFixed(d) + '%';
const num = (x, d = 1) => Number(x).toFixed(d);

let DATA = null, BY = {}, DATE = null;

fetch('data.json').then(r => r.json()).then(d => {
  DATA = d;
  for (const w of d.windows) { (BY[w.date] = BY[w.date] || {})[w.site] = w; }
  const dates = Object.keys(BY).sort();
  DATE = dates[0];
  const sel = document.getElementById('dateSel');
  sel.innerHTML = dates.map(x => {
    const [y, m, dd] = x.split('-');
    return `<option value="${x}">${+dd} ${MONTHS[+m - 1]} ${y}</option>`;
  }).join('');
  sel.value = DATE;
  sel.addEventListener('change', () => { DATE = sel.value; render(); });
  render();
});

function render() {
  renderRank();
  renderCards();
  readiness();
}

function renderRank() {
  const per = BY[DATE];
  const keys = Object.keys(per);
  const il = norm(keys.map(k => per[k].sunlit_frac));
  const cm = norm(keys.map(k => per[k].earth_frac));
  const tr = keys.map(k => DATA.sites.find(s => s.key === k).score.terrain);
  const sc = keys.map((k, i) => (tr[i] + il[i] + cm[i]) / 3);
  const best = Math.max(...sc);
  const win = keys[sc.indexOf(best)];
  let h = `<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
    <span class="winner"><span class="dot" style="background:${SITE_COLOR[win]}"></span>الأفضل في هذا التاريخ: ${NAMES[win]}</span>
    <span class="muted small">بأوزان متساوية (التضاريس، الطاقة، الاتصال) — التاريخ: ${DATE}</span></div>`;
  h += '<div style="margin-top:14px">';
  keys.forEach((k, i) => {
    h += `<div class="score"><div class="name"><span class="dot" style="background:${SITE_COLOR[k]}"></span>${NAMES[k]}</div>
      <div class="bar"><i style="width:${(sc[i] * 100).toFixed(1)}%;background:${SITE_COLOR[k]}"></i></div>
      <div class="num">${sc[i].toFixed(3)}</div></div>`;
  });
  h += '</div>';
  document.getElementById('rankBox').innerHTML = h;
}

function norm(a) {
  const lo = Math.min(...a), hi = Math.max(...a);
  if (hi - lo < 1e-9) return a.map(() => 0.5);
  return a.map(v => (v - lo) / (hi - lo));
}

function renderCards() {
  const keys = ['Site01', 'Site07', 'Site23'];
  let html = '';
  for (const k of keys) {
    const w = BY[DATE][k];
    const c = DATA.checks[k];
    html += `<div class="card" style="display:grid;grid-template-columns:1.35fr 1fr;gap:22px;align-items:start">
      <div>
        <h3 style="margin-top:0"><span class="dot" style="background:${SITE_COLOR[k]}"></span>${NAMES[k]}</h3>
        <div class="small muted" style="margin-bottom:8px">ارتفاع الشمس والأرض مقابل خط الأفق المحلي. الشريط السفلي = نسبة النقاط المضاءة أو المرئية.</div>
        ${chart(w, 'sun_el_3h', 'sun_vis_3h', '#d97a06', 'الشمس')}
        ${chart(w, 'earth_el_3h', 'earth_vis_3h', '#1f6feb', 'الأرض')}
      </div>
      <div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
          <div><div class="kpi">${pct(w.sunlit_frac)}<small>وقت مضاء</small></div></div>
          <div><div class="kpi">${w.dark_longest_h}<small>أطول ظلام (ساعة)</small></div></div>
          <div><div class="kpi">${pct(w.earth_frac)}<small>رؤية الأرض</small></div></div>
          <div><div class="kpi">${w.earth_longest_outage_h}<small>أطول انقطاع (ساعة)</small></div></div>
        </div>
        <p class="small muted" style="margin-top:14px;line-height:1.9">
          متوسط ارتفاع الشمس ${num(w.sun_mean_el, 2)}°<br>
          متوسط ارتفاع الأرض ${num(w.earth_mean_el, 2)}°<br>
          وسيط خط الأفق ${num(c.horizon_median_deg, 2)}°
        </p>
      </div>
    </div>`;
  }
  document.getElementById('siteCards').innerHTML = html;
}

/* SVG chart: elevation curve against the horizon band, plus a visibility strip */
function chart(w, key, visKey, color, label) {
  const W = 560, H = 210, L = 44, R = 12, T = 14, B = 34, STRIP = 10;
  const ys = [-12, 12];
  const series = w[key], vis = w[visKey];
  const n = series.length;
  const X = i => L + (W - L - R) * i / (n - 1);
  const Y = v => T + (H - T - B) * (ys[1] - Math.max(ys[0], Math.min(ys[1], v))) / (ys[1] - ys[0]);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="ارتفاع ${label}">`;
  // horizon band
  let up = [], dn = [];
  for (let i = 0; i < n; i++) up.push(`${X(i).toFixed(1)},${Y(w.hor_hi_3h[i]).toFixed(1)}`);
  for (let i = n - 1; i >= 0; i--) dn.push(`${X(i).toFixed(1)},${Y(w.hor_lo_3h[i]).toFixed(1)}`);
  s += `<polygon points="${up.concat(dn).join(' ')}" fill="#dcdcd5" opacity="0.55"/>`;
  let hiPts = [], loPts = [], midPts = [];
  for (let i = 0; i < n; i++) {
    hiPts.push(`${X(i).toFixed(1)},${Y(w.hor_hi_3h[i]).toFixed(1)}`);
    loPts.push(`${X(i).toFixed(1)},${Y(w.hor_lo_3h[i]).toFixed(1)}`);
    midPts.push(`${X(i).toFixed(1)},${Y(w.hor_mid_3h[i]).toFixed(1)}`);
  }
  s += `<polyline points="${hiPts.join(' ')}" fill="none" stroke="#b9b9b0" stroke-width="1"/>`;
  s += `<polyline points="${loPts.join(' ')}" fill="none" stroke="#b9b9b0" stroke-width="1"/>`;
  s += `<polyline points="${midPts.join(' ')}" fill="none" stroke="#7d7d74" stroke-width="1.4" stroke-dasharray="5 3"/>`;
  s += `<line x1="${L}" y1="${Y(0)}" x2="${W - R}" y2="${Y(0)}" stroke="#c9c9c1" stroke-width="1"/>`;
  for (const v of [-10, -5, 0, 5, 10]) {
    s += `<text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="11.5" fill="#6a6f78" direction="ltr">${v > 0 ? '+' : (v < 0 ? '\u2212' : '')}${Math.abs(v)}°</text>`;
  }
  for (let hh = 0; hh <= 144; hh += 24) {
    const i = Math.min(n - 1, Math.round(hh / 3));
    s += `<text x="${X(i)}" y="${H - STRIP - 8}" text-anchor="middle" font-size="11" fill="#6a6f78" direction="ltr">${hh}</text>`;
  }

  // elevation curve
  let pts = [];
  for (let i = 0; i < n; i++) pts.push(`${X(i).toFixed(1)},${Y(series[i]).toFixed(1)}`);
  s += `<polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="2.4"/>`;
  // visibility strip
  const y0 = H - STRIP - 3;
  for (let i = 0; i < n; i++) {
    const v = vis[i];
    const x1 = X(i), x2 = X(Math.min(n - 1, i + 1));
    s += `<rect x="${x1.toFixed(1)}" y="${y0}" width="${Math.max(0.6, x2 - x1).toFixed(1)}" height="${STRIP}" fill="${color}" opacity="${(0.12 + 0.88 * v).toFixed(2)}"/>`;
  }
  s += `<text x="${W - R}" y="${T + 11}" text-anchor="end" font-size="12" fill="${color}">${label}</text>`;
  s += '</svg>';
  return `<div class="chart-box" style="margin:8px 0">${s}</div>`;
}

/* ------------------------------------------------ readiness / contingency */
function readiness() {
  const per = BY[DATE];
  const keys = ['Site01', 'Site07', 'Site23'];
  const thSun = +document.getElementById('thSun').value / 100;
  const thEarth = +document.getElementById('thEarth').value / 100;
  const thSlope = +document.getElementById('thSlope').value;

  const rows = keys.map(k => {
    const w = per[k], s = DATA.sites.find(x => x.key === k);
    const okSun = w.sunlit_frac >= thSun;
    const okEarth = w.earth_frac >= thEarth;
    const okSlope = s.slope_mean <= thSlope;
    return { k, w, s, okSun, okEarth, okSlope, pass: okSun && okEarth && okSlope };
  });

  const mark = ok => ok ? '<span style="color:#1f7a45;font-weight:700">✓</span>'
                       : '<span style="color:#b3261e;font-weight:700">✗</span>';
  let h = '<table><thead><tr><th>المنطقة</th><th class="num">إضاءة</th><th class="num">رؤية الأرض</th><th class="num">الميل</th><th class="num">النتيجة</th></tr></thead><tbody>';
  for (const r of rows) {
    h += `<tr><td><span class="dot" style="background:${SITE_COLOR[r.k]}"></span>${NAMES[r.k]}</td>
      <td class="num">${pct(r.w.sunlit_frac)} ${mark(r.okSun)}</td>
      <td class="num">${pct(r.w.earth_frac)} ${mark(r.okEarth)}</td>
      <td class="num">${num(r.s.slope_mean, 1)}° ${mark(r.okSlope)}</td>
      <td class="num">${r.pass ? '<span class="best">صالح</span>' : '<span class="worst">غير صالح</span>'}</td></tr>`;
  }
  h += '</tbody></table>';

  const score = r => r.s.score.terrain + r.s.score.illum + r.s.score.comm;
  const passing = rows.filter(r => r.pass).sort((a, b) => score(b) - score(a));
  const overall = rows.slice().sort((a, b) => score(b) - score(a))[0];

  if (!passing.length) {
    h += `<p style="margin-top:14px"><strong>لا يوجد موقع يحقق الحدود في ${DATE}.</strong> غيّر التاريخ، أو خفّف الحدود، أو ابدأ من موقع آخر.</p>`;
  } else if (!overall.pass) {
    h += `<p style="margin-top:14px"><strong>${NAMES[overall.k]}</strong> لم يعد يحقق الحدود في هذا التاريخ. البديل المقترح: <strong>${NAMES[passing[0].k]}</strong>.</p>`;
  } else {
    h += `<p style="margin-top:14px">الموقع المتصدر <strong>${NAMES[passing[0].k]}</strong> يحقق الحدود.${passing.length > 1 ? ' والبديل التالي: <strong>' + NAMES[passing[1].k] + '</strong>.' : ''}</p>`;
  }

  // how the verdict moves across the 48 dates, with the same thresholds
  const slopes = {};
  DATA.sites.forEach(x => slopes[x.key] = x.slope_mean);
  let datesOk = 0;
  const perSite = { Site01: 0, Site07: 0, Site23: 0 };
  for (const dt of Object.keys(BY)) {
    const pp = BY[dt];
    const ok = keys.filter(k => pp[k].sunlit_frac >= thSun && pp[k].earth_frac >= thEarth && slopes[k] <= thSlope);
    if (ok.length) datesOk++;
    ok.forEach(k => perSite[k]++);
  }
  h += `<p class="small muted" style="margin-top:10px">بهذه الحدود يوجد موقع صالح في <strong>${datesOk}</strong> من ${Object.keys(BY).length} تاريخًا: حرف الوصل ${perSite.Site01}، قمّة قرب شاكليتون ${perSite.Site07}، كتلة مالابير ${perSite.Site23}.</p>`;
  document.getElementById('verdict').innerHTML = h;
}

['thSun', 'thEarth', 'thSlope'].forEach(id =>
  document.getElementById(id).addEventListener('input', readiness));
