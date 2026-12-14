/* LUNA NAVIGATOR v2 — mission dates (bilingual) */
const SITE_COLOR = { Site01:'#4aa3ff', Site07:'#2fd39a', Site23:'#f5a524' };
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
const pct = (x,d=0) => (x*100).toFixed(d) + '%';
const num = (x,d=1) => Number(x).toFixed(d);
const dstr = x => { const [y,m,dd] = x.split('-'); return `${+dd} ${MO[L()][+m-1]} ${y}`; };

let DATA = null, BY = {}, DATE = null;

fetch('data.json').then(r => r.json()).then(d => {
  DATA = d;
  for (const w of d.windows) (BY[w.date] = BY[w.date] || {})[w.site] = w;
  DATE = Object.keys(BY).sort()[0];
  fillSelect();
  document.getElementById('dateSel').addEventListener('change', e => { DATE = e.target.value; render(); });
  ['thSun','thEarth','thSlope'].forEach(id => document.getElementById(id).addEventListener('input', readiness));
  render();
  window.LUNA.onLang(() => { fillSelect(); render(); });
});

function fillSelect(){
  const sel = document.getElementById('dateSel');
  const cur = DATE;
  sel.innerHTML = Object.keys(BY).sort().map(x => `<option value="${x}">${dstr(x)}</option>`).join('');
  sel.value = cur;
}

function render(){ renderRank(); renderCards(); readiness(); }

function renderRank(){
  const per = BY[DATE], keys = Object.keys(per);
  const il = norm(keys.map(k => per[k].sunlit_frac));
  const cm = norm(keys.map(k => per[k].earth_frac));
  const tr = keys.map(k => DATA.sites.find(s => s.key === k).score.terrain);
  const sc = keys.map((k,i) => (tr[i] + il[i] + cm[i]) / 3);
  const win = keys[sc.indexOf(Math.max(...sc))];
  let h = `<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
    <span class="winner"><span class="dot" style="background:${SITE_COLOR[win]}"></span>${T('الأفضل في هذا التاريخ:','Best on this date:')} <b>${nm(win)}</b></span>
    <span class="muted small">${T('بأوزان متساوية (التضاريس، الطاقة، الاتصال) — التاريخ:','Equal weights (terrain, power, comms) — date:')} ${dstr(DATE)}</span></div><div style="margin-top:14px">`;
  keys.forEach((k,i) => {
    h += `<div class="score"><div class="name"><span class="dot" style="background:${SITE_COLOR[k]}"></span>${nm(k)}</div>
      <div class="bar"><i style="width:${(sc[i]*100).toFixed(1)}%;background:${SITE_COLOR[k]}"></i></div>
      <div class="num">${sc[i].toFixed(3)}</div></div>`;
  });
  document.getElementById('rankBox').innerHTML = h + '</div>';
}

function norm(a){
  const lo = Math.min(...a), hi = Math.max(...a);
  if (hi - lo < 1e-9) return a.map(() => 0.5);
  return a.map(v => (v - lo) / (hi - lo));
}

function renderCards(){
  const keys = ['Site01','Site07','Site23'];
  let html = '';
  for (const k of keys){
    const w = BY[DATE][k], c = DATA.checks[k];
    html += `<div class="panel" style="display:grid;grid-template-columns:1.35fr 1fr;gap:22px;align-items:start;margin-top:14px">
      <div>
        <h3 style="margin-top:0"><span class="dot" style="background:${SITE_COLOR[k]}"></span>${nm(k)}</h3>
        <div class="small muted" style="margin-bottom:8px">${T('ارتفاع الشمس والأرض مقابل خط الأفق المحلي. الشريط السفلي = نسبة النقاط المضاءة أو المرئية.','Sun and Earth elevation against the local horizon. The strip below shows the fraction of points lit or visible.')}</div>
        ${chart(w,'sun_el_3h','sun_vis_3h','#f5a524',T('الشمس','Sun'))}
        ${chart(w,'earth_el_3h','earth_vis_3h','#38bdf8',T('الأرض','Earth'))}
      </div>
      <div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
          <div><div class="kpi">${pct(w.sunlit_frac)}<small>${T('وقت مضاء','Lit time')}</small></div></div>
          <div><div class="kpi">${w.dark_longest_h}<small>${T('أطول ظلام (ساعة)','Longest dark (h)')}</small></div></div>
          <div><div class="kpi">${pct(w.earth_frac)}<small>${T('رؤية الأرض','Earth visible')}</small></div></div>
          <div><div class="kpi">${w.earth_longest_outage_h}<small>${T('أطول انقطاع (ساعة)','Longest outage (h)')}</small></div></div>
        </div>
        <p class="small muted" style="margin-top:14px;line-height:1.9">
          ${T('متوسط ارتفاع الشمس','Mean Sun elevation')} ${num(w.sun_mean_el,2)}°<br>
          ${T('متوسط ارتفاع الأرض','Mean Earth elevation')} ${num(w.earth_mean_el,2)}°<br>
          ${T('وسيط خط الأفق','Median horizon')} ${num(c.horizon_median_deg,2)}°
        </p>
      </div>
    </div>`;
  }
  document.getElementById('siteCards').innerHTML = html;
}

