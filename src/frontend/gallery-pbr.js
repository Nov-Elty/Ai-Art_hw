import * as T from 'three';

/**
 * Generates a warm contemporary art museum IBL environment map via PMREMGenerator.
 * Gives brushed brass, museum glass, honed terrazzo floors, and dark walnut genuine soft reflections.
 */
export function createMuseumEnvironment(renderer) {
  const pmrem = new T.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new T.Scene();
  envScene.background = new T.Color('#d8d3c6');

  // Soft architectural room shell inside the reflection probe
  const wallMat = new T.MeshBasicMaterial({ color: '#dfd9cb', side: T.BackSide });
  envScene.add(new T.Mesh(new T.BoxGeometry(20, 8, 20), wallMat));

  // Warm overhead skylight strips (creates realistic museum ceiling reflections on floor & glass)
  const stripMat = new T.MeshBasicMaterial({ color: '#fff8ea' });
  const warmMat = new T.MeshBasicMaterial({ color: '#ffecd0' });
  const coolMat = new T.MeshBasicMaterial({ color: '#eaf0f6' });

  for (const z of [-5.5, 0, 5.5]) {
    const strip = new T.Mesh(new T.PlaneGeometry(14, 1.4), stripMat);
    strip.position.set(0, 3.85, z);
    strip.rotation.x = Math.PI / 2;
    envScene.add(strip);
  }
  // Soft warm accent reflections on walls (mimics sunlit gallery walls)
  const sideA = new T.Mesh(new T.PlaneGeometry(12, 3.2), warmMat);
  sideA.position.set(0, 0.8, -9.8);
  envScene.add(sideA);

  const sideB = new T.Mesh(new T.PlaneGeometry(10, 2.8), coolMat);
  sideB.position.set(-9.8, 1.0, 0);
  sideB.rotation.y = Math.PI / 2;
  envScene.add(sideB);

  const darkFloor = new T.Mesh(new T.PlaneGeometry(20, 20), new T.MeshBasicMaterial({ color: '#a89f8d' }));
  darkFloor.position.y = -3.9;
  darkFloor.rotation.x = -Math.PI / 2;
  envScene.add(darkFloor);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

function makeRng(seed = 113) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * High-craft 1024x1024 Honed Museum Terrazzo / Travertine Stone Floor PBR Set
 * Returns { map, bumpMap, roughnessMap }
 */
export function createTerrazzoPBR(repeatX = 16, repeatY = 6) {
  const S = 1024;
  const rng = makeRng(409);

  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cMap.height = cBump.width = cBump.height = cRough.width = cRough.height = S;

  const ctx = cMap.getContext('2d');
  const bCtx = cBump.getContext('2d');
  const rCtx = cRough.getContext('2d');

  // Warm honed travertine-limestone base
  ctx.fillStyle = '#d3cbb9';
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);
  // Satin honed sheen (roughness ~ 0.34 - 0.48)
  rCtx.fillStyle = '#686868';
  rCtx.fillRect(0, 0, S, S);

  // Subtle multi-slab tonal variation (2x2 large museum stone slabs per tile)
  const half = S / 2;
  const slabTones = ['#d5cdbc', '#cfc6b4', '#d1c9b7', '#d7d0bf'];
  for (let sy = 0; sy < 2; sy++) {
    for (let sx = 0; sx < 2; sx++) {
      ctx.fillStyle = slabTones[sy * 2 + sx];
      ctx.fillRect(sx * half, sy * half, half, half);
      // Soft mineral clouding inside each stone slab
      for (let k = 0; k < 22; k++) {
        const gx = sx * half + rng() * half;
        const gy = sy * half + rng() * half;
        const gr = 40 + rng() * 110;
        const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, gr);
        const shade = rng() > 0.5 ? 'rgba(255,250,238,0.065)' : 'rgba(130,118,98,0.055)';
        g.addColorStop(0, shade);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(sx * half, sy * half, half, half);
      }
    }
  }

  // Subtle horizontal travertine veining
  for (let i = 0; i < 90; i++) {
    const y = rng() * S;
    ctx.strokeStyle = rng() > 0.45 ? 'rgba(148,136,115,0.09)' : 'rgba(248,244,232,0.11)';
    ctx.lineWidth = 1 + rng() * 3.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(S * 0.33, y + (rng() - 0.5) * 28, S * 0.66, y + (rng() - 0.5) * 28, S, y + (rng() - 0.5) * 14);
    ctx.stroke();
  }

  // Fine architectural terrazzo mineral aggregate flecks (warm quartz, limestone, slate)
  const chipColors = ['#e8e1d2', '#b9ae99', '#9b917d', '#c7bda8', '#dfd7c6', '#8a8272'];
  for (let i = 0; i < 4200; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const sz = 1 + rng() * 3.4;
    ctx.fillStyle = chipColors[Math.floor(rng() * chipColors.length)];
    ctx.globalAlpha = 0.28 + rng() * 0.32;
    ctx.beginPath();
    ctx.ellipse(x, y, sz, sz * (0.5 + rng() * 0.6), rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();

    // Mineral flecks have slightly different sheen & micro-height
    rCtx.fillStyle = rng() > 0.5 ? '#525252' : '#7a7a7a';
    rCtx.fillRect(x, y, sz, sz);
    bCtx.fillStyle = rng() > 0.5 ? '#8a8a8a' : '#767676';
    bCtx.fillRect(x, y, sz * 0.8, sz * 0.8);
  }
  ctx.globalAlpha = 1;

  // Crisp precision beveled grout joints (every 512px)
  const drawSeam = (pos, vertical) => {
    ctx.fillStyle = 'rgba(118,110,95,0.48)';
    bCtx.fillStyle = '#363636';
    rCtx.fillStyle = '#c8c8c8';
    if (vertical) {
      ctx.fillRect(pos - 1, 0, 2, S);
      bCtx.fillRect(pos - 1, 0, 3, S);
      rCtx.fillRect(pos - 2, 0, 4, S);
      ctx.fillStyle = 'rgba(255,252,244,0.22)';
      ctx.fillRect(pos + 1, 0, 1, S);
    } else {
      ctx.fillRect(0, pos - 1, S, 2);
      bCtx.fillRect(0, pos - 1, S, 3);
      rCtx.fillRect(0, pos - 2, S, 4);
      ctx.fillStyle = 'rgba(255,252,244,0.22)';
      ctx.fillRect(0, pos + 1, S, 1);
    }
  };
  drawSeam(1, true);
  drawSeam(half, true);
  drawSeam(1, false);
  drawSeam(half, false);

  const cfg = (canvas, isColor) => {
    const tex = new T.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 8;
    return tex;
  };

  return {
    map: cfg(cMap, true),
    bumpMap: cfg(cBump, false),
    roughnessMap: cfg(cRough, false)
  };
}

