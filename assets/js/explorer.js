/* ============================================================
   LUNA NAVIGATOR — 3D surface explorer
   real LOLA elevation grid, 40 m cells, vertical exaggeration ×3
   ============================================================ */
import * as THREE from 'three';
import { OrbitControls } from '../../OrbitControls.js';

const EXAG = 3;
const SUN_AZ = 315, SUN_ALT = 45;
const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString('en-US');

const state = { key: null, mode: 'relief' };
let meta, siteMeta, N, spacing, half, elevArr, slopeArr, medianElev, emin, emax;
let renderer, scene, camera, controls, mesh, markerGroup, colourAttr, stats;
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const params = new URLSearchParams(location.search);

boot();

async function boot() {
  try {
    meta = await fetch('meta.json').then(r => r.json());
  } catch (e) { return fail('لم يتم تحميل بيانات التضاريس.'); }
  try {
    stats = await fetch('data.json').then(r => r.json());
  } catch (e) { stats = null; }

  const keys = meta.sites.map(s => s.key);
  const want = params.get('site');
  state.key = keys.includes(want) ? want : keys[0];
  if (params.get('mode') === 'slope') state.mode = 'slope';

  wireUI();
  try { initThree(); }
  catch (e) { return fail('المتصفح لا يدعم العرض ثلاثي الأبعاد (WebGL).'); }
  try { await loadSite(state.key); }
  catch (e) { return fail('لم يتم تحميل شبكة الارتفاعات.'); }
  $('overlay').classList.add('hide');
  window.addEventListener('resize', onResize);
  animate();
}

function fail(msg) {
  $('overlay').classList.remove('hide');
  $('overlayBox').innerHTML = msg + '<br><span style="color:#8fa2b8;font-size:11px">' +
    'هذه الصفحة تحتاج سيرفرًا يقدّم الملفات (GitHub Pages أو python3 -m http.server).</span>' +
    '<br><a href="index.html">رجوع إلى لوحة القيادة</a>';
}

function wireUI() {
  const seg = $('siteBtns');
  [...seg.querySelectorAll('button')].forEach(b => b.classList.toggle('is-on', b.dataset.site === state.key));
  seg.addEventListener('click', async ev => {
    const b = ev.target.closest('button[data-site]');
    if (!b || b.dataset.site === state.key) return;
    state.key = b.dataset.site;
    [...seg.querySelectorAll('button')].forEach(x => x.classList.toggle('is-on', x === b));
    history.replaceState(null, '', '?site=' + state.key);
    $('overlay').classList.remove('hide');
    $('overlayBox').textContent = 'جارٍ تحميل التضاريس…';
    try { await loadSite(state.key); $('overlay').classList.add('hide'); }
    catch (e) { fail('لم يتم تحميل شبكة الارتفاعات.'); }
  });

  const mb = $('modeBtns');
  [...mb.querySelectorAll('button')].forEach(b => b.classList.toggle('is-on', b.dataset.mode === state.mode));
  mb.addEventListener('click', ev => {
    const b = ev.target.closest('button[data-mode]');
    if (!b || b.dataset.mode === state.mode) return;
    state.mode = b.dataset.mode;
    [...mb.querySelectorAll('button')].forEach(x => x.classList.toggle('is-on', x === b));
    paint(); updateLegend();
  });
}

