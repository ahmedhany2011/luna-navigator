import * as THREE from 'three';
import { OrbitControls } from './OrbitControls.js';

const EXAG = 3;
const SUN_AZ = 315, SUN_ALT = 35;
const el = id => document.getElementById(id);
const T = (a,e) => (window.LUNA ? window.LUNA.T(a,e) : a);
const sname = s => (window.LUNA && window.LUNA.lang === 'en' ? (s.name_en || s.name_ar) : s.name_ar);
const fmt = n => Math.round(n).toLocaleString('en-US');

const state = { key: null, mode: 'relief' };
let meta, siteMeta, N, spacing, half, elevArr, slopeArr, medianElev, emin, emax;
let renderer, scene, camera, controls, mesh, markerGroup, colourAttr;
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const params = new URLSearchParams(location.search);

boot();

async function boot(){
  try{
    const r = await fetch('meta.json');
    if(!r.ok) throw new Error('meta');
    meta = await r.json();
  }catch(e){ return fail(T('لم يتم تحميل بيانات التضاريس.','Terrain data did not load.')); }
  const keys = meta.sites.map(s => s.key);
  const want = params.get('site');
  state.key = keys.includes(want) ? want : keys[0];
  if(params.get('mode') === 'slope') state.mode = 'slope';
  buildSiteButtons();
  buildModeButtons();
  try{ initThree(); }
  catch(e){ return fail(T('المتصفح لا يدعم العرض ثلاثي الأبعاد (WebGL).','This browser does not support the 3D view (WebGL).')); }
  try{ await loadSite(state.key); }
  catch(e){ return fail(T('لم يتم تحميل شبكة الارتفاعات.','The elevation mesh did not load.')); }
  el('overlay').classList.add('hide');
  window.addEventListener('resize', onResize);
  animate();
}

function fail(msg){
  el('overlayBox').innerHTML = msg + '<br><br><span style="color:#9fb0cc;font-size:13.5px">' +
    T('هذه الصفحة تحتاج سيرفرًا (GitHub Pages أو python3 -m http.server). فتح الملف مباشرة من الجهاز يمنع تحميل الشبكة.',
      'This page needs a server (GitHub Pages or python3 -m http.server). Opening the file directly from disk blocks the mesh download.') + '</span>' +
    '<br><br><a href="index.html">' + T('رجوع إلى المقارنة','Back to the comparison') + '</a>';
}

function buildSiteButtons(){
  el('sites').innerHTML = meta.sites.map(s =>
    `<button data-site="${s.key}" class="${s.key === state.key ? 'on' : ''}">${sname(s)}</button>`).join('');
  el('sites').addEventListener('click', async ev => {
    const b = ev.target.closest('button[data-site]');
    if(!b || b.dataset.site === state.key) return;
    state.key = b.dataset.site;
    [...el('sites').children].forEach(x => x.classList.toggle('on', x === b));
    history.replaceState(null, '', '?site=' + state.key);
    el('overlay').classList.remove('hide');
    el('overlayBox').textContent = T('جارٍ تحميل التضاريس…','Loading terrain…');
    try{ await loadSite(state.key); el('overlay').classList.add('hide'); }
    catch(e){ fail(T('لم يتم تحميل شبكة الارتفاعات.','The elevation mesh did not load.')); }
  });
}

function buildModeButtons(){
  [...el('modes').children].forEach(x => x.classList.toggle('on', x.dataset.mode === state.mode));
  el('modes').addEventListener('click', ev => {
    const b = ev.target.closest('button[data-mode]');
    if(!b || b.dataset.mode === state.mode) return;
    state.mode = b.dataset.mode;
    [...el('modes').children].forEach(x => x.classList.toggle('on', x === b));
    paint();
    updateLegend();
  });
}

function initThree(){
  const host = el('scene');
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(host.clientWidth, host.clientHeight, false);
  renderer.setClearColor(0x05070b, 1);
  host.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, host.clientWidth / Math.max(1, host.clientHeight), 20, 400000);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.9;
  controls.panSpeed = 0.6;
  controls.target.set(0, 0, 0);

  renderer.domElement.addEventListener('pointermove', onPointer);
  renderer.domElement.addEventListener('pointerdown', onPointer);
}