/**
 * Venetian Lime-Plaster Gallery Wall PBR Set (troweled warmth + subtle grain, zero cheap flat look)
 */
export function createPlasterPBR(baseHex = '#ddd6c7', seed = 77) {
  const S = 512;
  const rng = makeRng(seed);
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cMap.height = cBump.width = cBump.height = S;
  const ctx = cMap.getContext('2d');
  const bCtx = cBump.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);

  // Ultra-subtle architectural limewash sweep (silky travertine plaster, zero blotchy spots)
  for (let i = 0; i < 42; i++) {
    const x = rng() * S, y = rng() * S, r = 90 + rng() * 140;
    const g = ctx.createRadialGradient(x, y, 8, x, y, r);
    const light = rng() > 0.5;
    g.addColorStop(0, light ? 'rgba(255,252,244,0.018)' : 'rgba(72,64,52,0.016)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  }

  // Fine mineral plaster micro-grain
  const img = ctx.getImageData(0, 0, S, S);
  const bImg = bCtx.getImageData(0, 0, S, S);
  for (let i = 0; i < S * S; i++) {
    const n = (rng() - 0.5) * 6.5;
    const idx = i * 4;
    img.data[idx] = Math.min(255, Math.max(0, img.data[idx] + n));
    img.data[idx + 1] = Math.min(255, Math.max(0, img.data[idx + 1] + n));
    img.data[idx + 2] = Math.min(255, Math.max(0, img.data[idx + 2] + n));
    const bn = Math.min(255, Math.max(0, 128 + n * 2.4));
    bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bn;
  }
  ctx.putImageData(img, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new T.CanvasTexture(cMap);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 8;

  const bumpMap = new T.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping;
  bumpMap.anisotropy = 8;

  return { map, bumpMap };
}

/**
 * Fine Architectural Walnut / Oak Millwork Wood Grain PBR Set
 */
export function createWoodPBR(baseHex = '#a68259', grainHex = '#7c5d3c', seed = 211) {
  const S = 512;
  const rng = makeRng(seed);
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cMap.height = cBump.width = cBump.height = S;
  const ctx = cMap.getContext('2d');
  const bCtx = cBump.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y++) {
    const wave = Math.sin(y * 0.065) * 0.5 + Math.sin(y * 0.19 + Math.sin(y * 0.03) * 2) * 0.5;
    ctx.fillStyle = wave > 0 ? 'rgba(255,244,224,0.06)' : 'rgba(42,26,12,0.08)';
    ctx.fillRect(0, y, S, 1);
    const bVal = Math.round(128 + wave * 18);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(0, y, S, 1);
  }

  // Fine longitudinal wood pores & cathedral fibers
  ctx.strokeStyle = grainHex;
  for (let i = 0; i < 160; i++) {
    const y = rng() * S;
    ctx.globalAlpha = 0.08 + rng() * 0.14;
    ctx.lineWidth = 0.8 + rng() * 1.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(S * 0.3, y + (rng() - 0.5) * 10, S * 0.7, y + (rng() - 0.5) * 10, S, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const map = new T.CanvasTexture(cMap);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 8;

  const bumpMap = new T.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping;
  bumpMap.anisotropy = 8;

  return { map, bumpMap };
}
