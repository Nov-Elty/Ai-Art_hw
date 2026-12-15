import * as T from 'three';
import { illustrate } from './visual.js';
import { box } from './architecture.js';
import { layout } from './data/layout.js';
import { exhibition } from './data/exhibition.js';
import { wallMount } from './spatial.js';
import { canvasMap, printPlane, sans, serif } from './displays.js';
import { UNIT4_FONTS, renderPosterCanvas } from './unit4-data.js';

export const noteFont = Object.fromEntries(
  Object.entries(UNIT4_FONTS).map(([k, v]) => [k, v.family])
);

function buildNoteTexture(note) {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 640;
  const ctx = c.getContext('2d');
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;

  renderPosterCanvas(c,note).then(()=>{ tex.needsUpdate = true; });
  return tex;
}

export function createNoteWall(world) {
  const config = layout.memory;
  const { width: w, height: h, columns, rows } = config;
  const { position, yaw } = wallMount(config);
  const group = new T.Group();
  group.position.fromArray(position);
  group.rotation.y = yaw;
  group.userData.action = { kind: 'wall', title: '芳草年年 · 留下一句话' };

  const walnut = new T.MeshStandardMaterial({ color: '#3b2c27', roughness: 0.56, metalness: 0.08, envMapIntensity: 0.65 });
  const brass = new T.MeshStandardMaterial({ color: '#bba272', roughness: 0.34, metalness: 0.72, envMapIntensity: 1.25 });
  const linen = canvasMap(1340, 510, (ctx, cw, ch) => {
    ctx.fillStyle = '#ecddc5';
    ctx.fillRect(0, 0, cw, ch);
    for(const y of [92,221,350]){
      ctx.fillStyle='#66553a4a';
      ctx.fillRect(48,y,cw-96,1.4);
      ctx.fillStyle='#fffaf3aa';
      ctx.fillRect(48,y+1.4,cw-96,1);
    }
    for (let i = 0; i < 48000; i++) {
      ctx.fillStyle = i % 2 ? '#6b51391a' : '#fff6e13d';
      ctx.fillRect((i * 1621) % cw, (i * 4729) % ch, 3, 1);
    }
  });
  illustrate(linen,'threads',350,28,640,.44);
  illustrate(linen,'sprig',-36,226,414,.56);
  illustrate(linen,'butterfly',1050,127,249,.46);
  // Profiled walnut gallery surround + recessed brushed-brass inner fillet
  group.add(box(w + 0.14, h + 0.14, 0.075, walnut, 0, 0, 0.048));
  group.add(box(w + 0.024, 0.012, 0.036, brass, 0, h / 2 + 0.006, 0.095));
  group.add(box(w + 0.024, 0.012, 0.036, brass, 0, -h / 2 - 0.006, 0.095));
  group.add(box(0.012, h + 0.024, 0.036, brass, -w / 2 - 0.006, 0, 0.095));
  group.add(box(0.012, h + 0.024, 0.036, brass, w / 2 + 0.006, 0, 0.095));
  const backing = printPlane(w, h, linen);
  backing.position.z = 0.107;
  group.add(backing);
  // 2 warm grazing museum wall-washer spotlights illuminating the 6.5m memory wall
  for (const offset of [-1.85, 1.85]) {
    const wash = new T.SpotLight('#ffebd0', 11, 6.2, 0.72, 0.75, 1.55);
    wash.position.set(position[0] + offset, layout.ceiling - 0.19, position[2] + 1.45);
    wash.target.position.set(position[0] + offset, position[1] - 0.1, position[2] + 0.1);
    world.scene.add(wash, wash.target);
  }

  const header = printPlane(
    w - 0.48,
    0.45,
    canvasMap(1400, 108, (ctx, cw) => {
      ctx.fillStyle = '#792c23';
      ctx.font = '46px ' + serif;
      ctx.fillText(exhibition.question, 12, 62);
      ctx.textAlign = 'right';
      ctx.font = '22px ' + sans;
      ctx.fillStyle = '#5c5a4c';
      ctx.fillText('停一停，等字迹清晰。', cw - 12, 61);
      ctx.globalAlpha = 0.36;
      ctx.fillRect(12, 98, cw - 24, 1);
    }),
    { transparent: true, depthWrite: false }
  );
  header.position.set(0, h / 2 - 0.286, 0.111);
  group.add(header);

  const list = new T.Group();
  group.add(list);
  world.scene.add(group);
  world.targets.push(group);

  const per = columns * rows;
  const slotW = (w - 0.47) / columns;
  const slotH = (h - 0.59) / rows;
  const order = [0,10,2,21,13,5,15,7,17,23,19,1,3,4,6,8,9,11,12,14,16,18,20,22,24,25,26];

  let animated = null;
  const cards = new Map(); // note.id -> { proxy, veil, glow, memory (0..1), baseZ }

  function render(notes, page, newId) {
    for (const note of [...list.children]) {
      for (const mesh of note.children) {
        mesh.geometry?.dispose();
        mesh.material?.map?.dispose();
        mesh.material?.dispose();
      }
      note.removeFromParent();
    }
    cards.clear();
    animated = null;

    notes.slice(page * per, (page + 1) * per).forEach((note, i) => {
      const slot = order[i] ?? i;
      const col = slot % columns;
      const row = Math.floor(slot / columns);
      const proxy = new T.Group();
      const baseZ = 0.137;
      proxy.position.set(
        (col - (columns - 1) / 2) * slotW + 0.028 * Math.sin(slot * 12),
        0.365 - row * slotH + 0.019 * Math.cos(slot),
        baseZ
      );
      proxy.rotation.z = (((slot * 17) % 13) - 6) * 0.006;

      const cardW = slotH * 0.675;
      const cardH = slotH * 0.90;

      const shadow = printPlane(
        cardW * 1.17,
        cardH * 1.15,
        canvasMap(48, 48, ctx => {
          ctx.filter = 'blur(2px)';
          ctx.fillStyle = '#3928154c';
          ctx.fillRect(4, 4, 41, 40);
        }),
        { transparent: true, depthWrite: false }
      );
      shadow.position.set(0.016, -0.02, -0.006);
      proxy.add(shadow);

      const mesh = printPlane(cardW, cardH, buildNoteTexture(note));
      proxy.add(mesh);

      // Gaze-to-awaken misty memory veil (unwatched notes gently fade; gazing restores vividness)
      const veilMat = new T.MeshBasicMaterial({
        color: '#dfd8c7',
        transparent: true,
        opacity: note.id === newId ? 0 : 0.46,
        depthWrite: false,
        toneMapped: false
      });
      const veil = new T.Mesh(new T.PlaneGeometry(cardW + 0.002, cardH + 0.002), veilMat);
      veil.position.z = 0.003;
      proxy.add(veil);

      // Soft warm golden highlight border when awakened
      const glowMat = new T.MeshBasicMaterial({
        color: '#c8a96e',
        transparent: true,
        opacity: note.id === newId ? 0.55 : 0,
        depthWrite: false,
        toneMapped: false
      });
      const glow = new T.Mesh(new T.PlaneGeometry(cardW + 0.026, cardH + 0.026), glowMat);
      glow.position.z = -0.002;
      proxy.add(glow);

      proxy.userData.action = {
        kind: 'note',
        note,
        title: `读一读  「${note.text.slice(0, 12)}${note.text.length > 12 ? '…' : ''}」`
      };
      list.add(proxy);

      cards.set(note.id, {
        proxy,
        veil: veilMat,
        glow: glowMat,
        memory: note.id === newId ? 1 : 0.12,
        baseZ
      });

      if (note.id === newId && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        animated = { proxy, start: performance.now() };
      }
    });
  }

  let activeGazeId = null;

  return {
    per,
    render,
    setGaze(action) {
      activeGazeId = action?.kind === 'note' ? action.note?.id : null;
    },
    getAwakenProgress() {
      if (!activeGazeId || !cards.has(activeGazeId)) return 0;
      return cards.get(activeGazeId).memory;
    },
    tick(t, dt = 0.016) {
      if (animated) {
        const u = Math.min(1, (t - animated.start) / 520);
        animated.proxy.position.z = 0.137 + 0.22 * (1 - u) ** 3;
        animated.proxy.scale.setScalar(0.86 + 0.14 * u);
        if (u === 1) animated = null;
      }
      // Smoothly awaken gazed note and slowly fade unwatched notes into nostalgic mist
      for (const [id, entry] of cards) {
        if (id === activeGazeId) {
          entry.memory = Math.min(1, entry.memory + dt * 1.15);
        } else {
          entry.memory = Math.max(0.12, entry.memory - dt * 0.045);
        }
        const m = entry.memory;
        entry.veil.opacity = (1 - m) * 0.42;
        entry.glow.opacity = Math.max(0, (m - 0.55) / 0.45) * 0.62;
        if (!animated || animated.proxy !== entry.proxy) {
          entry.proxy.position.z = entry.baseZ + m * 0.014;
        }
      }
    }
  };
}