function chart(w, key, visKey, color, label){
  const W = 560, H = 210, Lm = 44, R = 12, Tp = 14, B = 34, STRIP = 10;
  const ys = [-12, 12], series = w[key], vis = w[visKey], n = series.length;
  const X = i => Lm + (W - Lm - R) * i / (n - 1);
  const Y = v => Tp + (H - Tp - B) * (ys[1] - Math.max(ys[0], Math.min(ys[1], v))) / (ys[1] - ys[0]);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${label}">`;
  let up = [], dn = [];
  for (let i = 0; i < n; i++) up.push(`${X(i).toFixed(1)},${Y(w.hor_hi_3h[i]).toFixed(1)}`);
  for (let i = n - 1; i >= 0; i--) dn.push(`${X(i).toFixed(1)},${Y(w.hor_lo_3h[i]).toFixed(1)}`);
  s += `<polygon points="${up.concat(dn).join(' ')}" fill="#1b2734" opacity="0.85"/>`;
  const line = (arr, col, wd, dash) => {
    let p = [];
    for (let i = 0; i < n; i++) p.push(`${X(i).toFixed(1)},${Y(arr[i]).toFixed(1)}`);
    return `<polyline points="${p.join(' ')}" fill="none" stroke="${col}" stroke-width="${wd}"${dash?` stroke-dasharray="${dash}"`:''}/>`;
  };
  s += line(w.hor_hi_3h, '#33465a', 1);
  s += line(w.hor_lo_3h, '#33465a', 1);
  s += line(w.hor_mid_3h, '#7d8ea3', 1.3, '5 3');
  s += `<line x1="${Lm}" y1="${Y(0)}" x2="${W-R}" y2="${Y(0)}" stroke="#2a3c4f" stroke-width="1"/>`;
  for (const v of [-10,-5,0,5,10])
    s += `<text x="${Lm-8}" y="${Y(v)+4}" text-anchor="end" font-size="11" fill="#7d8ea3" direction="ltr">${v>0?'+':(v<0?'\u2212':'')}${Math.abs(v)}°</text>`;
  for (let hh = 0; hh <= 144; hh += 24){
    const i = Math.min(n-1, Math.round(hh/3));
    s += `<text x="${X(i)}" y="${H-STRIP-8}" text-anchor="middle" font-size="10.5" fill="#7d8ea3" direction="ltr">${hh}</text>`;
  }
  s += line(series, color, 2.4);
  const y0 = H - STRIP - 3;
  for (let i = 0; i < n; i++){
    const x1 = X(i), x2 = X(Math.min(n-1, i+1));
    s += `<rect x="${x1.toFixed(1)}" y="${y0}" width="${Math.max(0.6, x2-x1).toFixed(1)}" height="${STRIP}" fill="${color}" opacity="${(0.1+0.9*vis[i]).toFixed(2)}"/>`;
  }
  s += `<text x="${W-R}" y="${Tp+11}" text-anchor="end" font-size="11.5" fill="${color}">${label}</text></svg>`;
  return `<div class="chart-box" style="margin:8px 0">${s}</div>`;
}

