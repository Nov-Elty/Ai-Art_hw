import {botanicals} from './botanicals.js';
import * as T from 'three';
import {buildDaylight,focusLight} from './daylight.js';
import { layout } from './data/layout.js';
import { furnishReadingCorner } from './reading-corner.js';
import { structures } from './spatial.js';
import { createTerrazzoPBR, createPlasterPBR, createWoodPBR } from './gallery-pbr.js';

export function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

const plasterTile=2.2;
const wallUV={
  generateTopUV(_geometry,vertices,...corners){
    return corners.map(i=>new T.Vector2(vertices[3*i]/plasterTile,-vertices[3*i+1]/plasterTile));
  },
  generateSideWallUV(_geometry,vertices,a,b,c,d){
    const dx=vertices[3*b]-vertices[3*a],dz=vertices[3*b+1]-vertices[3*a+1];
    const orientation=dx<0 || (dx===0 && dz<0) ? -1 : 1;
    const length=Math.hypot(dx,dz)*plasterTile;
    return [a,b,c,d].map(i=>new T.Vector2(
      orientation*(vertices[3*i]*dx+vertices[3*i+1]*dz)/length,
      vertices[3*i+2]/plasterTile
    ));
  }
};

/**
 * Builds an architectural wall ribbon with smooth continuous normals on curved walls
 * and undistorted world-scale UVs so Venetian plaster grain wraps seamlessly without faceting.
 */
