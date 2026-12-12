import * as T from 'three';
import { box } from './architecture.js';
import { canvasMap, printPlane, sans, serif } from './displays.js';
import { CELEBRITY_EPITAPHS } from './unit4-data.js';

// Subtle Web Audio pentatonic chime for star ignition & flower bloom
let audioCtx = null;
function playChime(freq = 523.25, gainLevel = 0.05) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.005, audioCtx.currentTime + 0.9);
    gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(gainLevel, audioCtx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 1.25);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 1.3);
  } catch { /* audio optional */ }
}

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

/**
 * Builds a high-craft sculpted botanical petal geometry with subtle cup curvature and tapered tip.
 */
function createPetalGeometry(length = 0.095, width = 0.042, curl = 0.022) {
  const geo = new T.PlaneGeometry(width, length, 4, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // -length/2 .. +length/2
    const t = Math.max(0, Math.min(1, (y + length / 2) / length)); // 0 at base, 1 at tip
    // Taper base & softly round the tip
    const profile = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const nx = x * (0.28 + 0.85 * profile);
    // Natural botanical arch & gentle cup
    const nz = Math.sin(t * Math.PI) * curl - (nx * nx) * 4.5 - t * t * curl * 0.45;
    pos.setXYZ(i, nx, y + length / 2, nz);
  }
  geo.computeVertexNormals();
  return geo;
}

function createLeafGeometry(length = 0.16, width = 0.036) {
  const geo = new T.PlaneGeometry(width, length, 3, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = (y + length / 2) / length;
    const profile = Math.sin(t * Math.PI);
    const nx = x * profile;
    const nz = Math.sin(t * Math.PI * 0.85) * 0.035 - t * t * 0.04;
    pos.setXYZ(i, nx, y + length / 2, nz);
  }
  geo.computeVertexNormals();
  return geo;
}