async function loadSite(key){
  siteMeta = meta.sites.find(s => s.key === key);
  N = meta.cells;
  spacing = meta.spacing_m;
  half = (N - 1) * spacing / 2;
  const [eb, sb] = await Promise.all([
    fetch(`${key}_elev.bin`).then(r => { if(!r.ok) throw new Error('elev'); return r.arrayBuffer(); }),
    fetch(`${key}_slope.bin`).then(r => { if(!r.ok) throw new Error('slope'); return r.arrayBuffer(); })
  ]);
  elevArr = new Int16Array(eb);
  slopeArr = new Uint8Array(sb);
  medianElev = siteMeta.elev_median;
  emin = siteMeta.elev_min;
  emax = siteMeta.elev_max;
  buildMesh();
  buildMarker();
  resetCamera();
  paint();
  updateLegend();
  el('badge').textContent = T('تضخيم رأسي ×','VERTICAL EXAGGERATION ×') + EXAG;
  el('rElev').textContent = '—';
  el('rSlope').textContent = '—';
  el('rDist').textContent = '—';
}

function buildMesh(){
  if(mesh){ scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; }
  const n2 = N * N;
  const pos = new Float32Array(n2 * 3);
  for(let j = 0; j < N; j++){
    for(let i = 0; i < N; i++){
      const k = j * N + i;
      pos[3*k]     = i * spacing - half;
      pos[3*k + 1] = (elevArr[k] - medianElev) * EXAG;
      pos[3*k + 2] = j * spacing - half;
    }
  }
  const idx = new Uint32Array((N - 1) * (N - 1) * 6);
  let p = 0;
  for(let j = 0; j < N - 1; j++){
    for(let i = 0; i < N - 1; i++){
      const a = j * N + i, b = a + 1, c = a + N, d = c + 1;
      idx[p++] = a; idx[p++] = c; idx[p++] = b;
      idx[p++] = b; idx[p++] = c; idx[p++] = d;
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geom.setIndex(new THREE.BufferAttribute(idx, 1));
  colourAttr = new THREE.BufferAttribute(new Float32Array(n2 * 3), 3);
  geom.setAttribute('color', colourAttr);
  geom.computeBoundingSphere();
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mesh = new THREE.Mesh(geom, mat);
  scene.add(mesh);
}

function buildMarker(){
  if(markerGroup){ scene.remove(markerGroup); markerGroup = null; }
  const ci = Math.round(half / spacing);
  const yC = (elevArr[ci * N + ci] - medianElev) * EXAG;
  const mat = new THREE.MeshBasicMaterial({ color: 0xff4b3e });
  const g = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(170, 1000, 18), mat);
  cone.position.set(0, yC + 500, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(520, 44, 8, 44), mat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, yC + 10, 0);
  g.add(cone, ring);
  markerGroup = g;
  scene.add(g);
}

function fitDistance(){
  const vFov = camera.fov * Math.PI / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(0.2, camera.aspect));
  return (half * 1.22) / Math.tan(Math.min(vFov, hFov) / 2);
}

function resetCamera(){
  const azP = parseFloat(params.get('az')), elP = parseFloat(params.get('el'));
  const az = isFinite(azP) ? azP * Math.PI / 180 : Math.PI * 0.18;
  const ev = isFinite(elP) ? elP * Math.PI / 180 : 36 * Math.PI / 180;
  const d = fitDistance();
  camera.position.set(d * Math.cos(ev) * Math.sin(az), d * Math.sin(ev), d * Math.cos(ev) * Math.cos(az));
  camera.near = 20;
  camera.far = 400000;
  camera.updateProjectionMatrix();
  controls.target.set(0, 0, 0);
  controls.minDistance = half * 0.3;
  controls.maxDistance = half * 6;
  controls.update();
}

