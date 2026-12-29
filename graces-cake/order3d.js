// Grace's Cake order preview: a soft, rounded cake in three-quarter view, with the customer's words piped on top.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export function startOrder(stage, canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  cam.position.set(0, 3.1, 5.4);
  const ctl = new OrbitControls(cam, canvas); ctl.target.set(0, 0.38, 0); ctl.enableZoom = false; ctl.enablePan = false; ctl.enableDamping = true;
  ctl.minPolarAngle = 0.55; ctl.maxPolarAngle = 1.2; ctl.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches; ctl.autoRotateSpeed = 0.6;

  // fine buttercream texture as a bump map
  const nc = document.createElement('canvas'); nc.width = nc.height = 256; const ng = nc.getContext('2d');
  for (let i = 0; i < 6000; i++) { const v = 110 + Math.random() * 60 | 0; ng.fillStyle = `rgb(${v},${v},${v})`; ng.fillRect(Math.random() * 256, Math.random() * 256, 3, 2); }
  const bump = new THREE.CanvasTexture(nc); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(3, 2);

  const frost = new THREE.MeshPhysicalMaterial({ color: '#f3e4cf', roughness: 0.5, sheen: 0.6, sheenColor: '#ffffff', sheenRoughness: 0.6, bumpMap: bump, bumpScale: 0.25, clearcoat: 0.05 });
  const ganache = new THREE.MeshPhysicalMaterial({ color: '#2a130a', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 });
  const board = new THREE.MeshPhysicalMaterial({ color: '#efe7dd', roughness: 0.3, clearcoat: 0.4 });
  const gold = new THREE.MeshStandardMaterial({ color: '#c9a150', metalness: 1, roughness: 0.3 });

  // a tier: lathe of a profile with a rounded top edge, so there are no hard corners
  function tierGeo(r, h, rb = 0.12) {
    const p = [new THREE.Vector2(0, 0), new THREE.Vector2(r - 0.02, 0), new THREE.Vector2(r, 0.03)];
    for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI / 2; p.push(new THREE.Vector2(r - rb + rb * Math.cos(t), h - rb + rb * Math.sin(t))); }
    p.push(new THREE.Vector2(0, h)); return new THREE.LatheGeometry(p, 128);
  }
  const root = new THREE.Group(); scene.add(root);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.42, 0.06, 96), board); plate.position.y = 0.03; plate.receiveShadow = plate.castShadow = true; root.add(plate);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.44, 0.012, 8, 128), gold); rim.rotation.x = Math.PI / 2; rim.position.y = 0.06; root.add(rim);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.22 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const key = new THREE.DirectionalLight('#fff1dc', 2.2); key.position.set(-2.5, 5, 3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6;
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); scene.add(key);
  const rimL = new THREE.DirectionalLight('#ffc48a', 1.4); rimL.position.set(3, 2.5, -3); scene.add(rimL);
  scene.add(new THREE.HemisphereLight('#fff6ea', '#8a6a52', 0.5));

  const cakeG = new THREE.Group(); root.add(cakeG);
  let topY = 0, topR = 1;
  // piped words: drawn on a canvas as raised icing, laid on the top tier; the same canvas gives the relief
  const tc = document.createElement('canvas'); tc.width = tc.height = 1024; const tg = tc.getContext('2d');
  const tmap = new THREE.CanvasTexture(tc); tmap.colorSpace = THREE.SRGBColorSpace; tmap.anisotropy = 4;
  const textMat = new THREE.MeshStandardMaterial({ map: tmap, transparent: true, roughness: 0.35, bumpMap: tmap, bumpScale: 3, depthWrite: false });
  const textMesh = new THREE.Mesh(new THREE.CircleGeometry(1, 64), textMat); textMesh.rotation.x = -Math.PI / 2; cakeG.add(textMesh);
  const ICING = { white: ['#fffaf2', '#d9cbb8'], chocolate: ['#4a2616', '#24110a'], pink: ['#f2a7b8', '#c97b8c'], gold: ['#e2bd62', '#9c7a2c'] };
  const FONTS = { cursive: '"Great Vibes", "Brush Script MT", cursive', plain: '700 "Playfair Display", Georgia, serif' };
  function drawText(words, style, icing) {
    const [fill, shade] = ICING[icing] || ICING.white; tg.clearRect(0, 0, 1024, 1024);
    const lines = splitLines(words.trim() || ' ', 16);
    let size = style === 'cursive' ? 230 : 150; const fam = style === 'cursive' ? FONTS.cursive : FONTS.plain.replace(/^700 /, '');
    const weight = style === 'cursive' ? '400' : '700';
    const fit = () => { tg.font = `${weight} ${size}px ${fam}`; return Math.max(...lines.map(l => tg.measureText(l).width)); };
    while ((fit() > 880 || lines.length * size * 1.05 > 700) && size > 30) size -= 6;
    tg.textAlign = 'center'; tg.textBaseline = 'middle'; tg.lineJoin = 'round';
    const lh = size * (style === 'cursive' ? 0.95 : 1.1), y0 = 512 - (lines.length - 1) * lh / 2;
    lines.forEach((l, i) => {
      const y = y0 + i * lh;
      tg.lineWidth = size * 0.07; tg.strokeStyle = 'rgba(40,20,10,.35)'; tg.strokeText(l, 512 + size * 0.03, y + size * 0.04); // shadow under the piping
      tg.strokeStyle = shade; tg.lineWidth = size * 0.06; tg.strokeText(l, 512, y);
      tg.fillStyle = fill; tg.fillText(l, 512, y);
      tg.lineWidth = size * 0.018; tg.strokeStyle = 'rgba(255,255,255,.55)'; tg.strokeText(l, 512 - size * 0.012, y - size * 0.016); // light on the bead
    });
    tmap.needsUpdate = true;
  }
  function splitLines(s, max) { const w = s.split(/\s+/), out = []; let cur = ''; for (const x of w) { if ((cur + ' ' + x).trim().length > max && cur) { out.push(cur); cur = x; } else cur = (cur + ' ' + x).trim(); } if (cur) out.push(cur); return out.slice(0, 3); }

  const FINISH = { 'Chocolate drip': '#f3e4cf', 'Smooth cream': '#f6ecdf', 'Blush pink': '#f2d3cf', 'Chocolate coat': '#6e3c22' };
  function build(tiers, finish) {
    cakeG.children.filter(c => c !== textMesh).forEach(c => { cakeG.remove(c); c.geometry?.dispose(); });
    frost.color.set(FINISH[finish] || FINISH['Smooth cream']);
    let y = 0.06, r = 1.05;
    for (let i = 0; i < tiers; i++) {
      const h = i === 0 ? 0.95 : 0.78; const m = new THREE.Mesh(tierGeo(r, h), frost); m.position.y = y; m.castShadow = m.receiveShadow = true; cakeG.add(m);
      if (i === tiers - 1 && finish === 'Chocolate drip') addDrip(r, y + h);
      if (finish !== 'Chocolate drip') { // a piped bead border at the base of each tier
        const bead = new THREE.Mesh(new THREE.TorusGeometry(r + 0.005, 0.035, 10, 160), frost); bead.rotation.x = Math.PI / 2; bead.position.y = y + 0.035; cakeG.add(bead);
      }
      topY = y + h; topR = r; y += h; r *= 0.7;
    }
    textMesh.scale.setScalar(topR * 0.9); textMesh.position.y = topY + (finish === 'Chocolate drip' ? 0.032 : 0.004);
  }
  function addDrip(r, top) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.07, r - 0.07, 0.04, 96), ganache); cap.position.y = top + 0.01; cakeG.add(cap);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(r - 0.07, 0.05, 16, 160), ganache); lip.rotation.x = Math.PI / 2; lip.position.y = top - 0.005; lip.scale.z = 0.8; cakeG.add(lip);
    const n = 26;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + (i % 3) * 0.05, L = 0.12 + ((i * 37) % 9) / 9 * 0.32, w = 0.03 + ((i * 13) % 5) * 0.004;
      // a teardrop: thin under the lip, a round bead at the end
      const prof = [new THREE.Vector2(0, 0.02), new THREE.Vector2(w * 1.1, 0.02), new THREE.Vector2(w, -L * 0.4), new THREE.Vector2(w * 0.85, -L + w * 1.6),
        new THREE.Vector2(w * 1.25, -L + w * 0.6), new THREE.Vector2(w * 0.9, -L - w * 0.5), new THREE.Vector2(0, -L - w * 0.9)].reverse();
      const d = new THREE.Mesh(new THREE.LatheGeometry(prof, 16), ganache);
      d.position.set(Math.cos(a) * (r - w * 0.4), top - 0.01, Math.sin(a) * (r - w * 0.4)); d.scale.z = 0.7; d.rotation.y = -a; d.castShadow = true; cakeG.add(d);
    }
  }
  const lay = () => { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.position.setLength(w / h < 0.9 ? 9.4 : 7.4); cam.updateProjectionMatrix(); };
  new ResizeObserver(lay).observe(stage); lay();
  let vis = true; new IntersectionObserver(es => es.forEach(e => vis = e.isIntersecting)).observe(stage);
  renderer.setAnimationLoop(() => { if (!vis) return; ctl.update(); renderer.render(scene, cam); });
  return { build, drawText };
}