function initThree() {
  const host = $('scene');
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(host.clientWidth, Math.max(1, host.clientHeight), false);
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

async function loadSite(key) {
  siteMeta = meta.sites.find(s => s.key === key);
  N = meta.cells;
  spacing = meta.spacing_m;
  half = (N - 1) * spacing / 2;
  const [eb, sb] = await Promise.all([
    fetch(key + '_elev.bin').then(r => { if (!r.ok) throw new Error('elev'); return r.arrayBuffer(); }),
    fetch(key + '_slope.bin').then(r => { if (!r.ok) throw new Error('slope'); return r.arrayBuffer(); }),
  ]);
  elevArr = new Int16Array(eb);
  slopeArr = new Uint8Array(sb);
  medianElev = siteMeta.elev_median;
  emin = siteMeta.elev_min;
  emax = siteMeta.elev_max;
  buildMesh(); buildMarker(); resetCamera(); paint(); updateLegend(); updateInfo();
  $('hudSite').textContent = siteMeta.name_ar;
  $('hudCoord').textContent = Math.abs(siteMeta.centre_lat).toFixed(2) + '° S · ' + siteMeta.centre_lon.toFixed(1) + '° E';
  $('rElev').textContent = '—'; $('rSlope').textContent = '—'; $('rDist').textContent = '—';
}

function buildMesh() {
  if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; }
  const n2 = N * N;
  const pos = new Float32Array(n2 * 3);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i;
    pos[3 * k] = i * spacing - half;
    pos[3 * k + 1] = (elevArr[k] - medianElev) * EXAG;
    pos[3 * k + 2] = j * spacing - half;
  }
  const idx = new Uint32Array((N - 1) * (N - 1) * 6);
  let p = 0;
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const a = j * N + i, b = a + 1, c = a + N, d = c + 1;
    idx[p++] = a; idx[p++] = c; idx[p++] = b;
    idx[p++] = b; idx[p++] = c; idx[p++] = d;
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geom.setIndex(new THREE.BufferAttribute(idx, 1));
  colourAttr = new THREE.BufferAttribute(new Float32Array(n2 * 3), 3);
  geom.setAttribute('color', colourAttr);
  geom.computeBoundingSphere();
  mesh = new THREE.Mesh(geom, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  scene.add(mesh);
}

function buildMarker() {
  if (markerGroup) { scene.remove(markerGroup); markerGroup = null; }
  const ci = Math.round(half / spacing);
  const yC = (elevArr[ci * N + ci] - medianElev) * EXAG;
  const mat = new THREE.MeshBasicMaterial({ color: 0xff5a4d });
  const g = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(150, 900, 18), mat);
  cone.position.set(0, yC + 450, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(480, 40, 8, 44), mat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, yC + 8, 0);
  g.add(cone, ring);
  markerGroup = g;
  scene.add(g);
}

function fitDistance() {
  const vFov = camera.fov * Math.PI / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(0.2, camera.aspect));
  return (half * 1.22) / Math.tan(Math.min(vFov, hFov) / 2);
}

function resetCamera() {
  const azP = parseFloat(params.get('az')), elP = parseFloat(params.get('el'));
  const az = isFinite(azP) ? azP * Math.PI / 180 : Math.PI * 0.18;
  const ev = isFinite(elP) ? elP * Math.PI / 180 : 36 * Math.PI / 180;
  const d = fitDistance();
  camera.position.set(d * Math.cos(ev) * Math.sin(az), d * Math.sin(ev), d * Math.cos(ev) * Math.cos(az));
  camera.near = 20; camera.far = 400000; camera.updateProjectionMatrix();
  controls.target.set(0, 0, 0);
  controls.minDistance = half * 0.3;
  controls.maxDistance = half * 6;
  controls.update();
}

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function rampRelief(t) {
  const lo = [0.10, 0.12, 0.16], mid = [0.42, 0.45, 0.50], hi = [0.93, 0.94, 0.93];
  return t < 0.5 ? mix(lo, mid, t * 2) : mix(mid, hi, (t - 0.5) * 2);
}
function rampSlope(s) {
  const stops = [[0, [0.196, 0.780, 0.560]], [10, [0.639, 0.859, 0.361]], [15, [0.949, 0.686, 0.259]], [25, [0.949, 0.361, 0.400]], [40, [0.70, 0.16, 0.24]]];
  if (s <= stops[0][0]) return stops[0][1];
  for (let n = 1; n < stops.length; n++) {
    if (s <= stops[n][0]) {
      const [s0, c0] = stops[n - 1], [s1, c1] = stops[n];
      return mix(c0, c1, (s - s0) / (s1 - s0));
    }
  }
  return stops[stops.length - 1][1];
}