export function ribbon(wall, faceMat, capMat) {
  const pts = wall.points.map(([x, z]) => new T.Vector2(x, z));
  const nPts = pts.length;
  const normals = pts.slice(1).map((b, i) => {
    const d = b.clone().sub(pts[i]).normalize();
    return new T.Vector2(-d.y, d.x);
  });
  const edges = pts.map((p, i) => {
    const a = normals[Math.max(0, i - 1)];
    const b = normals[Math.min(i, normals.length - 1)];
    const sum = a.clone().add(b).normalize();
    const miter = wall.thickness / 2 / Math.max(0.5, sum.dot(b));
    const off = sum.multiplyScalar(miter);
    return [p.clone().add(off), p.clone().sub(off)];
  });

  // For straight or short walls, keep clean crisp ExtrudeGeometry (sharp 90° architectural corners)
  if (nPts <= 6) {
    const outline = [...edges.map(p => p[0]), ...edges.map(p => p[1]).reverse()];
    const geo = new T.ExtrudeGeometry(
      new T.Shape(outline.map(p => new T.Vector2(p.x, -p.y))),
      { depth: wall.height, bevelEnabled: false, curveSegments: 1, UVGenerator:wallUV }
    );
    const mesh = new T.Mesh(geo, [capMat, faceMat]);
    mesh.rotation.x = -Math.PI / 2;
    mesh.name = wall.id;
    return mesh;
  }

  // For curved walls (> 6 pts), build smooth-normal side surfaces + clean top cap (eliminates vertical polygon faceting!)
  const h = wall.height;
  const positions = [];
  const uvArr = [];
  const normArr = [];
  const indices = [];

  const pushSide = (sideIdx, flip) => {
    const baseV = positions.length / 3;
    let dist = 0;
    for (let i = 0; i < nPts; i++) {
      if (i > 0) dist += edges[i][sideIdx].distanceTo(edges[i - 1][sideIdx]);
      const p = edges[i][sideIdx];
      // Smooth averaged normal along the curve
      const nA = normals[Math.max(0, i - 1)];
      const nB = normals[Math.min(i, normals.length - 1)];
      const n = nA.clone().add(nB).normalize();
      const s = flip ? -1 : 1;
      // Bottom vertex & Top vertex
      positions.push(p.x, 0, p.y, p.x, h, p.y);
      normArr.push(n.x * s, 0, n.y * s, n.x * s, 0, n.y * s);
      uvArr.push(dist / plasterTile, 0, dist / plasterTile, h / plasterTile);
    }
    for (let i = 0; i < nPts - 1; i++) {
      const a = baseV + i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (!flip) indices.push(a, c, b, b, c, d);
      else indices.push(a, b, c, b, d, c);
    }
  };

  pushSide(0, false);
  pushSide(1, true);

  // Clean end caps at i = 0 and i = nPts - 1
  const pushEnd = (p0, p1, nx, nz) => {
    const base = positions.length / 3;
    const len = p0.distanceTo(p1);
    positions.push(p0.x, 0, p0.y, p1.x, 0, p1.y, p0.x, h, p0.y, p1.x, h, p1.y);
    for (let k = 0; k < 4; k++) normArr.push(nx, 0, nz);
    uvArr.push(0, 0, len / plasterTile, 0, 0, h / plasterTile, len / plasterTile, h / plasterTile);
    indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  };
  const d0 = pts[0].clone().sub(pts[1]).normalize();
  pushEnd(edges[0][1], edges[0][0], d0.x, d0.y);
  const dEnd = pts[nPts - 1].clone().sub(pts[nPts - 2]).normalize();
  pushEnd(edges[nPts - 1][0], edges[nPts - 1][1], dEnd.x, dEnd.y);

  const sideGeo = new T.BufferGeometry();
  sideGeo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  sideGeo.setAttribute('normal', new T.Float32BufferAttribute(normArr, 3));
  sideGeo.setAttribute('uv', new T.Float32BufferAttribute(uvArr, 2));
  sideGeo.setIndex(indices);

  // Top cap strip (assigned to material group 0 so setPlan(true) cuts the top cap cleanly!)
  const capPositions = [];
  const capNormals = [];
  const capUvs = [];
  const capIndices = [];
  for (let i = 0; i < nPts; i++) {
    const e0 = edges[i][0], e1 = edges[i][1];
    capPositions.push(e0.x, h, e0.y, e1.x, h, e1.y);
    capNormals.push(0, 1, 0, 0, 1, 0);
    capUvs.push(e0.x / plasterTile, e0.y / plasterTile, e1.x / plasterTile, e1.y / plasterTile);
  }
  for (let i = 0; i < nPts - 1; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    capIndices.push(a, c, b, b, c, d);
  }

  // Combine into single 2-group BufferGeometry (group 0 = cap, group 1 = sides)
  const mergedPos = new Float32Array(capPositions.length + positions.length);
  mergedPos.set(capPositions, 0);
  mergedPos.set(positions, capPositions.length);
  const mergedNorm = new Float32Array(capNormals.length + normArr.length);
  mergedNorm.set(capNormals, 0);
  mergedNorm.set(normArr, capNormals.length);
  const mergedUv = new Float32Array(capUvs.length + uvArr.length);
  mergedUv.set(capUvs, 0);
  mergedUv.set(uvArr, capUvs.length);
  const sideVertOffset = capPositions.length / 3;
  const mergedIdx = [...capIndices, ...indices.map(idx => idx + sideVertOffset)];

  const fullGeo = new T.BufferGeometry();
  fullGeo.setAttribute('position', new T.BufferAttribute(mergedPos, 3));
  fullGeo.setAttribute('normal', new T.BufferAttribute(mergedNorm, 3));
  fullGeo.setAttribute('uv', new T.BufferAttribute(mergedUv, 2));
  fullGeo.setIndex(mergedIdx);
  fullGeo.addGroup(0, capIndices.length, 0);
  fullGeo.addGroup(capIndices.length, indices.length, 1);

  const mesh = new T.Mesh(fullGeo, [capMat, faceMat]);
  mesh.name = wall.id;
  return mesh;
}

function createArchitecturalLeafGeo(length = 0.24, width = 0.085) {
  const geo = new T.PlaneGeometry(width, length, 3, 7);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y + length / 2) / length));
    const profile = Math.sin(Math.pow(t, 0.78) * Math.PI);
    const nx = x * profile;
    const nz = Math.sin(t * Math.PI * 0.9) * 0.045 - t * t * 0.06 - (nx * nx) * 3.5;
    pos.setXYZ(i, nx, y + length / 2, nz);
  }
  geo.computeVertexNormals();
  return geo;
}

