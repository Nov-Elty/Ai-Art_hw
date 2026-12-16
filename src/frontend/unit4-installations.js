import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from 'three';
import { canvasMap, printPlane, sans, serif } from './displays.js';
import { canStand } from './spatial.js';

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
  const geo = new T.PlaneGeometry(width, length, 8, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // -length/2 .. +length/2
    const t = Math.max(0, Math.min(1, (y + length / 2) / length)); // 0 at base, 1 at tip
    // Taper base & softly round the tip
    const profile = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const nx = x * (0.09 + 1.14 * profile);
    // Natural botanical arch & gentle cup
    const nz = Math.sin(t * Math.PI) * curl * .48 - (nx * nx) * 7 + t * t * curl * .46;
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
    const nz = t * t * length * .42;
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
  kiosk.position.set(36.91, 0, 5.03);
  kiosk.rotation.y = 2.74; // Local +Z faces north-northeast directly toward visitors in Unit 4

  const walnutMat = new T.MeshStandardMaterial({ color: '#47342a', roughness: 0.72 });
  const brassMat = new T.MeshStandardMaterial({ color: '#b59d6f', roughness: 0.42, metalness: 0.48 });
  const stoneMat = new T.MeshStandardMaterial({ color: '#d8d2c3', roughness: 0.88 });

  // A fluted writing desk with a recessed foot and a thin brass lip.
  function slab(w, h, d, radius, mat, y, z) {
    const part = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, radius), mat);
    part.position.set(0, y, z);
    kiosk.add(part);
  }
  slab(1.42, .08, .88, .035, stoneMat, .04, .09);
  slab(.94, .82, .39, .065, walnutMat, .49, .14);
  const flutes = new T.InstancedMesh(new T.CylinderGeometry(.016,.016,.79,10), walnutMat, 25);
  for (let i=0; i<25; i++) flutes.setMatrixAt(i,new T.Matrix4().makeTranslation((i-12)*.034,.49,.331));
  kiosk.add(flutes);
  slab(1.25,.016,.69,.008,brassMat,.89,.15);
  slab(1.28,.057,.71,.026,stoneMat,.926,.15);

  // Sloped reading stand with a linen-bound guestbook, curved leaves and a ribbon.
  const linen = new T.MeshStandardMaterial({color:'#362723',roughness:.93});
  const paper = new T.MeshStandardMaterial({color:'#e3d6ba',roughness:1});
  const stand = new T.Group();
  stand.position.set(-.035,1.091,.155);
  stand.rotation.x = .42;
  kiosk.add(stand);
  function block(parent,mat,x,y,z,w,h,d,r=.004) {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w,h,d,3,r),mat);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  block(kiosk,walnutMat,-.035,1.005,.115,.71,.103,.16);
  block(stand,walnutMat,0,-.02,0,.97,.034,.546,.013);
  block(stand,linen,0,.004,0,.914,.017,.516);
  for(const side of [-1,1]) {
    block(stand,paper,.22*side,.03,0,.438,.038,.49);
    const map = canvasMap(880,980,(ctx,w,h)=>{
      const wash = ctx.createLinearGradient(side<0?w:0,0,side<0?0:w,0);
      wash.addColorStop(0,'#afa48c');
      wash.addColorStop(.06,'#e1d8c4');
      wash.addColorStop(.23,'#faf6eb');
      wash.addColorStop(1,'#eee8d8');
      ctx.fillStyle=wash;
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#645f4b';
      if(side<0) {
        ctx.font='34px '+serif;
        ctx.fillText('芳 草 年 年',95,112);
        // A pressed wildflower, with a branching stem and fine veins.
        ctx.strokeStyle='#73744d';
        ctx.lineWidth=4;
        ctx.beginPath();
        ctx.moveTo(307,845);
        ctx.bezierCurveTo(529,610,309,482,516,260);
        ctx.moveTo(391,696);
        ctx.quadraticCurveTo(432,553,619,419);
        ctx.moveTo(410,537);
        ctx.quadraticCurveTo(391,436,269,357);
        ctx.stroke();
        for (const [x,y,a,l] of [[390,694,-1,235],[400,644,1.18,210],[411,526,-.69,154],[505,509,1.23,119],[438,398,.55,106]]) {
          ctx.save();ctx.translate(x,y);ctx.rotate(a);
          ctx.fillStyle='#848459';
          ctx.beginPath();ctx.moveTo(0,0);
          ctx.bezierCurveTo(-35,-l*.45,-15,-l*.7,0,-l);
          ctx.bezierCurveTo(12,-l*.65,41,-l*.34,0,0);ctx.fill();
          ctx.fillStyle='#b9ae81';ctx.fillRect(-1,-l*.9,2,l*.9);
          ctx.restore();
        }
        for (const [x,y,r] of [[516,260,1],[619,419,.67],[269,357,.78]]) {
          ctx.save();ctx.translate(x,y);ctx.scale(r,r);
          for(let j=0;j<13;j++){
            ctx.rotate(.483);
            ctx.fillStyle=j%2?'#c89946':'#d9af61';
            ctx.beginPath();ctx.ellipse(0,42,12,29+6*Math.sin(j*3),.09,0,Math.PI*2);ctx.fill();
          }
          ctx.fillStyle='#80572c';ctx.beginPath();ctx.arc(0,0,22,0,Math.PI*2);ctx.fill();ctx.restore();
        }
      } else {
        ctx.font='36px '+serif;
        ctx.fillText('写给自己的墓志铭',110,149);
        ctx.fillStyle='#333a2f';
        ctx.font='74px '+serif;
        ctx.fillText('你希望别人',110,342);
        ctx.fillText('记得什么？',110,451);
        ctx.fillStyle='#b7ae96';
        for(let i=0;i<3;i++)ctx.fillRect(110,566+i*84,660,2);
        ctx.fillStyle='#625c46';ctx.font='36px '+sans;
        ctx.fillText('按 E 或点击书页落笔',110,874);
      }
    });
    const page = printPlane(.44,.49,map);
    page.geometry.dispose();
    page.geometry = new T.PlaneGeometry(.44,.49,36,1);
    const pos = page.geometry.attributes.position;
    for(let i=0;i<pos.count;i++) {
      const t = .5+side*pos.getX(i)/.44;
      pos.setZ(i,.024*Math.sin(Math.PI*Math.pow(t,.58)));
    }
    page.rotation.x=-Math.PI/2;
    page.position.set(side*.22,.05,0);
    stand.add(page);
  }
  const ribbon = new T.MeshStandardMaterial({color:'#a1271d',side:T.DoubleSide});
  block(stand,ribbon,-.009,.055,.195,.014,.002,.179).rotation.y=-.09;
  block(stand,ribbon,-.016,.012,.285,.014,.093,.002).rotation.x=-.1;
  // A slim brass library lamp with a rolled enamel shade.
  function rod(parent,mat,a,b,r,top=r) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b);
    const mesh = new T.Mesh(new T.CylinderGeometry(top,r,start.distanceTo(end),24),mat);
    mesh.position.lerpVectors(start,end,.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize());
    parent.add(mesh);
  }
  rod(kiosk,brassMat,[.524,.955,-.038],[.524,.979,-.038],.083,.071);
  rod(kiosk,brassMat,[.524,.979,-.038],[.524,1.66,-.038],.012);
  rod(kiosk,brassMat,[.524,1.64,-.038],[.524,1.64,.104],.012);
  rod(kiosk,brassMat,[.524,1.64,.104],[-.047,1.64,.104],.011);
  rod(kiosk,brassMat,[-.047,1.64,.104],[-.047,1.57,.104],.014);
  const enamel = new T.MeshStandardMaterial({color:'#354638',roughness:.32,side:T.DoubleSide});
  const shadeShell = new T.Mesh(new T.CylinderGeometry(.066,.066,.66,36,1,true,-Math.PI/2,Math.PI),enamel);

  shadeShell.rotation.set(0,Math.PI/2,Math.PI/2,'ZYX');
  shadeShell.position.set(-.047,1.539,.104);
  kiosk.add(shadeShell);
  for (const x of [-.377,.283]) {
    const cap = new T.Mesh(new T.CircleGeometry(.066,36,0,Math.PI),brassMat);
    cap.rotation.y = x<0 ? -Math.PI/2 : Math.PI/2;
    cap.position.set(x,1.539,.104);
    kiosk.add(cap);
  }
  rod(kiosk,new T.MeshBasicMaterial({color:'#fff2cc'}),[-.37,1.528,.104],[.28,1.528,.104],.018);
  const lamp = new T.SpotLight('#ffe7bc',.64,1.5,1.01,.88);
  lamp.position.set(0,1.515,.104);
  lamp.target.position.set(0,1,.145);
  kiosk.add(lamp,lamp.target);
  // A transparent interaction surface spans the book and the space under the lamp.
  block(kiosk,new T.MeshBasicMaterial({visible:false}),0,1.25,.14,1.16,.86,.54);
  const contact = new T.Mesh(new T.PlaneGeometry(2.26,1.65),new T.MeshBasicMaterial({
    map:createRadialGlowTexture('rgba(42,32,18,.6)','rgba(57,46,33,.33)'),transparent:true,depthWrite:false
  }));
  contact.rotation.x=-Math.PI/2;
  contact.position.set(0,.001,.12);
  kiosk.add(contact);

  kiosk.userData.action = { kind: 'workshop', title: '留下一句话' };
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
  const stamenGeo = new T.SphereGeometry(0.019, 16, 12);
  const anther = new T.SphereGeometry(.0024,5,4).scale(1,2.6,1);
  const stamens = mergeGeometries(Array.from({length:28},(_,i)=>{
    const a = i * 2.39996, r = .008 + .014*Math.sqrt(i/28);
    return anther.clone().rotateX(.4).rotateY(a).translate(Math.sin(a)*r,.027+.002*Math.sin(i),Math.cos(a)*r);
  }));
  anther.dispose();
  const ochre = new T.MeshStandardMaterial({color:'#aa6a20',roughness:.76});
  const calyxGeo = new T.ConeGeometry(0.034, 0.05, 8);
  const stemMat = new T.MeshStandardMaterial({ color: '#556e4d', roughness: 0.78 });
  const leafMat = new T.MeshStandardMaterial({ color: '#617a56', roughness: 0.74, side: T.DoubleSide });
  const stamenMat = new T.MeshStandardMaterial({ color: '#f2c96b', emissive: '#b87f24', emissiveIntensity: 0.45, roughness: 0.5 });
  const petalGlowTex = createRadialGlowTexture('rgba(255,236,184,0.62)', 'rgba(235,190,110,0.18)');

  const paletteMats = PETAL_PALETTES.map(p => ({
    outer: new T.MeshStandardMaterial({ color: p.outer, emissive: p.emissive, emissiveIntensity: 0.12, roughness: 0.62, side: T.DoubleSide }),
    inner: new T.MeshStandardMaterial({ color: p.inner, emissive: p.emissive, emissiveIntensity: 0.18, roughness: 0.56, side: T.DoubleSide })
  }));

  // Curated open-floor coordinates for walk-through meadow (avoiding bench [40.41, 3.87] & planters)
  const FLOWER_SLOTS = [
    [38.85, 2.10], [39.65, 2.45], [40.45, 2.05], [41.35, 2.20], [42.25, 2.15], [42.85, 2.75],
    [38.65, 3.10], [39.30, 3.45], [41.65, 3.25], [42.55, 3.55], [42.95, 4.10],
    [38.95, 4.45], [39.55, 4.95], [40.65, 5.10], [41.55, 4.85], [42.25, 5.45],
    [41.25, 6.05], [42.05, 6.35], [42.75, 6.10], [39.95, 2.95], [41.05, 2.75],
    [41.95, 4.25], [40.15, 5.40], [42.50, 2.95]
  ];

  // Flush wool inlay. Overlapping fields make one continuous bed with a narrow brass edge.
  const bedMap = canvasMap(1024,1024,(ctx,w,h)=>{
    const mask = new Float32Array(w*h);
    const unit = w/6;
    for (const [x,z] of FLOWER_SLOTS) {
      const cx = (x-37.8)*unit, cy = (z-1.2)*unit;
      const r = Math.round(.78*unit);
      for(let j=Math.max(0,Math.floor(cy-r));j<Math.min(h,cy+r);j++){
        for(let i=Math.max(0,Math.floor(cx-r));i<Math.min(w,cx+r);i++){
          const d = Math.max(0,1-((i-cx)**2+(j-cy)**2)/(r*r));
          mask[j*w+i] += d*d;
        }
      }
    }
    const img=ctx.createImageData(w,h);
    for(let i=0;i<mask.length;i++){
      const v=mask[i];
      if(v<.23)continue;
      const grain = ((i*16807)%113)/7 + ((i*1217)%59)/6;
      const light = 30*(1-Math.min(1,v))+grain;
      const edge = v<.255;
      img.data.set(edge?[177,147,95,255]:[111+light,110+light,77+light,255],i*4);
    }
    ctx.putImageData(img,0,0);
  });
  const bed = printPlane(6,6,bedMap,{transparent:true,depthWrite:false});
  bed.rotation.x=-Math.PI/2;
  bed.position.set(40.8,-.004,4.2);
  bed.renderOrder=-1;
  meadowGroup.add(bed);

  // Tapered blades with a shaded root and a sunlit tip, one draw call for the meadow.
  const blade = createLeafGeometry(.24,.018);
  const shades = [];
  for (let i=0;i<blade.attributes.position.count;i++) {
    const t = blade.attributes.position.getY(i)/.24;
    shades.push(.29+.71*t,.34+.66*t,.24+.7*t);
  }
  blade.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  const grasses = new T.InstancedMesh(blade,new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.93
  }),FLOWER_SLOTS.length*72);
  const sprig = new T.Object3D();
  let state = 412;
  const random = () => (state = state * 16807 % 2147483647) / 2147483647;
  const shade = new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:createRadialGlowTexture('rgba(55,59,30,.39)','rgba(74,79,46,.16)'),
    transparent:true,depthWrite:false,toneMapped:false
  }),FLOWER_SLOTS.length);
  meadowGroup.add(shade);
  FLOWER_SLOTS.forEach(([x,z],i)=>{
    sprig.position.set(x,.002,z);
    sprig.rotation.set(-Math.PI/2,0,i*2.4);
    sprig.scale.set(1.28,.93,1);
    sprig.updateMatrix();
    shade.setMatrixAt(i,sprig.matrix);
    for(let j=0;j<72;j++){
      const angle=j*2.4, r=.53*random();
      sprig.position.set(x+r*Math.sin(angle),.005,z+r*Math.cos(angle));
      sprig.rotation.set(.14+random()*.58,angle+random()*5,0,'YXZ');
      sprig.scale.set(.6+random(),(.64+random()*1.1)*(1-r*1.16),1);
      sprig.updateMatrix();
      grasses.setMatrixAt(i*72+j,sprig.matrix);
      grasses.setColorAt(i*72+j,new T.Color('#687752').lerp(new T.Color('#c4b978'),random()*.76));
    }
  });
  meadowGroup.add(grasses);
  // Fine, nodding seed heads break up the gaps between broad leaves.
  const stalk = new T.CatmullRomCurve3([
    new T.Vector3(), new T.Vector3(.018,.24,0), new T.Vector3(.115,.42,0)
  ]);
  const pieces = [new T.TubeGeometry(stalk,8,.0018,4,false)];
  const husk = new T.SphereGeometry(1,5,4).scale(.004,.018,.004);
  for (let j=0;j<16;j++) {
    const p = stalk.getPoint(.76+j*.016);
    const side = j%2 ? 1 : -1;
    pieces.push(husk.clone().rotateZ(-.61+side*.37).translate(p.x+.007,p.y+.011,side*.003));
  }
  const ears = new T.InstancedMesh(mergeGeometries(pieces), new T.MeshStandardMaterial({roughness:1}), FLOWER_SLOTS.length*9);
  pieces.forEach(part=>part.dispose());
  husk.dispose();
  const straw = new T.Color('#bf9b59'), sage = new T.Color('#82905e');
  FLOWER_SLOTS.forEach(([x,z],i)=>{
    for(let j=0;j<9;j++){
      const a = i*2.4 + j*.21;
      sprig.position.set(x+Math.sin(a)*(.08+random()*.22),0,z+Math.cos(a)*(.08+random()*.22));
      sprig.rotation.set(.22*random(),a,.4*random()-.17,'YXZ');
      sprig.scale.setScalar(.56+random()*.84);
      sprig.updateMatrix();
      ears.setMatrixAt(i*9+j,sprig.matrix);
      ears.setColorAt(i*9+j,straw.clone().lerp(sage,random()));
    }
  });
  meadowGroup.add(ears);
  const heroFlowers = [];
  const whorls = new Map();

  function buildBotanicalFlower(x, z, note, paletteIdx, scale = 1, animateBloom = false) {
    const fg = new T.Group();
    fg.position.set(x, 0, z);

    const h = (0.48 + ((Math.abs(Math.sin(x * 13.7 + z * 7.3)) * 0.36))) * scale;
    const leanX = Math.sin(x * 5.1 + z * 3.7) * 0.07;
    const leanZ = Math.cos(x * 3.9 - z * 6.1) * 0.07;

    // Curved organic stem
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 0),
      new T.Vector3(-leanX * 0.34, h * 0.5, leanZ * 0.23),
      new T.Vector3(leanX, h, leanZ)
    ]);
    const stem = new T.Mesh(new T.TubeGeometry(curve, 10, 0.006 * scale, 6, false), stemMat);
    fg.add(stem);

    // 3 slender arched leaves along stem
    for (let li = 0; li < 3; li++) {
      const t = 0.25 + li * 0.22;
      const pt = curve.getPoint(t);
      const leaf = new T.Mesh(leafGeo, leafMat);
      leaf.position.copy(pt);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = li * 2.15 + x;
      leaf.rotation.x = 0.48 + (li % 2) * 0.25;
      leaf.scale.setScalar(scale * (1.05 - li * 0.14));
      fg.add(leaf);
    }

    // Multi-layered botanical flower head (3 phyllotaxis whorls = 23 sculpted petals)
    const head = new T.Group();
    head.position.set(leanX, h, leanZ);
    head.rotation.set(leanZ * 4, x * 2.3, -leanX * 4);

    const calyx = new T.Mesh(calyxGeo, stemMat);
    calyx.position.y = -0.022;
    calyx.rotation.x = Math.PI;
    head.add(calyx);

    const seed = Array.from(note?.text || '').reduce((n,c)=>(31*n+c.codePointAt(0))>>>0,0);
    const variety = note ? seed % 3 : 1;
    const pal = paletteMats[(note ? seed : paletteIdx) % paletteMats.length];
    head.scale.setScalar(note ? scale * 1.35 : scale * .76);
    const addWhorl = (count, geo, mat, tilt, yOff, angleOff, width) => {
      const key = [variety,geo.id].join('/');
      if (!whorls.has(key)) {
        const parts = Array.from({length:count},(_,i)=>geo.clone()
          .scale(width,1+.06*Math.sin(i*4),1)
          .rotateX(tilt+.08*Math.cos(i*3)).rotateY(i*2*Math.PI/count+angleOff).translate(0,yOff,0));
        whorls.set(key,mergeGeometries(parts));
        parts.forEach(part=>part.dispose());
      }
      head.add(new T.Mesh(whorls.get(key),mat));
    };
    addWhorl([9,13,6][variety],outerPetalGeo,pal.outer,[1.28,1.54,.96][variety],0,0,[1.23,.74,1.65][variety]);
    if (variety!==1) addWhorl(8,midPetalGeo,pal.outer,.86,.008,.39,1.1);
    if (!variety) addWhorl(6,innerPetalGeo,pal.inner,.55,.015,.78,1);
    const stamen = new T.Mesh(stamenGeo, stamenMat);
    stamen.scale.set(1.15, 0.65, 1.15);
    stamen.position.y = 0.016;
    head.add(stamen);
    if(note) head.add(new T.Mesh(stamens,ochre));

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
        title: `读一读  「${snippet}${snippet.length >= 14 ? '…' : ''}」`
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
    const dist = 0.10 + (i % 4) * 0.06;
    buildBotanicalFlower(base[0] + Math.cos(ang) * dist, base[1] + Math.sin(ang) * dist, null, i + 1, 0.56 + (i % 3) * 0.1, false);
  }

  // Soft rising golden pollen motes over the meadow
  const pollenCount = 18;
  const pollenPos = new Float32Array(pollenCount * 3);
  for (let i = 0; i < pollenCount; i++) {
    pollenPos[i * 3] = 38.2 + ((i * 73) % 100) / 100 * 5.0;
    pollenPos[i * 3 + 1] = 0.2 + ((i * 41) % 100) / 100 * 2.2;
    pollenPos[i * 3 + 2] = 1.6 + ((i * 59) % 100) / 100 * 4.8;
  }
  const pollenGeo = new T.BufferGeometry();
  pollenGeo.setAttribute('position', new T.BufferAttribute(pollenPos, 3));
  const pollenMat = new T.PointsMaterial({
    size: 0.018,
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
    // The service already includes the seven historical works.
    for (const note of notes.slice(0,FLOWER_SLOTS.length)) {
      const [x,z] = FLOWER_SLOTS[usedSlots++];
      buildBotanicalFlower(x,z,note,usedSlots,1+(usedSlots%3)*.08);
    }
  }

  function sproutFlower(note) {
    const [x,z] = FLOWER_SLOTS[usedSlots++ % FLOWER_SLOTS.length];
    const old = heroFlowers.find(f=>f.note && f.x===x && f.z===z);
    if (old) {
      old.group.removeFromParent();
      world.targets.splice(world.targets.indexOf(old.group),1);
      heroFlowers.splice(heroFlowers.indexOf(old),1);
      old.glow.dispose();
      old.group.children.filter(m=>m.isMesh && m.geometry!==leafGeo).forEach(m=>{
        m.geometry.dispose();
        if (!m.material.visible) m.material.dispose();
      });
    }
    const flower = buildBotanicalFlower(x,z,note,usedSlots,1.24,true);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const camera = world.camera;
      const angle = Math.atan2(camera.position.x-x,camera.position.z-z);
      for (let i=0;i<12;i++) {
        const a = angle+i*Math.PI/6;
        const cx=x+Math.sin(a)*1.12, cz=z+Math.cos(a)*1.12;
        if (!canStand(cx,cz) || (Math.abs(cx-kiosk.position.x)<.85 && Math.abs(cz-kiosk.position.z)<.78)) continue;
        camera.position.set(cx,camera.position.y,cz);
        camera.lookAt(x,flower.head.position.y,z);
        break;
      }
    }
    playChime(PENTATONIC[usedSlots % PENTATONIC.length], 0.055);
  }

  // =========================================================================
  // 3. Interactive Starlight Canopy («记忆星穹 · 点亮星星»)
  // =========================================================================
  const starGroup = new T.Group();
  root.add(starGroup);

  const starGeo = new T.OctahedronGeometry(0.032, 1);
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
          const u = Math.min(1, (now - f.spawnStart) / 1950);
          const s = 1 - (1-u)**3;
          const unfold = Math.max(0,(u-.34)/.66);
          f.head.scale.x = f.head.scale.z = f.head.scale.y*(.18+.82*unfold*unfold*(3-2*unfold));
          f.group.scale.setScalar(Math.max(0.01, s));
          if (u === 1) f.spawnStart = null;
        }
        const sway = Math.sin(t * 1.15 + f.phase) * 0.045;
        f.group.rotation.z = sway;
        f.group.rotation.x = Math.cos(t * 0.9 + f.phase) * 0.03;

        if (cameraPos) {
          const dist = Math.hypot(cameraPos.x - f.x, cameraPos.z - f.z);
          const near = Math.max(0, 1 - dist / 2.2);
          f.glow.opacity = near * .095 + (f.spawnStart ? .14 : 0);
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
          s.halo.scale.setScalar(0.25 + Math.sin(t * 2.4 + s.id) * 0.02);
          const age = (now - s.litAt) / 1000;
          s.beamMat.opacity = age < 3.2 ? 0.30 * Math.pow(1 - age / 3.2, 2) : 0;
        } else {
          s.haloMat.opacity = 0.18 + Math.sin(t * 1.4 + s.id) * 0.08;
        }
      }
    }
  };
}