function paint() {
  const arr = colourAttr.array;
  const alt = SUN_ALT * Math.PI / 180, az = SUN_AZ * Math.PI / 180;
  const Lx = Math.cos(alt) * Math.sin(az), Ly = Math.sin(alt), Lz = Math.cos(alt) * Math.cos(az);
  const range = Math.max(1, emax - emin);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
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
    if (state.mode === 'relief') {
      c = rampRelief(Math.pow(Math.min(1, Math.max(0, (elevArr[k] - emin) / range)), 1.4));
      f = 0.20 + 1.00 * Math.pow(shade, 0.85);
    } else {
      c = rampSlope(slopeArr[k]);
      f = 0.48 + 0.42 * Math.pow(shade, 0.85);
    }
    arr[3 * k] = Math.min(1, c[0] * f);
    arr[3 * k + 1] = Math.min(1, c[1] * f);
    arr[3 * k + 2] = Math.min(1, c[2] * f);
  }
  colourAttr.needsUpdate = true;
}

function updateLegend() {
  const src = 'شبكة ' + spacing + ' م (تصغير ' + meta.factor + '× من 5 م) · ' + N + '×' + N + ' نقطة';
  if (state.mode === 'relief') {
    $('legend').innerHTML =
      '<div style="font-size:12px;font-weight:600;margin-bottom:6px">' + siteMeta.name_ar + '</div>' +
      '<div style="height:10px;border-radius:3px;background:linear-gradient(to left,#1a1f2a,#6b7380,#eeeee8)"></div>' +
      '<div style="display:flex;justify-content:space-between;color:var(--muted);font-size:10px;margin-top:3px">' +
      '<span class="num">' + fmt(emin) + ' م</span><span class="num">' + fmt(emax) + ' م</span></div>' +
      '<div style="margin-top:9px;color:var(--muted);font-size:10.5px;line-height:1.8">تظليل للقراءة فقط: سمت ' + SUN_AZ + '° · ارتفاع ' + SUN_ALT + '°</div>' +
      '<div style="color:var(--dim);font-size:10px;margin-top:4px">' + src + '</div>';
  } else {
    const rows = [['أقل من 10°', '#32c78e'], ['10° إلى 15°', '#a3db5c'], ['15° إلى 25°', '#f2af42'], ['أكثر من 25°', '#f25c66']];
    $('legend').innerHTML =
      '<div style="font-size:12px;font-weight:600;margin-bottom:6px">' + siteMeta.name_ar + ' — الميل</div>' +
      rows.map(r => '<div style="display:flex;align-items:center;gap:7px;margin-top:4px;font-size:10.5px;color:var(--muted)"><i style="width:14px;height:8px;border-radius:2px;background:' + r[1] + '"></i>' + r[0] + '</div>').join('') +
      '<div style="margin-top:9px;color:var(--dim);font-size:10px">' + src + ' · متوسط <span class="num">' + siteMeta.slope_mean.toFixed(1) + '°</span></div>';
  }
}

function updateInfo() {
  const s = stats && stats.sites.find(x => x.key === state.key);
  const rows = [
    ['المركز', Math.abs(siteMeta.centre_lat).toFixed(2) + '° S · ' + siteMeta.centre_lon.toFixed(1) + '° E'],
    ['المساحة', '15 × 15 km'],
    ['وسيط الارتفاع', fmt(siteMeta.elev_median) + ' m'],
    ['متوسط الميل', siteMeta.slope_mean.toFixed(1) + '°'],
    ['أعلى ميل', siteMeta.slope_max.toFixed(1) + '°'],
    ['مساحة تحت 10°', siteMeta.pct_under_10.toFixed(1) + '%'],
  ];
  if (s) {
    rows.push(['متوسط الإضاءة', (s.illum_mean * 100).toFixed(1) + '%']);
    rows.push(['رؤية الأرض', (s.earth_mean * 100).toFixed(1) + '%']);
  }
  $('siteInfo').innerHTML = '<div class="kv">' + rows.map(r =>
    '<div class="kv-row"><span class="k">' + r[0] + '</span><span class="v">' + r[1] + '</span></div>').join('') +
    '</div><a class="btn" style="margin-top:10px" href="' + (s ? s.key.toLowerCase().replace('site0', 'site-0').replace('site-', 'site-') : 'sites.html') + '.html">صفحة المنطقة</a>';
}