function readiness(){
  const per = BY[DATE], keys = ['Site01','Site07','Site23'];
  const thSun = +document.getElementById('thSun').value / 100;
  const thEarth = +document.getElementById('thEarth').value / 100;
  const thSlope = +document.getElementById('thSlope').value;
  const rows = keys.map(k => {
    const w = per[k], s = DATA.sites.find(x => x.key === k);
    const okSun = w.sunlit_frac >= thSun, okEarth = w.earth_frac >= thEarth, okSlope = s.slope_mean <= thSlope;
    return { k, w, s, okSun, okEarth, okSlope, pass: okSun && okEarth && okSlope };
  });
  const mark = ok => ok ? '<span style="color:#2fd39a;font-weight:700">✓</span>' : '<span style="color:#f26d6d;font-weight:700">✗</span>';
  let h = '<div class="tbl-wrap"><table><thead><tr><th>'+T('المنطقة','Site')+'</th><th class="num">'+T('إضاءة','Illum')+'</th><th class="num">'+T('رؤية الأرض','Earth')+'</th><th class="num">'+T('الميل','Slope')+'</th><th class="num">'+T('النتيجة','Verdict')+'</th></tr></thead><tbody>';
  for (const r of rows){
    h += `<tr><td><span class="dot" style="background:${SITE_COLOR[r.k]}"></span>${nm(r.k)}</td>
      <td class="num">${pct(r.w.sunlit_frac)} ${mark(r.okSun)}</td>
      <td class="num">${pct(r.w.earth_frac)} ${mark(r.okEarth)}</td>
      <td class="num">${num(r.s.slope_mean,1)}° ${mark(r.okSlope)}</td>
      <td class="num">${r.pass ? `<span class="best">${T('صالح','Valid')}</span>` : `<span class="worst">${T('غير صالح','Not valid')}</span>`}</td></tr>`;
  }
  h += '</tbody></table></div>';

  const score = r => r.s.score.terrain + r.s.score.illum + r.s.score.comm;
  const passing = rows.filter(r => r.pass).sort((a,b) => score(b) - score(a));
  const overall = rows.slice().sort((a,b) => score(b) - score(a))[0];
  if (!passing.length){
    h += `<p style="margin-top:14px"><strong>${T(`لا يوجد موقع يحقق الحدود في ${dstr(DATE)}.`, `No site meets the thresholds on ${dstr(DATE)}.`)}</strong> ${T('غيّر التاريخ، أو خفّف الحدود، أو ابدأ من موقع آخر.','Change the date, relax a threshold, or start from another site.')}</p>`;
  } else if (!overall.pass){
    h += `<p style="margin-top:14px"><strong>${nm(overall.k)}</strong> ${T('لم يعد يحقق الحدود في هذا التاريخ. البديل المقترح:','no longer meets the thresholds on this date. Suggested fallback:')} <strong>${nm(passing[0].k)}</strong>.</p>`;
  } else {
    h += `<p style="margin-top:14px">${T('الموقع المتصدر','The leading site')} <strong>${nm(passing[0].k)}</strong> ${T('يحقق الحدود.','meets the thresholds.')}${passing.length > 1 ? T(' والبديل التالي: ',' Next fallback: ') + '<strong>' + nm(passing[1].k) + '</strong>.' : ''}</p>`;
  }

  const slopes = {}; DATA.sites.forEach(x => slopes[x.key] = x.slope_mean);
  let datesOk = 0; const perSite = { Site01:0, Site07:0, Site23:0 };
  for (const dt of Object.keys(BY)){
    const pp = BY[dt];
    const ok = keys.filter(k => pp[k].sunlit_frac >= thSun && pp[k].earth_frac >= thEarth && slopes[k] <= thSlope);
    if (ok.length) datesOk++;
    ok.forEach(k => perSite[k]++);
  }
  const total = Object.keys(BY).length;
  h += `<p class="small muted" style="margin-top:10px">${T(
    `بهذه الحدود يوجد موقع صالح في <strong>${datesOk}</strong> من ${total} تاريخًا: حرف الوصل ${perSite.Site01}، قمّة قرب شاكليتون ${perSite.Site07}، كتلة مالابير ${perSite.Site23}.`,
    `With these thresholds a valid site exists on <strong>${datesOk}</strong> of ${total} dates: Connecting Ridge ${perSite.Site01}, Peak near Shackleton ${perSite.Site07}, Malapert Massif ${perSite.Site23}.`)}</p>`;
  document.getElementById('verdict').innerHTML = h;
}