function mix(a, b, t){
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function rampRelief(t){
  const lo = [0.16, 0.18, 0.21], mid = [0.40, 0.43, 0.46], hi = [0.74, 0.76, 0.78];
  return t < 0.5 ? mix(lo, mid, t * 2) : mix(mid, hi, (t - 0.5) * 2);
}
function rampSlope(s){
  const stops = [
    [0,  [0.12, 0.48, 0.25]],
    [10, [0.61, 0.75, 0.16]],
    [15, [0.88, 0.54, 0.12]],
    [25, [0.75, 0.22, 0.17]],
    [40, [0.50, 0.08, 0.12]]
  ];
  if(s <= stops[0][0]) return stops[0][1];
  for(let n = 1; n < stops.length; n++){
    if(s <= stops[n][0]){
      const s0 = stops[n - 1][0], c0 = stops[n - 1][1], s1 = stops[n][0], c1 = stops[n][1];
      return mix(c0, c1, (s - s0) / (s1 - s0));
    }
  }
  return stops[stops.length - 1][1];
}

function paint(){
  const arr = colourAttr.array;
  const alt = SUN_ALT * Math.PI / 180, az = SUN_AZ * Math.PI / 180;
  const Lx = Math.cos(alt) * Math.sin(az), Ly = Math.sin(alt), Lz = Math.cos(alt) * Math.cos(az);
  const range = Math.max(1, emax - emin);
  for(let j = 0; j < N; j++){
    for(let i = 0; i < N; i++){
      const k = j * N + i;
      const i0 = Math.max(0, i - 1), i1 = Math.min(N - 1, i + 1);
      const j0 = Math.max(0, j - 1), j1 = Math.min(N - 1, j + 1);
      const dzdx = (elevArr[j * N + i1] - elevArr[j * N + i0]) * EXAG / ((i1 - i0) * spacing);
      const dzdy = (elevArr[j1 * N + i] - elevArr[j0 * N + i]) * EXAG / ((j1 - j0) * spacing);
      let nx = -dzdx, ny = 1, nz = -dzdy;
      const nl = Math.hypot(nx, ny, nz);
      nx /= nl; ny /= nl; nz /= nl;
      const shade = Math.max(0, nx * Lx + ny * Ly + nz * Lz);
      let c, f;
      if(state.mode === 'relief'){
        c = rampRelief(Math.pow(Math.min(1, Math.max(0, (elevArr[k] - emin) / range)), 1.5));
        f = 0.22 + 1.00 * Math.pow(shade, 0.85);
      }else{
        c = rampSlope(slopeArr[k]);
        f = 0.45 + 0.44 * Math.pow(shade, 0.85);
      }
      arr[3*k]     = Math.min(1, c[0] * f);
      arr[3*k + 1] = Math.min(1, c[1] * f);
      arr[3*k + 2] = Math.min(1, c[2] * f);
    }
  }
  colourAttr.needsUpdate = true;
}

function updateLegend(){
  const src = T(`شبكة ${spacing} م (تصغير ${meta.factor}× من 5 م) · ${N}×${N} نقطة`,
                `${spacing} m grid (${meta.factor}× downsample of 5 m) · ${N}×${N} points`);
  if(state.mode === 'relief'){
    el('legend').innerHTML =
      `<div style="font-weight:700;margin-bottom:4px">${sname(siteMeta)}</div>` +
      `<div style="height:9px;border-radius:3px;background:linear-gradient(to left,#212730,#7b828a,#eef1f4)"></div>` +
      `<div style="display:flex;justify-content:space-between;color:#9fb0cc;font-size:11px;margin-top:2px">` +
      `<span dir="ltr">${fmt(emin)} ${T('م','m')}</span><span dir="ltr">${fmt(emax)} ${T('م','m')}</span></div>` +
      `<div style="margin-top:6px;color:#c9d3e3">${T('تظليل للقراءة فقط','Shading for reading only')}: ${T('سمت','az')} ${SUN_AZ}° · ${T('ارتفاع','alt')} ${SUN_ALT}°</div>` +
      `<div style="color:#9fb0cc;font-size:11.5px">${src}</div>`;
  }else{
    const rows = [[T('أقل من 10°','under 10°'), '#1f7a3f'], [T('10° إلى 15°','10° to 15°'), '#9bbf2a'], [T('15° إلى 25°','15° to 25°'), '#e08a1e'], [T('أكثر من 25°','over 25°'), '#c0392b']];
    el('legend').innerHTML =
      `<div style="font-weight:700;margin-bottom:3px">${sname(siteMeta)} — ${T('الميل','SLOPE')}</div>` +
      rows.map(r => `<div class="sw"><i style="background:${r[1]}"></i>${r[0]}</div>`).join('') +
      `<div style="margin-top:6px;color:#9fb0cc;font-size:11.5px">${src} · ${T('متوسط','mean')} ${siteMeta.slope_mean.toFixed(1)}°</div>`;
  }
}

function sample(x, z){
  const fi = (x + half) / spacing, fj = (z + half) / spacing;
  if(fi < 0 || fj < 0 || fi > N - 1 || fj > N - 1) return null;
  const i0 = Math.floor(fi), j0 = Math.floor(fj);
  const i1 = Math.min(N - 1, i0 + 1), j1 = Math.min(N - 1, j0 + 1);
  const ti = fi - i0, tj = fj - j0;
  const w00 = (1 - ti) * (1 - tj), w10 = ti * (1 - tj), w01 = (1 - ti) * tj, w11 = ti * tj;
  return {
    elev: elevArr[j0 * N + i0] * w00 + elevArr[j0 * N + i1] * w10 + elevArr[j1 * N + i0] * w01 + elevArr[j1 * N + i1] * w11,
    slope: slopeArr[j0 * N + i0] * w00 + slopeArr[j0 * N + i1] * w10 + slopeArr[j1 * N + i0] * w01 + slopeArr[j1 * N + i1] * w11
  };
}
function worldY(x, z){
  const s = sample(x, z);
  return s ? (s.elev - medianElev) * EXAG : null;
}
function pick(ray){
  const step = spacing * 0.8;
  const maxT = 120000;
  let prevT = 0, prevH = worldY(ray.origin.x, ray.origin.z);
  let prevDiff = prevH === null ? null : ray.origin.y - prevH;
  for(let t = step; t <= maxT; t += step){
    const x = ray.origin.x + ray.direction.x * t;
    const y = ray.origin.y + ray.direction.y * t;
    const z = ray.origin.z + ray.direction.z * t;
    const h = worldY(x, z);
    if(h === null){ prevDiff = null; prevT = t; continue; }
    const diff = y - h;
    if(prevDiff !== null && prevDiff > 0 && diff <= 0){
      let lo = prevT, hi = t;
      for(let k = 0; k < 14; k++){
        const m = (lo + hi) / 2;
        const my = ray.origin.y + ray.direction.y * m;
        const mh = worldY(ray.origin.x + ray.direction.x * m, ray.origin.z + ray.direction.z * m);
        if(mh === null) break;
        if(my - mh > 0) lo = m; else hi = m;
      }
      return { x: ray.origin.x + ray.direction.x * hi, z: ray.origin.z + ray.direction.z * hi };
    }
    prevDiff = diff;
    prevT = t;
  }
  return null;
}

function onPointer(ev){
  if(!mesh) return;
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const hit = pick(raycaster.ray);
  if(!hit){
    el('rElev').textContent = '—';
    el('rSlope').textContent = '—';
    el('rDist').textContent = '—';
    return;
  }
  const s = sample(hit.x, hit.z);
  if(!s) return;
  el('rElev').textContent = fmt(s.elev) + ' ' + T('م','m');
  el('rSlope').textContent = s.slope.toFixed(1) + '°';
  el('rDist').textContent = (Math.hypot(hit.x, hit.z) / 1000).toFixed(2) + ' ' + T('كم','km');
}

function onResize(){
  const host = el('scene');
  const w = host.clientWidth, h = Math.max(1, host.clientHeight);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const dir = camera.position.clone().sub(controls.target).normalize();
  camera.position.copy(controls.target).addScaledVector(dir, fitDistance());
  controls.update();
}

function animate(){
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

/* re-render chrome text when the language switches */
if (window.LUNA) {
  window.LUNA.onLang(() => {
    buildSiteButtons();
    [...el('modes').children].forEach(x => x.classList.toggle('on', x.dataset.mode === state.mode));
    if (meta) { el('badge').textContent = T('تضخيم رأسي ×','VERTICAL EXAGGERATION ×') + EXAG; updateLegend(); }
  });
}