function sample(x, z) {
  const fi = (x + half) / spacing, fj = (z + half) / spacing;
  if (fi < 0 || fj < 0 || fi > N - 1 || fj > N - 1) return null;
  const i0 = Math.floor(fi), j0 = Math.floor(fj);
  const i1 = Math.min(N - 1, i0 + 1), j1 = Math.min(N - 1, j0 + 1);
  const ti = fi - i0, tj = fj - j0;
  const w00 = (1 - ti) * (1 - tj), w10 = ti * (1 - tj), w01 = (1 - ti) * tj, w11 = ti * tj;
  return {
    elev: elevArr[j0 * N + i0] * w00 + elevArr[j0 * N + i1] * w10 + elevArr[j1 * N + i0] * w01 + elevArr[j1 * N + i1] * w11,
    slope: slopeArr[j0 * N + i0] * w00 + slopeArr[j0 * N + i1] * w10 + slopeArr[j1 * N + i0] * w01 + slopeArr[j1 * N + i1] * w11,
  };
}
const worldY = (x, z) => { const s = sample(x, z); return s ? (s.elev - medianElev) * EXAG : null; };

function pick(ray) {
  const step = spacing * 0.8, maxT = 120000;
  let prevT = 0, prevH = worldY(ray.origin.x, ray.origin.z);
  let prevDiff = prevH === null ? null : ray.origin.y - prevH;
  for (let t = step; t <= maxT; t += step) {
    const x = ray.origin.x + ray.direction.x * t;
    const y = ray.origin.y + ray.direction.y * t;
    const z = ray.origin.z + ray.direction.z * t;
    const h = worldY(x, z);
    if (h === null) { prevDiff = null; prevT = t; continue; }
    const diff = y - h;
    if (prevDiff !== null && prevDiff > 0 && diff <= 0) {
      let lo = prevT, hi = t;
      for (let k = 0; k < 14; k++) {
        const m = (lo + hi) / 2;
        const my = ray.origin.y + ray.direction.y * m;
        const mh = worldY(ray.origin.x + ray.direction.x * m, ray.origin.z + ray.direction.z * m);
        if (mh === null) break;
        if (my - mh > 0) lo = m; else hi = m;
      }
      return { x: ray.origin.x + ray.direction.x * hi, z: ray.origin.z + ray.direction.z * hi };
    }
    prevDiff = diff; prevT = t;
  }
  return null;
}

function onPointer(ev) {
  if (!mesh) return;
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const hit = pick(raycaster.ray);
  if (!hit) { $('rElev').textContent = '—'; $('rSlope').textContent = '—'; $('rDist').textContent = '—'; return; }
  const s = sample(hit.x, hit.z);
  if (!s) return;
  $('rElev').textContent = fmt(s.elev) + ' م';
  $('rSlope').textContent = s.slope.toFixed(1) + '°';
  $('rDist').textContent = (Math.hypot(hit.x, hit.z) / 1000).toFixed(2) + ' كم';
}

function onResize() {
  const host = $('scene');
  const w = host.clientWidth, h = Math.max(1, host.clientHeight);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const dir = camera.position.clone().sub(controls.target).normalize();
  camera.position.copy(controls.target).addScaledVector(dir, fitDistance());
  controls.update();
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