function createRadialGlowTexture(innerColor, outerColor) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.38, outerColor);
  g.addColorStop(1, 'rgba(255,245,220,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

const PETAL_PALETTES = [
  { outer: '#d99a3a', inner: '#efb954', emissive: '#8f5a12' }, // warm marigold
  { outer: '#e8dec8', inner: '#f7f1e3', emissive: '#786e58' }, // ivory anemone
  { outer: '#d69e94', inner: '#e8bdb4', emissive: '#7d4b43' }, // dusty sunset rose
  { outer: '#dfac6b', inner: '#f3cb8f', emissive: '#875b26' }, // apricot cosmos
  { outer: '#b8c4a6', inner: '#d7e0c8', emissive: '#56664a' }  // pale sage bloom
];

/**
 * Builds the 3 signature interactive 3D installations in Unit 4 («芳草年年»):
 * 1. Prominent «文字 → Prompt → 海报» Interactive Creation Station
 * 2. High-Craft Walk-Through 3D Flower Meadow (1 flower ↔ 1 epitaph + AIGC poster)
 * 3. Interactive Starlight Canopy (点亮记忆星穹)
 */
export function createUnit4Installations(world, { onToast }) {
  const root = new T.Group();
  root.name = 'unit4-installations';
  world.scene.add(root);

  // =========================================================================
  // 1. Prominent «文字 → Prompt → 意象海报» Interactive Creation Station
  // =========================================================================
  const kiosk = new T.Group();
  kiosk.position.set(37.55, 0, 4.92);
  kiosk.rotation.y = 2.74; // Local +Z faces north-northeast directly toward visitors in Unit 4

  const walnutMat = new T.MeshStandardMaterial({ color: '#6b5742', roughness: 0.72 });
  const brassMat = new T.MeshStandardMaterial({ color: '#b59d6f', roughness: 0.42, metalness: 0.48 });
  const stoneMat = new T.MeshStandardMaterial({ color: '#d8d2c3', roughness: 0.88 });

  // Architectural stone plinth + walnut console desk
  kiosk.add(box(1.52, 0.08, 0.72, stoneMat, 0, 0.04, 0));
  kiosk.add(box(1.06, 0.86, 0.44, walnutMat, 0, 0.51, 0.06));
  // Brass trim frame around console
  kiosk.add(box(1.12, 0.025, 0.50, brassMat, 0, 0.95, 0.06));

  // Slanted interactive glass console tablet
  const tabletCanvas = canvasMap(900, 520, (ctx, w, h) => {
    ctx.fillStyle = '#f3efe4';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#b9ad95';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.fillStyle = '#424d3c';
    ctx.font = '26px ' + sans;
    ctx.fillText('UNIT 4  ·  INTERACTIVE WORKSHOP', 52, 68);
    ctx.font = '56px ' + serif;
    ctx.fillStyle = '#272d25';
    ctx.fillText('文字 → Prompt → 意象海报', 52, 146);

    // 3 visual workflow cards
    const steps = [
      ['01 写下文字', '一句墓志铭或日常小事\n匹配 6 款开源中文字体'],
      ['02 意象 Prompt', 'AI 自动转译为视觉意象\n可编辑 Prompt 生成插画'],
      ['03 海报与花海', '叠加自由涂鸦生成海报\n贴上记忆墙并绽放花朵']
    ];
    steps.forEach(([t, d], i) => {
      const sx = 52 + i * 272;
      ctx.fillStyle = '#e7e2d3';
      ctx.fillRect(sx, 205, 250, 195);
      ctx.strokeStyle = '#c4beab';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, 205, 250, 195);
      ctx.fillStyle = '#424d3c';
      ctx.font = '27px ' + serif;
      ctx.fillText(t, sx + 20, 248);
      ctx.fillStyle = '#535a4d';
      ctx.font = '20px ' + sans;
      d.split('\n').forEach((ln, li) => ctx.fillText(ln, sx + 20, 298 + li * 34));
    });

    ctx.fillStyle = '#424d3c';
    ctx.fillRect(52, 424, 340, 52);
    ctx.fillStyle = '#faf8ee';
    ctx.font = '24px ' + sans;
    ctx.fillText('按 E 或点击 · 开启创作工坊 ↗', 76, 458);
  });
  const tabletGroup = new T.Group();
  tabletGroup.position.set(0, 1.02, 0.08);
  tabletGroup.rotation.x = 0.46;
  tabletGroup.add(box(0.86, 0.035, 0.50, brassMat, 0, -0.018, 0));
  const tabletFace = printPlane(0.82, 0.47, tabletCanvas);
  tabletFace.rotation.x = -Math.PI / 2;
  tabletFace.position.y = 0.002;
  tabletGroup.add(tabletFace);
  kiosk.add(tabletGroup);

  // Tall museum lightbox backdrop behind the console
  const backdropBoard = canvasMap(720, 1080, (ctx, w, h) => {
    ctx.fillStyle = '#384135';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c8b48955';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, w - 64, h - 64);
    ctx.fillStyle = '#dfd3b5';
    ctx.font = '24px ' + sans;
    ctx.fillText('芳草年年 · 核心互动装置', 64, 96);
    ctx.fillStyle = '#f6f2e7';
    ctx.font = '74px ' + serif;
    ctx.fillText('以字生象', 64, 210);
    ctx.fillText('以象留痕', 64, 304);
    ctx.strokeStyle = '#c8b489';
    ctx.beginPath();
    ctx.moveTo(64, 360);
    ctx.lineTo(240, 360);
    ctx.stroke();
    ctx.fillStyle = '#dcd6c4';
    ctx.font = '27px ' + sans;
    ['① 写下一句想被记住的话', '② 转译为视觉 Prompt 与 AIGC 插画', '③ 挑选开源字体或自由手绘涂鸦', '④ 生成专属海报，在花海绽放新花'].forEach((ln, i) => {
      ctx.fillText(ln, 64, 430 + i * 62);
    });
  });
  kiosk.add(box(1.36, 2.28, 0.07, brassMat, 0, 1.22, -0.24));
  const backdropPlane = printPlane(1.28, 2.20, backdropBoard);
  backdropPlane.position.set(0, 1.22, -0.203);
  kiosk.add(backdropPlane);

  // Warm overhead accent spotlight for the creation station
  const kioskLight = new T.SpotLight('#ffe8c4', 15, 6.5, 0.58, 0.65, 1.5);
  kioskLight.position.set(37.95, 3.45, 4.15);
  kioskLight.target.position.set(37.55, 1.0, 4.92);
  root.add(kioskLight, kioskLight.target);

  kiosk.userData.action = { kind: 'workshop', title: '开启「文字 → Prompt → 意象海报」创作台' };
  root.add(kiosk);
  world.targets.push(kiosk);

  // =========================================================================
  // 2. High-Craft Walk-Through 3D Flower Meadow (1 Flower ↔ 1 Epitaph Poster)
  // =========================================================================
  const meadowGroup = new T.Group();
  root.add(meadowGroup);

  const outerPetalGeo = createPetalGeometry(0.092, 0.044, 0.024);
  const midPetalGeo = createPetalGeometry(0.074, 0.036, 0.020);
  const innerPetalGeo = createPetalGeometry(0.052, 0.028, 0.015);
  const leafGeo = createLeafGeometry(0.16, 0.036);
  const stamenGeo = new T.SphereGeometry(0.026, 12, 10);
  const calyxGeo = new T.ConeGeometry(0.034, 0.05, 8);
  const stemMat = new T.MeshStandardMaterial({ color: '#556e4d', roughness: 0.78 });
  const leafMat = new T.MeshStandardMaterial({ color: '#617a56', roughness: 0.74, side: T.DoubleSide });
  const stamenMat = new T.MeshStandardMaterial({ color: '#f2c96b', emissive: '#b87f24', emissiveIntensity: 0.45, roughness: 0.5 });
  const petalGlowTex = createRadialGlowTexture('rgba(255,236,184,0.62)', 'rgba(235,190,110,0.18)');

  const paletteMats = PETAL_PALETTES.map(p => ({
    outer: new T.MeshStandardMaterial({ color: p.outer, emissive: p.emissive, emissiveIntensity: 0.12, roughness: 0.62, side: T.DoubleSide }),
    inner: new T.MeshStandardMaterial({ color: p.inner, emissive: p.emissive, emissiveIntensity: 0.18, roughness: 0.56, side: T.DoubleSide })
  }));

  // Soft mossy organic floor patches beneath flower clusters (no collision—walk right through!)
  const mossTex = createRadialGlowTexture('rgba(116,134,98,0.34)', 'rgba(138,150,114,0.14)');
  const mossMat = new T.MeshBasicMaterial({ map: mossTex, transparent: true, depthWrite: false, toneMapped: false });
  [
    [39.3, 2.25, 2.5], [41.7, 2.35, 2.6], [42.2, 4.15, 2.4],
    [39.6, 5.15, 2.3], [41.5, 5.85, 2.5]
  ].forEach(([mx, mz, mr]) => {
    const patch = new T.Mesh(new T.PlaneGeometry(mr, mr), mossMat);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(mx, 0.004, mz);
    meadowGroup.add(patch);
  });

  // Curated open-floor coordinates for walk-through meadow (avoiding bench [40.41, 3.87] & planters)
  const FLOWER_SLOTS = [
    [38.85, 2.10], [39.65, 2.45], [40.45, 2.05], [41.35, 2.20], [42.25, 2.15], [42.85, 2.75],
    [38.65, 3.10], [39.30, 3.45], [41.65, 3.25], [42.55, 3.55], [42.95, 4.10],
    [38.95, 4.45], [39.55, 4.95], [40.65, 5.10], [41.55, 4.85], [42.25, 5.45],
    [41.25, 6.05], [42.05, 6.35], [42.75, 6.10], [39.95, 2.95], [41.05, 2.75],
    [41.95, 4.25], [40.15, 5.40], [42.50, 2.95]
  ];

  const heroFlowers = []; // { group, head, glow, phase, baseY, spawnStart, note }

  function buildBotanicalFlower(x, z, note, paletteIdx, scale = 1, animateBloom = false) {
    const fg = new T.Group();
    fg.position.set(x, 0, z);

    const h = (0.48 + ((Math.abs(Math.sin(x * 13.7 + z * 7.3)) * 0.36))) * scale;
    const leanX = Math.sin(x * 5.1 + z * 3.7) * 0.07;
    const leanZ = Math.cos(x * 3.9 - z * 6.1) * 0.07;

    // Curved organic stem
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 0),
      new T.Vector3(leanX * 0.45, h * 0.45, leanZ * 0.45),
      new T.Vector3(leanX, h, leanZ)
    ]);
    const stem = new T.Mesh(new T.TubeGeometry(curve, 10, 0.009 * scale, 6, false), stemMat);
    fg.add(stem);

    // 3 slender arched leaves along stem
    for (let li = 0; li < 3; li++) {
      const t = 0.25 + li * 0.22;
      const pt = curve.getPoint(t);
      const leaf = new T.Mesh(leafGeo, leafMat);
      leaf.position.copy(pt);
      leaf.rotation.y = li * 2.15 + x;
      leaf.rotation.x = 0.72 + (li % 2) * 0.25;
      leaf.scale.setScalar(scale * (1.05 - li * 0.14));
      fg.add(leaf);
    }

    // Multi-layered botanical flower head (3 phyllotaxis whorls = 23 sculpted petals)
    const head = new T.Group();
    head.position.set(leanX, h, leanZ);
    head.rotation.set(leanZ * 1.4, x * 2.3, -leanX * 1.4);

    const calyx = new T.Mesh(calyxGeo, stemMat);
    calyx.position.y = -0.022;
    calyx.rotation.x = Math.PI;
    head.add(calyx);

    const pal = paletteMats[paletteIdx % paletteMats.length];
    const addWhorl = (count, geo, mat, tilt, yOff, angleOff) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + angleOff;
        const p = new T.Mesh(geo, mat);
        p.position.y = yOff;
        p.rotation.order = 'YXZ';
        p.rotation.y = a;
        p.rotation.x = tilt;
        head.add(p);
      }
    };
    addWhorl(9, outerPetalGeo, pal.outer, 1.24, 0.0, 0);
    addWhorl(8, midPetalGeo, pal.outer, 0.86, 0.008, 0.39);
    addWhorl(6, innerPetalGeo, pal.inner, 0.48, 0.015, 0.78);

    const stamen = new T.Mesh(stamenGeo, stamenMat);
    stamen.scale.set(1.15, 0.65, 1.15);
    stamen.position.y = 0.016;
    head.add(stamen);

    // Subtle soft warm halo sprite on the blossom
    const glowMat = new T.SpriteMaterial({
      map: petalGlowTex,
      transparent: true,
      opacity: 0.42,
      blending: T.AdditiveBlending,
      depthWrite: false
    });
    const glow = new T.Sprite(glowMat);
    glow.scale.set(0.32 * scale, 0.32 * scale, 1);
    glow.position.y = 0.04;
    head.add(glow);

    fg.add(head);

    if (note) {
      // Invisible generous hit cylinder for effortless gaze selection while walking through meadow
      const hit = new T.Mesh(
        new T.CylinderGeometry(0.16, 0.14, h + 0.18, 8),
        new T.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(leanX * 0.6, (h + 0.14) / 2, leanZ * 0.6);
      fg.add(hit);
      const snippet = (note.text || note.quote || '').slice(0, 14);
      fg.userData.action = {
        kind: 'flower',
        note,
        title: `采撷花语 · 「${snippet}${snippet.length >= 14 ? '…' : ''}」`
      };
      world.targets.push(fg);
    }

    if (animateBloom) {
      fg.scale.setScalar(0.01);
    }
    meadowGroup.add(fg);

    const rec = {
      group: fg,
      head,
      glow: glowMat,
      phase: x * 1.9 + z * 2.7,
      x,
      z,
      spawnStart: animateBloom ? performance.now() : null,
      note
    };
    heroFlowers.push(rec);
    return rec;
  }

  // Ambient smaller companion wildflowers & grass blades for lush natural density
  for (let i = 0; i < 26; i++) {
    const base = FLOWER_SLOTS[i % FLOWER_SLOTS.length];
    const ang = i * 2.399;
    const dist = 0.24 + (i % 4) * 0.11;
    buildBotanicalFlower(base[0] + Math.cos(ang) * dist, base[1] + Math.sin(ang) * dist, null, i + 1, 0.56 + (i % 3) * 0.1, false);
  }

  // Soft rising golden pollen motes over the meadow
  const pollenCount = 56;
  const pollenPos = new Float32Array(pollenCount * 3);
  for (let i = 0; i < pollenCount; i++) {
    pollenPos[i * 3] = 38.2 + ((i * 73) % 100) / 100 * 5.0;
    pollenPos[i * 3 + 1] = 0.2 + ((i * 41) % 100) / 100 * 2.2;
    pollenPos[i * 3 + 2] = 1.6 + ((i * 59) % 100) / 100 * 4.8;
  }
  const pollenGeo = new T.BufferGeometry();
  pollenGeo.setAttribute('position', new T.BufferAttribute(pollenPos, 3));
  const pollenMat = new T.PointsMaterial({
    size: 0.055,
    map: petalGlowTex,
    transparent: true,
    opacity: 0.72,
    blending: T.AdditiveBlending,
    depthWrite: false
  });
  const pollen = new T.Points(pollenGeo, pollenMat);
  meadowGroup.add(pollen);

  let usedSlots = 0;
  function populateMeadow(notes = []) {
    // Combine all 7 celebrity epitaph posters + contemporary/user notes
    const celebNotes = CELEBRITY_EPITAPHS.map(c => ({
      id: c.id,
      text: c.quote,
      original: c.original,
      author: c.author,
      year: c.year,
      story: c.story,
      imagery: c.imagery,
      prompt: c.prompt,
      color: c.color,
      font: c.font,
      ornament: c.ornament,
      image: { url: c.image, label: c.author.split('（')[0] + ' · AIGC 意象' },
      demo: true
    }));
    const combined = [...celebNotes, ...notes.filter(n => !n.demo), ...notes.filter(n => n.demo)];
    const count = Math.min(FLOWER_SLOTS.length, combined.length);
    for (let i = 0; i < count; i++) {
      const [fx, fz] = FLOWER_SLOTS[i];
      buildBotanicalFlower(fx, fz, combined[i], i, 1.0 + (i % 3) * 0.08, false);
    }
    usedSlots = count;
  }

  function sproutFlower(note) {
    const slot = FLOWER_SLOTS[usedSlots % FLOWER_SLOTS.length];
    const jitter = usedSlots >= FLOWER_SLOTS.length ? 0.36 : 0;
    const ang = usedSlots * 1.7;
    const fx = slot[0] + Math.cos(ang) * jitter;
    const fz = slot[1] + Math.sin(ang) * jitter;
    usedSlots++;
    buildBotanicalFlower(fx, fz, note, usedSlots, 1.15, true);
    playChime(PENTATONIC[usedSlots % PENTATONIC.length], 0.055);
  }

  // =========================================================================
  // 3. Interactive Starlight Canopy («记忆星穹 · 点亮星星»)
  // =========================================================================
  const starGroup = new T.Group();
  root.add(starGroup);

  const starGeo = new T.OctahedronGeometry(0.052, 0);
  const starGlowTex = createRadialGlowTexture('rgba(255,248,214,0.95)', 'rgba(244,205,124,0.35)');
  const stars = [];
  let litCount = 0;

  const STAR_LINES = [
    '一颗星亮起，回应地面的花海。',
    '所有被认真记住的瞬间，都会在夜空留光。',
    '微光虽小，足以照见有限生命里的温柔。',
    '愿你也被这样安静而长久地记起。',
    '星光落向芳草，春风又一年。'
  ];

  for (let i = 0; i < 24; i++) {
    const sx = 37.2 + ((i * 37 + 11) % 100) / 100 * 6.4;
    const sz = 0.5 + ((i * 53 + 19) % 100) / 100 * 5.6;
    const sy = 2.72 + ((i * 29) % 100) / 100 * 0.62;

    const sg = new T.Group();
    sg.position.set(sx, sy, sz);

    const mat = new T.MeshStandardMaterial({
      color: '#d8d2be',
      emissive: '#8f8465',
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.4
    });
    const core = new T.Mesh(starGeo, mat);
    sg.add(core);

    const haloMat = new T.SpriteMaterial({
      map: starGlowTex,
      transparent: true,
      opacity: 0.25,
      blending: T.AdditiveBlending,
      depthWrite: false
    });
    const halo = new T.Sprite(haloMat);
    halo.scale.set(0.28, 0.28, 1);
    sg.add(halo);

    // Ephemeral vertical thread of light down toward the flower meadow (shown when lit)
    const beamGeo = new T.CylinderGeometry(0.002, 0.012, sy - 0.55, 6);
    const beamMat = new T.MeshBasicMaterial({
      color: '#f4d998',
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false
    });
    const beam = new T.Mesh(beamGeo, beamMat);
    beam.position.y = -(sy - 0.55) / 2;
    sg.add(beam);

    // Hit sphere for comfortable upward gazing
    const hit = new T.Mesh(
      new T.SphereGeometry(0.22, 8, 8),
      new T.MeshBasicMaterial({ visible: false })
    );
    sg.add(hit);

    const starRec = { id: i, group: sg, core, mat, halo, haloMat, beamMat, baseY: sy, lit: false, litAt: 0 };
    sg.userData.action = {
      kind: 'star',
      star: starRec,
      title: '点亮记忆之星'
    };
    starGroup.add(sg);
    world.targets.push(sg);
    stars.push(starRec);
  }

  function igniteStar(starRec, silent = false) {
    if (!starRec) return;
    if (!starRec.lit) {
      starRec.lit = true;
      starRec.litAt = performance.now();
      litCount++;
      starRec.mat.color.set('#fff5d4');
      starRec.mat.emissive.set('#f5c96a');
      starRec.mat.emissiveIntensity = 1.6;
      starRec.group.userData.action.title = `已点亮的记忆之星（${litCount} / ${stars.length}）`;
      if (!silent) {
        playChime(PENTATONIC[litCount % PENTATONIC.length], 0.06);
        const line = STAR_LINES[litCount % STAR_LINES.length];
        onToast?.(`✦ 已点亮第 ${litCount} 颗记忆之星 · ${line}`);
      }
    } else if (!silent) {
      playChime(PENTATONIC[starRec.id % PENTATONIC.length], 0.04);
      onToast?.(`✦ 这颗星已为你亮起（共 ${litCount} / ${stars.length} 颗）`);
    }
  }

  function igniteNextStar() {
    const next = stars.find(s => !s.lit);
    if (next) igniteStar(next, true);
  }

  // Pre-light 3 gentle stars so visitors immediately notice the Starlight Canopy overhead
  igniteStar(stars[2], true);
  igniteStar(stars[9], true);
  igniteStar(stars[17], true);

  return {
    populateMeadow,
    sproutFlower,
    igniteStar,
    igniteNextStar,
    tick(now, dt, cameraPos) {
      const t = now * 0.001;
      // Animate flowers: gentle breeze sway, proximity brightness, and spring-bloom for newly sprouted flowers
      for (const f of heroFlowers) {
        if (f.spawnStart) {
          const u = Math.min(1, (now - f.spawnStart) / 950);
          const s = 1 - Math.pow(1 - u, 3);
          f.group.scale.setScalar(Math.max(0.01, s));
          if (u === 1) f.spawnStart = null;
        }
        const sway = Math.sin(t * 1.15 + f.phase) * 0.045;
        f.group.rotation.z = sway;
        f.group.rotation.x = Math.cos(t * 0.9 + f.phase) * 0.03;

        if (cameraPos) {
          const dist = Math.hypot(cameraPos.x - f.x, cameraPos.z - f.z);
          const near = Math.max(0, 1 - dist / 2.2);
          f.glow.opacity = 0.34 + near * 0.45 + Math.sin(t * 2 + f.phase) * 0.06;
        }
      }

      // Gently drift pollen motes upward
      const arr = pollenGeo.attributes.position.array;
      for (let i = 0; i < pollenCount; i++) {
        arr[i * 3 + 1] += dt * 0.11;
        arr[i * 3] += Math.sin(t * 0.7 + i) * dt * 0.04;
        if (arr[i * 3 + 1] > 2.55) arr[i * 3 + 1] = 0.22;
      }
      pollenGeo.attributes.position.needsUpdate = true;

      // Animate starlight canopy
      for (const s of stars) {
        s.group.position.y = s.baseY + Math.sin(t * 0.85 + s.id * 1.3) * 0.055;
        s.core.rotation.y = t * 0.45 + s.id;
        if (s.lit) {
          const pulse = 0.78 + Math.sin(t * 2.4 + s.id) * 0.16;
          s.haloMat.opacity = pulse;
          s.halo.scale.setScalar(0.48 + Math.sin(t * 2.4 + s.id) * 0.06);
          const age = (now - s.litAt) / 1000;
          s.beamMat.opacity = age < 3.5 ? Math.max(0.06, 0.34 * (1 - age / 3.5)) : 0.05;
        } else {
          s.haloMat.opacity = 0.18 + Math.sin(t * 1.4 + s.id) * 0.08;
        }
      }
    }
  };
}