export function makeArchitecture(scene, white = false) {
  const make = (color, options = {}) =>
    new T.MeshStandardMaterial({
      color: white ? '#efeeeb' : color,
      roughness: 0.85,
      ...(white ? {} : options)
    });

  const [a, b] = layout.bounds;
  const w = b[0] - a[0];
  const d = b[1] - a[1];

  const terrazzo = white ? null : createTerrazzoPBR(w / 2.2, d / 2.2);
  const chalkPbr = white ? null : createPlasterPBR('#e3d6c3', 77);
  const slatePbr = white ? null : createPlasterPBR('#272321', 131);
  const woodPbr = white ? null : createWoodPBR('#9a6e53', '#5a382b', 211);
  const darkWoodPbr = white ? null : createWoodPBR('#483734', '#261e1c', 307);

  if (chalkPbr) {
    chalkPbr.map.repeat.set(1, 1);
    chalkPbr.bumpMap.repeat.set(1, 1);
  }

  const materials = {
    chalk: make('#ffffff', {
      map: chalkPbr?.map,
      bumpMap: chalkPbr?.bumpMap,
      bumpScale: 0.008,
      roughness: 0.88,
      envMapIntensity: 0.35
    }),
    slate: make('#ffffff', {
      map: slatePbr?.map,
      bumpMap: slatePbr?.bumpMap,
      bumpScale: 0.009,
      roughness: 0.82,
      envMapIntensity: 0.45
    }),
    edge: make('#382c29', { roughness: 0.52, metalness: 0.32, envMapIntensity: 0.8 }),
    lacquer: make('#982e20', { roughness: 0.45, metalness: 0.15 }),
    brass: make('#bba272', { roughness: 0.34, metalness: 0.72, envMapIntensity: 1.25 }),
    bronze: make('#36322b', { roughness: 0.42, metalness: 0.58, envMapIntensity: 0.95 }),
    wood: make('#ffffff', {
      map: woodPbr?.map,
      bumpMap: woodPbr?.bumpMap,
      bumpScale: 0.006,
      roughness: 0.58,
      envMapIntensity: 0.55
    }),
    walnut: make('#ffffff', {
      map: darkWoodPbr?.map,
      bumpMap: darkWoodPbr?.bumpMap,
      bumpScale: 0.007,
      roughness: 0.54,
      envMapIntensity: 0.62
    }),
    limestone: make('#e6e0d2', { roughness: 0.46, envMapIntensity: 0.65 }),
    cushion: make('#864338', { roughness: 0.94, envMapIntensity: 0.25 }),
    linen: make('#e3dac7', { roughness: 0.95, envMapIntensity: 0.22 }),
    metal: make('#35332d', { roughness: 0.46, metalness: 0.52, envMapIntensity: 0.9 }),
    glass: white
      ? make('#c6d4cb', { transparent: true, opacity: 0.19, depthWrite: false })
      : new T.MeshPhysicalMaterial({
          color: '#dce6e0',
          transparent: true,
          opacity: 0.21,
          roughness: 0.07,
          metalness: 0.06,
          reflectivity: 0.88,
          envMapIntensity: 1.55,
          depthWrite: false
        }),
    vessel: make('#d4cab8', { roughness: 0.76, envMapIntensity: 0.4 }),
    soil: make('#53493b', { roughness: 0.95 }),
    pebble: make('#7c766c', { roughness: 0.68 }),
    leavesA: make('#536b52', { roughness: 0.62, side: T.DoubleSide, envMapIntensity: 0.45 }),
    leavesB: make('#688061', { roughness: 0.58, side: T.DoubleSide, envMapIntensity: 0.45 }),
    floor: make('#ffffff', {
      map: terrazzo?.map,
      bumpMap: terrazzo?.bumpMap,
      bumpScale: 0.007,
      roughnessMap: terrazzo?.roughnessMap,
      roughness: 0.56,
      metalness: 0.04,
      envMapIntensity: 0.72
    }),
    ceiling: make('#dad5c8', { roughness: 0.94, envMapIntensity: 0.22 }),
    skylight: new T.MeshBasicMaterial({ color: '#fff8ea', toneMapped: false })
  };

  const arch = new T.Group();
  const fittings = new T.Group();
  const lid = new T.Group();
  const caps = [];

  // 1. Honed Museum Terrazzo Floor
  const floor = new T.Mesh(new T.PlaneGeometry(w, d), materials.floor);
  floor.position.set((a[0] + b[0]) / 2, -0.008, (a[1] + b[1]) / 2);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  arch.add(floor);

  // 2. Smooth Architectural Walls + Recessed Shadow Baseboards + Partition Coping Trim
  // Cool mineral paint on the freestanding partitions in the letter galleries.
  const mist=materials.chalk.clone();
  if(!white)mist.color.set('#c0d5e7');
  const letters=new Set(['upper-west','upper-arc-a','upper-arc-b','lower-first','lower-return','lower-arc','lower-brace','lower-second']);
  for (const wall of layout.walls) {
    const face = materials[wall.finish] ?? (letters.has(wall.id)?mist:materials.chalk);
    const mesh = ribbon(wall, face, face);
    caps.push(mesh);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    arch.add(mesh);

    if (!white) {
      // Crisp recessed dark-bronze museum baseboard
      arch.add(ribbon({ ...wall, height: 0.048, thickness: wall.thickness + 0.014 }, materials.edge, materials.edge));
      // Vermilion lacquer cap trim along top of freestanding exhibition partition walls
      if (wall.height < 3.4 && wall.coping !== false) {
        const capTrim = ribbon({ ...wall, height: 0.026, thickness: wall.thickness + 0.016 }, materials.lacquer, materials.lacquer);
        capTrim.position.y = wall.height - 0.004;
        arch.add(capTrim);
      }
    }
  }

  // 3. Soft Contact Shadow Texture for Furniture
  const fixtures = new Map();
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 96;
  const sCtx = shadowCanvas.getContext('2d');
  const grad = sCtx.createRadialGradient(48, 48, 6, 48, 48, 46);
  grad.addColorStop(0, '#362d2080');
  grad.addColorStop(0.55, '#362d2038');
  grad.addColorStop(1, '#362d2000');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 96, 96);
  const contact = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shadowCanvas),
    transparent: true,
    depthWrite: false,
    toneMapped: false
  });

  // Reusable architectural botanical leaf geometry & vessel lathe profile
  const plantLeafGeo = createArchitecturalLeafGeo(0.24, 0.088);
  const vesselProfile = [
    new T.Vector2(0.0, 0.0),
    new T.Vector2(0.36, 0.0),
    new T.Vector2(0.41, 0.06),
    new T.Vector2(0.48, 0.45),
    new T.Vector2(0.50, 0.92),
    new T.Vector2(0.47, 1.0),
    new T.Vector2(0.42, 1.0),
    new T.Vector2(0.41, 0.88),
    new T.Vector2(0.0, 0.88)
  ];
  const vesselGeo = new T.LatheGeometry(vesselProfile, 32);

  // 4. Sculpted Museum Columns, Benches, Reading Desk, Glass Vitrines, & Botanical Planters
  for (const item of structures) {
    const [fw, fh, fd] = item.dimensions;
    const group = new T.Group();
    group.position.set(item.at[0], 0, item.at[1]);
    group.rotation.y = item.angle ?? 0;

    const solid = (sw, sh, sd, m, x, y, z) => {
      const mesh = box(sw, sh, sd, m, x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };

    if (item.style === 'column') {
      const col = solid(fw, fh, fd, materials.chalk, 0, fh / 2, 0);
      col.material = Array(6).fill(materials.chalk);
      caps.push(col);
      if (!white) {
        // Architectural shadow-gap bronze plinth & capital reveal on every structural column
        solid(fw + 0.018, 0.055, fd + 0.018, materials.edge, 0, 0.028, 0);
        solid(fw + 0.014, 0.022, fd + 0.014, materials.edge, 0, fh - 0.16, 0);
      }
    }

    if (item.style === 'reading') {
      // Museum Archival Reading Console: fluted walnut base + recessed bronze plinth + honed limestone top + brass trim & lamp
      solid(fw * 0.66, 0.055, fd * 0.56, materials.bronze, 0, 0.028, 0);
      const pedH = fh - 0.145;
      solid(fw * 0.60, pedH, fd * 0.48, materials.walnut, 0, 0.055 + pedH / 2, 0);
      if (!white) {
        // Vertical architectural walnut fluting along front & back of pedestal
        const ribs = 11;
        for (let i = 0; i < ribs; i++) {
          const rx = ((i / (ribs - 1)) - 0.5) * (fw * 0.54);
          solid(0.022, pedH - 0.02, 0.018, materials.wood, rx, 0.055 + pedH / 2, fd * 0.245);
          solid(0.022, pedH - 0.02, 0.018, materials.wood, rx, 0.055 + pedH / 2, -fd * 0.245);
        }
        // Subtle brass reveal collar under cantilevered top
        solid(fw * 0.64, 0.016, fd * 0.52, materials.brass, 0, fh - 0.082, 0);
      }
      // Cantilevered beveled limestone & walnut reading tabletop
      solid(fw, 0.056, fd, materials.limestone, 0, fh - 0.028, 0);
      if (!white) {
        solid(fw + 0.008, 0.012, fd + 0.008, materials.brass, 0, fh - 0.058, 0);
        // Sculpted miniature museum brass reading lamp on corner of console
        const lampBase = new T.Mesh(new T.CylinderGeometry(0.052, 0.062, 0.018, 20), materials.brass);
        lampBase.position.set(fw * 0.42, fh + 0.009, -fd * 0.30);
        group.add(lampBase);
        const stem = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.32, 12), materials.brass);
        stem.position.set(fw * 0.42, fh + 0.17, -fd * 0.30);
        group.add(stem);
        const arm = new T.Mesh(new T.CylinderGeometry(0.007, 0.007, 0.20, 12), materials.brass);
        arm.rotation.z = Math.PI / 2;
        arm.position.set(fw * 0.42 - 0.09, fh + 0.325, -fd * 0.30);
        group.add(arm);
        const enamel = new T.MeshStandardMaterial({color:'#364c42',roughness:.32,side:T.DoubleSide});
        const shade = new T.Mesh(new T.CylinderGeometry(.042,.042,.32,24,1,true,-Math.PI/2,Math.PI),enamel);
        shade.rotation.set(0,Math.PI/2,Math.PI/2,'ZYX');
        shade.position.set(fw * 0.42 - 0.18, fh + 0.318, -fd * 0.30);
        group.add(shade);
        for(const side of [-1,1]){
          const cap=new T.Mesh(new T.CircleGeometry(.042,24,0,Math.PI),materials.brass);
          cap.rotation.y=side*Math.PI/2;
          cap.position.copy(shade.position);cap.position.x+=.16*side;
          group.add(cap);
        }
        const bulb = box(.28,.012,.022,new T.MeshBasicMaterial({color:'#ffdfa4'}),fw*.42-.18,fh+.313,-fd*.30);
        group.add(bulb);
        const pool = new T.SpotLight('#ffb560',.95,1.24,1.02,.91,1.45);
        pool.position.copy(bulb.position);pool.position.y-=.012;
        pool.target.position.set(.19,fh,.03);
        group.add(pool,pool.target);
      }
    }

    if (item.style === 'glass') {
      // Museum-Grade Vitrine: fluted walnut cabinet + recessed bronze plinth + brass reveal + linen deck + crisp glass + micro lights
      const base = fh - 0.34;
      solid(fw * 0.94, 0.06, fd * 0.92, materials.bronze, 0, 0.03, 0);
      solid(fw, base - 0.08, fd, materials.walnut, 0, 0.06 + (base - 0.08) / 2, 0);
      if (!white) {
        // Fine architectural fluting on front/back cabinet faces
        const ribs = 15;
        for (let i = 0; i < ribs; i++) {
          const rx = ((i / (ribs - 1)) - 0.5) * (fw * 0.92);
          solid(0.018, base - 0.12, 0.012, materials.wood, rx, 0.06 + (base - 0.08) / 2, fd / 2 + 0.004);
          solid(0.018, base - 0.12, 0.012, materials.wood, rx, 0.06 + (base - 0.08) / 2, -fd / 2 - 0.004);
        }
        // Brushed brass hairline reveal band below the glass vitrine
        solid(fw + 0.006, 0.018, fd + 0.006, materials.brass, 0, base - 0.012, 0);
      }
      // Archival linen interior deck inside the vitrine
      solid(fw - 0.04, 0.022, fd - 0.04, materials.linen, 0, base + 0.011, 0);

      // Low-iron museum glass hood
      const hood = box(fw - 0.024, 0.33, fd - 0.024, materials.glass, 0, base + 0.168, 0);
      group.add(hood);
      // Slim dark-bronze corner rails + top hairline perimeter
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          solid(0.012, 0.342, 0.012, materials.bronze, sx * (fw / 2 - 0.016), base + 0.168, sz * (fd / 2 - 0.016));
        }
      }
      if (!white) {
        solid(fw - 0.02, 0.01, 0.012, materials.bronze, 0, base + 0.336, fd / 2 - 0.016);
        solid(fw - 0.02, 0.01, 0.012, materials.bronze, 0, base + 0.336, -fd / 2 + 0.016);
        solid(0.012, 0.01, fd - 0.02, materials.bronze, fw / 2 - 0.016, base + 0.336, 0);
        solid(0.012, 0.01, fd - 0.02, materials.bronze, -fw / 2 + 0.016, base + 0.336, 0);
        // Two delicate museum fiber-optic brass pin lights inside corners of vitrine
        for (const sx of [-1, 1]) {
          const pin = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 0.24, 8), materials.brass);
          pin.position.set(sx * (fw / 2 - 0.09), base + 0.13, -fd / 2 + 0.08);
          group.add(pin);
          const head = new T.Mesh(new T.SphereGeometry(0.009, 8, 8), materials.skylight);
          head.position.set(sx * (fw / 2 - 0.09), base + 0.255, -fd / 2 + 0.08);
          group.add(head);
        }
      }
    }

    if(item.style==='loquat'||item.style==='blossom'){
      if(white)solid(fw,fh,fd,materials.chalk,0,fh/2,0);
      else botanicals(group,item.style,materials,solid,item.dimensions);
    }
    if(white && ['chair','book','writing'].includes(item.style))solid(fw,fh,fd,materials.chalk,0,fh/2,0);

    if (!white && (item.style==='chair' || item.style==='book')) {
      furnishReadingCorner(group,item.style,materials);
    }

    if (item.style === 'bench') {
      // Sculpted Museum Gallery Bench: beveled walnut frame + linen seat pad + bronze architectural legs with brass feet
      const seatY = fh - 0.046;
      solid(fw, 0.056, fd, materials.walnut, 0, seatY, 0);
      if (!white) {
        // Subtle recessed upholstered warm-linen cushion pad on top
        solid(fw - 0.08, 0.024, fd - 0.07, materials.cushion, 0, fh - 0.008, 0);
        // Fine brass accent reveal along bench apron
        solid(fw - 0.02, 0.008, fd - 0.02, materials.brass, 0, seatY - 0.032, 0);
      }
      const legH = fh - 0.082;
      for (const side of [-1, 1]) {
        solid(0.068, legH, fd * 0.78, materials.bronze, side * fw * 0.38, legH / 2 + 0.008, 0);
        if (!white) {
          solid(0.076, 0.016, fd * 0.80, materials.brass, side * fw * 0.38, 0.008, 0);
        }
      }
      // Subtle under-seat structural stretcher bar
      solid(fw * 0.74, 0.032, 0.045, materials.bronze, 0, fh * 0.42, 0);
    }

    if (item.style === 'plant') {
      // Sculpted Matte Ceramic Vessel + River Pebbles + Multi-Stem Botanical Olive/Ficus Plant
      if (!white) {
        const plinth = new T.Mesh(new T.CylinderGeometry(fw * 0.38, fw * 0.38, 0.024, 24), materials.bronze);
        plinth.position.y = 0.012;
        group.add(plinth);
      }
      const pot = new T.Mesh(vesselGeo, materials.vessel);
      pot.scale.set(fw, fh, fd);
      pot.position.y = 0.018;
      pot.castShadow = true;
      pot.receiveShadow = true;
      group.add(pot);

      // Soil bed + river pebbles
      const soil = new T.Mesh(new T.CylinderGeometry(fw * 0.41, fw * 0.41, 0.02, 20), materials.soil);
      soil.position.y = fh * 0.89;
      group.add(soil);
      if (!white) {
        for (let p = 0; p < 12; p++) {
          const ang = p * 2.399;
          const r = fw * (0.1 + (p % 4) * 0.075);
          const stone = new T.Mesh(new T.SphereGeometry(0.024 + (p % 3) * 0.007, 8, 6), materials.pebble);
          stone.scale.set(1.2, 0.55, 0.9);
          stone.position.set(Math.cos(ang) * r, fh * 0.91, Math.sin(ang) * r);
          group.add(stone);
        }
      }

      // 4 organically curved woody botanical stems + 24 sculpted arched leaves
      for (let s = 0; s < 4; s++) {
        const sAng = s * 1.57 + 0.4;
        const sH = 0.42 + (s % 3) * 0.14;
        const lean = 0.08 + (s % 2) * 0.05;
        const curve = new T.CatmullRomCurve3([
          new T.Vector3(Math.cos(sAng) * 0.04, fh * 0.89, Math.sin(sAng) * 0.04),
          new T.Vector3(Math.cos(sAng) * lean, fh * 0.89 + sH * 0.55, Math.sin(sAng) * lean),
          new T.Vector3(Math.cos(sAng) * (lean * 1.55), fh * 0.89 + sH, Math.sin(sAng) * (lean * 1.55))
        ]);
        const stem = new T.Mesh(new T.TubeGeometry(curve, 8, 0.011 - s * 0.001, 6, false), materials.walnut);
        group.add(stem);

        for (let lf = 0; lf < 6; lf++) {
          const t = 0.35 + (lf / 5) * 0.65;
          const pt = curve.getPoint(t);
          const leaf = new T.Mesh(plantLeafGeo, lf % 2 ? materials.leavesA : materials.leavesB);
          leaf.position.copy(pt);
          leaf.rotation.order = 'YXZ';
          leaf.rotation.y = sAng + lf * 2.2;
          leaf.rotation.x = 0.55 + (1 - t) * 0.45;
          leaf.scale.setScalar(0.82 + (1 - Math.abs(t - 0.65)) * 0.42);
          leaf.castShadow = true;
          group.add(leaf);
        }
      }
    }

    if(!white && ['chair','book','bench'].includes(item.style)){
      for(const foot of group.children.slice()){
        if(foot.position.y>=.02 || !foot.isMesh)continue;
        const close=new T.Mesh(new T.PlaneGeometry(.26,item.style==='bench' ? fd*1.52 : .26),contact);
        close.rotation.x=-Math.PI/2;
        close.position.set(foot.position.x,.003,foot.position.z);
        group.add(close);
      }
    }
    if (!white && item.style !== 'column') {
      const shadow = new T.Mesh(new T.PlaneGeometry(fw * 1.48, fd * 1.72), contact);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.002;
      group.add(shadow);
    }

    (item.style === 'column' ? arch : fittings).add(group);
    fixtures.set(item.id, { item, group });
  }

  // Roof, light wells and track heads are hidden together in the plan view.
  if(white)lid.add(box(w, 0.06, d, materials.ceiling, (a[0] + b[0]) / 2, layout.ceiling + 0.02, (a[1] + b[1]) / 2));

  if (!white) {
    // Structural cross-beams aligned to the museum's exact column bay grid (`layout.gridAxes`)
    for (const gx of layout.gridAxes) {
      if (gx <= a[0] + 0.4 || gx >= b[0] - 0.4) continue;
      lid.add(box(0.42, 0.16, d - 0.2, materials.chalk, gx, layout.ceiling - 0.08, (a[1] + b[1]) / 2));
      lid.add(box(0.14, 0.018, d - 0.4, materials.walnut, gx, layout.ceiling - 0.162, (a[1] + b[1]) / 2));
    }

    buildDaylight(scene,lid,materials,box);
    for(const row of layout.trackRows){
      lid.add(box(w-.8,.03,.038,materials.bronze,(a[0]+b[0])/2,layout.ceiling-.095,row));
    }
    const [north,south,corridor]=layout.trackRows;
    function light(x,z,aim,color,power,angle=.78,shadow=false){
      focusLight(lid,materials,[x,layout.ceiling-.21,z],aim,color,power,angle,shadow);
    }
    for(const x of [11.22,12.95,14.68])light(x,north,[x,1.58,-.67],'#ffebd3',8.2,.86);
    light(9.38,north,[9.13,1.36,.02],'#fff1dc',7);
    light(16.05,north,[16.55,1.45,-.38],'#fff2de',6);
    lid.add(box(.038,.03,1.20,materials.bronze,16.13,layout.ceiling-.095,2.36));
    lid.add(box(3.55,.03,.038,materials.bronze,33.38,layout.ceiling-.095,4.38));
    light(16.13,2.36,[17.5,1.58,1.56],'#ffedcc',10,.49,true);
    light(19.84,north,[19.84,1.52,-.54],'#fff2dc',7);
    light(21.5,north,[21.64,1.4,1.86],'#ffe9d1',6);
    light(13.97,north,[13.05,1.25,4.38],'#d6e7ff',9,.72);
    light(7.08,south,[7.12,1.46,8.59],'#fff1db',6);
    light(10.36,south,[10.64,1.47,8.58],'#fff1df',6);
    light(20.12,south,[20.16,1.5,8.47],'#fff1e2',7);
    light(25.25,south,[25.52,1.46,8.72],'#ffe4c1',8);
    for(const x of [27.51,30.08,32.74,34.33]){
      light(x,north,[x+.35,1.36,-.67],'#ffdfb5',8.1,.83,x===27.51);
    }
    for(const x of [31.86,33.34,34.89]){
      light(x,4.38,[x,1.53,5.73],'#ffeddb',6.4);
    }
    for(let x=3.6;x<44;x+=7.4)light(x,corridor,[x,0,10.2],'#fff1db',7,1.14);
  }
  const hemi=new T.HemisphereLight('#dfecff','#988678',white?2.3:.45);
  scene.add(hemi);
  if(white){
    const key=new T.DirectionalLight('#ffefd4',1.0);
    key.position.set(12,16,-6);scene.add(key);
  }

  scene.add(arch, fittings, lid);

  const cut = new T.MeshBasicMaterial({ color: '#4a5248' });
  function setPlan(value) {
    lid.visible = !value;
    for (const mesh of caps) {
      const capIndex = mesh.material.length === 6 ? 2 : 0;
      mesh.material[capIndex] = value ? cut : mesh.material[1];
    }
  }
  return { arch, fittings, lid, materials, fixtures, setPlan };
}
