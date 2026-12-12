import * as T from 'three';
import { box } from './architecture.js';
import { layout } from './data/layout.js';
import { exhibition } from './data/exhibition.js';
import { wallMount } from './spatial.js';
import { canvasMap, paragraph, printPlane, sans, serif } from './displays.js';
import { colors, ornaments } from './services.js';
import { UNIT4_FONTS, loadImage } from './unit4-data.js';

export const noteFont = Object.fromEntries(
  Object.entries(UNIT4_FONTS).map(([k, v]) => [k, v.family])
);

function buildNoteTexture(note) {
  const c = document.createElement('canvas');
  c.width = 540;
  c.height = 640;
  const ctx = c.getContext('2d');
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;

  const drawCard = (artImg, doodleImg) => {
    const w = c.width, h = c.height;
    ctx.fillStyle = colors[note.color] || colors.ivory;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = i % 3 ? '#ffffff14' : '#54463514';
      ctx.fillRect((i * 29771) % w, (i * 9967) % h, 1 + (i % 3), 1);
    }
    const shadow = ctx.createLinearGradient(0, 0, 0, h);
    shadow.addColorStop(0, '#00000012');
    shadow.addColorStop(0.25, '#ffffff06');
    shadow.addColorStop(1, '#ffffff38');
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, w, h);

    // Subtle hairline inner border
    ctx.strokeStyle = 'rgba(72,66,52,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    const hasVisual = Boolean(artImg || doodleImg);
    if (hasVisual) {
      const ix = 36, iy = 40, iw = w - 72, ih = 320;
      ctx.fillStyle = '#faf7f0';
      ctx.fillRect(ix - 6, iy - 6, iw + 12, ih + 12);
      if (artImg) {
        const s = Math.max(iw / artImg.width, ih / artImg.height);
        const dw = artImg.width * s, dh = artImg.height * s;
        ctx.save();
        ctx.beginPath();
        ctx.rect(ix, iy, iw, ih);
        ctx.clip();
        ctx.drawImage(artImg, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
        ctx.restore();
      }
      if (doodleImg) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(ix, iy, iw, ih);
        ctx.clip();
        ctx.drawImage(doodleImg, ix, iy, iw, ih);
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(65,58,48,0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(ix, iy, iw, ih);
    }

    ctx.fillStyle = '#2d2b22';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    const fontFam = noteFont[note.font] || serif;
    const textY = hasVisual ? 390 : 108;
    const fontSize = hasVisual ? 38 : 48;
    ctx.font = `${fontSize}px ${fontFam}`;
    paragraph(ctx, note.text, 38, textY, w - 76, Math.round(fontSize * 1.45), hasVisual ? 3 : 5);

    ctx.font = '23px ' + sans;
    ctx.fillStyle = '#575547';
    const sig = note.author || (note.demo ? '芳草年年 · 典藏' : (!note.anonymous && note.name) || '匿名');
    ctx.fillText('— ' + sig, 38, h - 62);

    ctx.font = '38px ' + serif;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#5c6650';
    ctx.fillText(ornaments[note.ornament] || '', w - 34, h - 72);
    ctx.textAlign = 'left';
    tex.needsUpdate = true;
  };

  drawCard(null, null);
  if (note.image?.url || note.doodle) {
    Promise.all([
      note.image?.url ? loadImage(note.image.url) : Promise.resolve(null),
      note.doodle ? loadImage(note.doodle) : Promise.resolve(null)
    ]).then(([artImg, doodleImg]) => {
      if (artImg || doodleImg) drawCard(artImg, doodleImg);
    });
  }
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

  const oak = new T.MeshStandardMaterial({ color: '#b59367', roughness: 0.86 });
  const linen = canvasMap(1340, 510, (ctx, cw, ch) => {
    ctx.fillStyle = '#d9c8a8';
    ctx.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 48000; i++) {
      ctx.fillStyle = i % 2 ? '#6b51391a' : '#fff6e13d';
      ctx.fillRect((i * 1621) % cw, (i * 4729) % ch, 3, 1);
    }
  });
  group.add(box(w + 0.10, h + 0.10, 0.085, oak, 0, 0, 0.059));
  const backing = printPlane(w, h, linen);
  backing.position.z = 0.107;
  group.add(backing);

  const header = printPlane(
    w - 0.48,
    0.45,
    canvasMap(1400, 108, (ctx, cw) => {
      ctx.fillStyle = '#464437';
      ctx.font = '46px ' + serif;
      ctx.fillText(exhibition.question, 12, 62);
      ctx.textAlign = 'right';
      ctx.font = '22px ' + sans;
      ctx.fillStyle = '#5c5a4c';
      ctx.fillText('芳草年年 · 凝视唤醒正在褪色的记忆  /  点击查看精致海报', cw - 12, 61);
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
  const order = [0,1,2,3,4,5,6,7,8,11,12,13,14,15,16,17,9,10,20,21,22,23,24,25,26,18,19];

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
        (col - (columns - 1) / 2) * slotW + 0.017 * Math.sin(slot * 12),
        0.365 - row * slotH + 0.019 * Math.cos(slot),
        baseZ
      );
      proxy.rotation.z = (((slot * 17) % 13) - 6) * 0.011;

      const cardW = slotW * 0.84;
      const cardH = slotH * 0.90;

      const shadow = printPlane(
        cardW * 1.03,
        cardH * 1.03,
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
        title: `凝视唤醒 · 查看海报「${note.text.slice(0, 12)}${note.text.length > 12 ? '…' : ''}」`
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
        entry.veil.opacity = (1 - m) * 0.56;
        entry.glow.opacity = Math.max(0, (m - 0.55) / 0.45) * 0.62;
        if (!animated || animated.proxy !== entry.proxy) {
          entry.proxy.position.z = entry.baseZ + m * 0.014;
        }
      }
    }
  };
}
