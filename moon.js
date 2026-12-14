/* LUNA NAVIGATOR — realistic 3D Moon (three.js, bundled locally) */
import * as THREE from 'three';
import { OrbitControls } from './OrbitControls.js';

const host = document.getElementById('moon');
if (host) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
  camera.position.set(0.05, 0.34, 4.15);

  /* --- star field --- */
  function stars(count, radius, size, opacity) {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = radius * (0.85 + Math.random() * 0.3);
      const s = Math.sqrt(1 - u * u);
      pos[i * 3] = r * s * Math.cos(th);
      pos[i * 3 + 1] = r * u;
      pos[i * 3 + 2] = r * s * Math.sin(th);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: 0xaecbe6, size, sizeAttenuation: true, transparent: true, opacity, depthWrite: false });
    scene.add(new THREE.Points(g, m));
  }
  stars(1400, 40, 0.075, 0.85);
  stars(420, 40, 0.14, 0.55);

  /* --- moon --- */
  const loader = new THREE.TextureLoader();
  const color = loader.load('moon_2k.jpg');
  color.colorSpace = THREE.SRGBColorSpace;
  color.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const bump = loader.load('moon_2k.jpg');
  bump.colorSpace = THREE.NoColorSpace;

  const geo = new THREE.SphereGeometry(1, 160, 110);
  const mat = new THREE.MeshStandardMaterial({
    map: color, bumpMap: bump, bumpScale: 0.35, roughness: 1, metalness: 0
  });
  const moon = new THREE.Mesh(geo, mat);
  moon.rotation.y = -Math.PI / 2;   /* near side toward the camera */
  moon.rotation.z = -0.19;          /* slight axial tilt */
  scene.add(moon);

  const sun = new THREE.DirectionalLight(0xfff6e8, 3.5);
  sun.position.set(-2.6, 0.9, 2.4);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x8fb4d8, 0.10);
  fill.position.set(2.4, -0.8, -1.6);
  scene.add(fill);
  scene.add(new THREE.AmbientLight(0x22303f, 0.35));

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.rotateSpeed = 0.45;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minPolarAngle = Math.PI * 0.18;
  controls.maxPolarAngle = Math.PI * 0.82;
  controls.autoRotate = !reduce;
  controls.autoRotateSpeed = 0.32;

  let userMoved = false;
  controls.addEventListener('start', () => { userMoved = true; });

  function resize() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    /* keep the whole disc inside short/portrait bands (phone hero) */
    const want = (w / h) < 1.6 ? 5.75 : 4.15;
    if (!userMoved) { camera.position.z = want; controls.update(); }
  }
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(host);
  else window.addEventListener('resize', resize);

  let visible = true, raf = 0;
  if (window.IntersectionObserver) {
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0.02 }).observe(host);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else tick(); });

  function tick() {
    raf = requestAnimationFrame(tick);
    if (!visible || document.hidden) return;
    controls.update();
    renderer.render(scene, camera);
  }
  tick();
}
