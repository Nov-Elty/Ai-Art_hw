/**
 * 《在生命有限的地方》单元四《芳草年年》3D 沉浸式交互展厅 v2.0
 * 融合五重 Novelty 交互机制：
 * 1. 凝视即留存（记忆墙卡片缓慢遗忘褪色，凝视或献花唤醒复燃）
 * 2. 3D 发光芳草花海（墓志铭长成 3D 发光花，漫步经过花草物理摇曳生光）
 * 3. 900 个月的生命刻度柱（直击“有限感”，点亮未来月格带入创作）
 * 4. 声波化花（Web Audio API 实时声音采样或模拟声纹生成独一无二的年轮花）
 * 5. 来自米特兰的回信（提交后触发火漆盲盒交换，收获古人/陌生人共鸣回信）
 */
(function () {
  if (typeof THREE === "undefined") {
    alert("Three.js 加载失败，请确认网络连接正常后刷新页面。");
    return;
  }

  const STORAGE_KEY = "fangcao_memory_wall_v1";

  // 空间边界与障碍物碰撞体（呼应课程平面图最右侧单元四区域）
  const ROOM = { minX: -8.5, maxX: 8.5, minZ: -4.5, maxZ: 4.5, height: 4.6 };
  const OBSTACLES = [
    { minX: -3.5, maxX: 3.1, minZ: 2.0, maxZ: 5.2 },   // 平面图南侧凸出隔墙（卫生间/过道）
    { minX: 3.9, maxX: 5.3, minZ: -1.0, maxZ: 0.5 },   // 中央互动触摸台
    { minX: -4.2, maxX: -0.8, minZ: -4.9, maxZ: -3.1 },// 亡灵节阶梯祭坛
    { minX: -5.0, maxX: -3.4, minZ: 0.9, maxZ: 2.3 },  // 生命刻度沙漏柱
  ];

  // ==================== 全局状态 ====================
  let scene, camera, renderer;
  const clock = new THREE.Clock();
  const interactables = [];
  const memoryWallSlots = []; // { mesh, glowMesh, vitality, cardId, awakenedFlash }
  const gardenFlowers = [];   // { group, head, x, z, baseScale, currentScale, phase, swayX, swayZ, lastChime }
  const candleFlames = [];
  let petalParticles = null;
  let hourglassOrb = null;

  const player = {
    pos: new THREE.Vector3(-7.2, 1.68, 0.2),
    yaw: -Math.PI / 2,
    pitch: 0,
    speed: 4.2,
    keys: {},
    pointerLocked: false,
    draggingLook: false,
    lastMouse: { x: 0, y: 0 },
    modalOpen: true,
    hoveredObj: null,
  };

  let wallCards = [];
  let activeModalCardId = null;
  let pickedMonthInfo = null;

  // 触摸台创作状态
  const kioskState = {
    text: "春风吹过的地方，我曾认真爱过这人间。",
    author: "",
    theme: "marigold",
    paper: "rice",
    layout: "postcard",
    seed: 20261210,
    voiceDNA: null,
    stickers: [
      { id: "k1", type: "marigold", x: 765, y: 655, scale: 0.95, rotation: 0.1 },
      { id: "k2", type: "seal", x: 775, y: 1055, scale: 0.85, rotation: 0 },
    ],
  };

  // ==================== 柔和五声音阶风铃音频引擎（Web Audio API） ====================
  const SoundFX = {
    enabled: true,
    ctx: null,
    notes: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5], // C5 D5 E5 G5 A5 C6
    ensureCtx() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },
    playChime(index = -1, volume = 0.08, duration = 1.2) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const freq = index >= 0
        ? this.notes[index % this.notes.length]
        : this.notes[Math.floor(Math.random() * this.notes.length)];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration + 0.05);
    },
    playChord() {
      [0, 2, 4].forEach((n, i) => setTimeout(() => this.playChime(n, 0.07, 1.8), i * 110));
    },
  };

  // ==================== 初始化 ====================
  function init() {
    loadWallCards();
    initThree();
    buildArchitecture();
    buildMarigoldPath();
    buildCuratorialExhibits();
    buildOfrendaAltar();
    buildLifeHourglassPillar();
    buildGlowingGarden();
    buildInteractiveKiosk();
    buildMemoryProjectionWall();
    buildFloatingPetals();

    bindControls();
    bindUI();
    initHourglassUI();
    initVoiceCaptureUI();
    renderKioskPreview();
    animate();
  }

  function initThree() {
    const container = document.getElementById("scene-container");
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x110e0c);
    scene.fog = new THREE.FogExp2(0x14100d, 0.024);

    camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.1, 60);
    camera.rotation.order = "YXZ";
    camera.position.copy(player.pos);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffe8cc, 0.52));
    scene.add(new THREE.HemisphereLight(0xffdfb8, 0x241e18, 0.45));

    const lights = [
      { x: -6.2, y: 4.1, z: 0, color: 0xffc680, intensity: 1.0, dist: 12 },
      { x: -2.2, y: 4.0, z: -2.5, color: 0xffb259, intensity: 1.35, dist: 11 },
      { x: -4.2, y: 3.6, z: 1.6, color: 0xffd584, intensity: 1.1, dist: 9 },
      { x: 1.9, y: 3.9, z: -1.0, color: 0xdff7d4, intensity: 1.0, dist: 10 }, // 发光花海柔光
      { x: 5.0, y: 4.0, z: -0.5, color: 0xffe4c4, intensity: 1.2, dist: 12 },
      { x: 6.2, y: 3.8, z: 2.6, color: 0xffb861, intensity: 1.2, dist: 11 },
    ];
    lights.forEach((l) => {
      const pt = new THREE.PointLight(l.color, l.intensity, l.dist, 1.4);
      pt.position.set(l.x, l.y, l.z);
      scene.add(pt);
      const lamp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.18, 0.24, 12),
        new THREE.MeshStandardMaterial({ color: 0x1a1715, emissive: l.color, emissiveIntensity: 0.35 })
      );
      lamp.position.set(l.x, 4.36, l.z);
      scene.add(lamp);
    });

    window.addEventListener("resize", () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  // ==================== 建筑空间 ====================
  function buildArchitecture() {
    const floorTex = createFloorTexture();
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(9, 5);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18.4, 10.4),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72, metalness: 0.08 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(18.4, 10.4),
      new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 0.9 })
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = ROOM.height;
    scene.add(ceiling);

    const beamMat = new THREE.MeshStandardMaterial({ color: 0x2a211a, roughness: 0.8 });
    for (let x = -8; x <= 8; x += 2.0) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 10.2), beamMat);
      beam.position.set(x, ROOM.height - 0.1, 0);
      scene.add(beam);
    }

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x26221e, roughness: 0.88 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x161310, roughness: 0.7 });
    const addWall = (w, h, d, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      m.position.set(x, y, z);
      scene.add(m);
      const kick = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.16, d + 0.03), trimMat);
      kick.position.set(x, 0.08, z);
      scene.add(kick);
    };

    addWall(18.4, ROOM.height, 0.25, 0, ROOM.height / 2, -5.0);
    addWall(18.4, ROOM.height, 0.25, 0, ROOM.height / 2, 5.0);
    addWall(0.25, ROOM.height, 10.2, 9.0, ROOM.height / 2, 0);
    addWall(0.25, ROOM.height, 10.2, -9.0, ROOM.height / 2, 0);
    addWall(6.0, ROOM.height, 2.6, -0.2, ROOM.height / 2, 3.7); // 平面图南侧凸出隔墙

    const introPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.6),
      new THREE.MeshBasicMaterial({ map: createTitleWallTexture() })
    );
    introPlane.position.set(-8.84, 2.25, -1.6);
    introPlane.rotation.y = Math.PI / 2;
    scene.add(introPlane);

    const exitSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.7),
      new THREE.MeshBasicMaterial({ map: createSimpleSignTexture("← 展厅出口 EXIT", "返回第三单元《落红如雨》方向", "#2f7a53") })
    );
    exitSign.position.set(-6.4, 2.8, 4.85);
    exitSign.rotation.y = Math.PI;
    scene.add(exitSign);

    const qWall = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 1.9),
      new THREE.MeshBasicMaterial({ map: createQuestionWallTexture() })
    );
    qWall.position.set(-0.2, 2.2, 2.38);
    qWall.rotation.y = Math.PI;
    scene.add(qWall);
  }

  // ==================== 万寿菊引路花径 ====================
  function buildMarigoldPath() {
    const petalColors = [0xf4b247, 0xe88322, 0xffcc66, 0xd65e1a];
    const geo = new THREE.CircleGeometry(0.11, 7);
    const pts = [
      [-7.8, 0.2], [-6.6, -0.2], [-5.2, -0.5], [-3.6, -0.9],
      [-1.8, -1.0], [0.2, -0.6], [2.2, -0.3], [4.2, 0.2], [5.8, 1.8],
    ];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      for (let step = 0; step < 14; step++) {
        const t = step / 14;
        const px = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 0.65;
        const pz = z1 + (z2 - z1) * t + (Math.random() - 0.5) * 0.65;
        const m = new THREE.Mesh(
          geo,
          new THREE.MeshBasicMaterial({
            color: petalColors[Math.floor(Math.random() * petalColors.length)],
            transparent: true,
            opacity: 0.72 + Math.random() * 0.25,
            side: THREE.DoubleSide,
          })
        );
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = Math.random() * Math.PI * 2;
        const sc = 0.55 + Math.random() * 1.1;
        m.scale.set(sc, sc * 0.6, 1);
        m.position.set(px, 0.012 + Math.random() * 0.004, pz);
        scene.add(m);
      }
    }
  }

  // ==================== 策展展板 ====================
  function buildCuratorialExhibits() {
    const exhibits = [
      { id: "ex-borgia", cat: "第一幕 · 文化导入", title: "《博尔贾手抄本》阿兹特克生死循环观", meta: "15世纪末—16世纪初 | Wikimedia Commons Public Domain", desc: "在阿兹特克古老宇宙观中，生命、死亡与重生不断循环。死亡并非毁灭，而是灵魂踏上前往米特兰冥界（Mictlan）的旅程。", theme: "cosmos", quote: "死亡不是毁灭，而是去往另一个平行世界。", pos: [-6.1, 2.15, -4.84], rotY: 0, size: [2.2, 1.55] },
      { id: "ex-marigold", cat: "第一幕 · 文化导入", title: "墨西哥亡灵节 · 万寿菊引路花径", meta: "当代纪实摄影 | Wikimedia Commons", desc: "橙黄色的万寿菊（Cempasúchil）铺成从家门通向祭坛的“引路星光”，照亮亡灵归途。", theme: "marigold", quote: "橙黄花瓣与浓郁香气，是亡灵回家的引路星光。", pos: [0.9, 2.15, -4.84], rotY: 0, size: [2.2, 1.55] },
      { id: "ex-coco", cat: "第一幕 · 文化导入", title: "《寻梦环游记》与“终极死亡”", meta: "2017年 | 皮克斯动画工作室设定解析", desc: "“死亡不是生命的终点，遗忘才是永恒的消亡。”只要世上还有生者记得，灵魂便从未真正消散。", theme: "marigold", quote: "死亡不是生命的终点，遗忘才是永恒的消亡。", pos: [3.8, 2.15, -4.84], rotY: 0, size: [2.2, 1.55] },
      { id: "ex-shitiesheng", cat: "第二幕 · 文学死亡书写", title: "史铁生《我与地坛》节选", meta: "1991年 | 《上海文学》首发", desc: "“死是一件不必急于求成的事，死是一个必然会降临的节日。”以从容豁达的中式哲思回归当下。", theme: "mountain", quote: "死是一件不必急于求成的事，\n死是一个必然会降临的节日。", pos: [6.8, 2.15, -4.84], rotY: 0, size: [2.0, 1.55] },
      { id: "ex-keats", cat: "第二幕 · 文学墓志铭", title: "约翰·济慈罗马墓碑铭文", meta: "1821年 | 罗马新教公墓", desc: "英国诗人济慈临终前自拟：“此地长眠者，声名水上书”。", theme: "ink", quote: "此地长眠者，声名水上书。", pos: [8.84, 2.15, -2.5], rotY: -Math.PI / 2, size: [1.85, 1.45] },
      { id: "ex-shaw", cat: "第二幕 · 幽默墓志铭", title: "乔治·萧伯纳自拟墓志铭", meta: "1950年 | 爱尔兰剧作家", desc: "“我就知道，如果我活得够久，这种事迟早会发生。”用英式幽默举重若轻地消解沉重。", theme: "collage", quote: "我就知道，如果我活得够久，\n这种事迟早会发生。", pos: [8.84, 2.15, -0.1], rotY: -Math.PI / 2, size: [1.85, 1.45] },
      { id: "ex-netizen", cat: "第二幕 · 普通人手迹", title: "当代普通人的手写墓志铭精选", meta: "2020s | 团队线下展览与小红书调研收集", desc: "“假寐，盖以诱敌。” / “我爱吃炒饭！I ♥ CF”——日常烟火气与幽默同样是最动人的生命注脚。", theme: "collage", quote: "「假寐，盖以诱敌。」\n「我爱吃炒饭！I ♥ CF」", pos: [8.84, 2.15, 2.3], rotY: -Math.PI / 2, size: [1.85, 1.45] },
    ];

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x171411, roughness: 0.5, metalness: 0.35 });
    exhibits.forEach((ex) => {
      const [w, h] = ex.size;
      const texCanvas = createExhibitPosterCanvas(ex);
      const tex = new THREE.CanvasTexture(texCanvas);
      tex.encoding = THREE.sRGBEncoding;

      const group = new THREE.Group();
      group.position.set(...ex.pos);
      group.rotation.y = ex.rotY;
      group.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.08), frameMat));

      const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
      art.position.z = 0.045;
      art.userData = {
        interactType: "exhibit",
        promptText: `查看展品《${ex.title}》`,
        data: { ...ex, imgUrl: texCanvas.toDataURL("image/png") },
      };
      group.add(art);
      interactables.push(art);
      scene.add(group);
    });
  }

  // ==================== 亡灵节阶梯祭坛 ====================
  function buildOfrendaAltar() {
    const altar = new THREE.Group();
    altar.position.set(-2.5, 0, -4.1);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.78 });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0x9e3b22, roughness: 0.85 });

    [
      { w: 2.9, h: 0.45, d: 1.4, y: 0.225, z: 0 },
      { w: 2.2, h: 0.45, d: 0.95, y: 0.675, z: -0.22 },
      { w: 1.4, h: 0.45, d: 0.52, y: 1.125, z: -0.44 },
    ].forEach((t) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), woodMat);
      box.position.set(0, t.y, t.z);
      altar.add(box);
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.03, 0.04, t.d + 0.03), clothMat);
      cloth.position.set(0, t.y + t.h / 2 + 0.01, t.z);
      altar.add(cloth);
    });

    const photoFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.68, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xd99b38, metalness: 0.4, roughness: 0.4 })
    );
    photoFrame.position.set(0, 1.72, -0.44);
    altar.add(photoFrame);

    const flowerGeo = new THREE.DodecahedronGeometry(0.11, 1);
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf29224, emissive: 0x6b2c06, emissiveIntensity: 0.45 });
    [[-1.15, 0.56, 0.42], [-0.85, 0.56, 0.48], [0.85, 0.56, 0.48], [1.15, 0.56, 0.42], [-0.78, 1.01, 0.08], [0.78, 1.01, 0.08]].forEach(([fx, fy, fz]) => {
      const fl = new THREE.Mesh(flowerGeo, flowerMat);
      fl.position.set(fx, fy, fz);
      altar.add(fl);
    });

    const waxMat = new THREE.MeshStandardMaterial({ color: 0xf5ebd6 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd266 });
    [[-0.4, 0.45, 0.46], [0.4, 0.45, 0.46], [-0.45, 0.9, 0.1], [0.45, 0.9, 0.1]].forEach(([cx, cy, cz]) => {
      const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.24, 10), waxMat);
      wax.position.set(cx, cy + 0.12, cz);
      altar.add(wax);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), flameMat);
      flame.position.set(cx, cy + 0.28, cz);
      altar.add(flame);
      candleFlames.push({ mesh: flame, baseY: cy + 0.28, phase: Math.random() * 6.28 });
    });

    const altarLight = new THREE.PointLight(0xff9b38, 1.35, 6.5);
    altarLight.position.set(0, 1.6, 0.5);
    altar.add(altarLight);

    const hitBox = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.9, 1.4), new THREE.MeshBasicMaterial({ visible: false }));
    hitBox.position.set(0, 0.95, 0);
    hitBox.userData = {
      interactType: "exhibit",
      promptText: "了解亡灵节家庭祭坛（Ofrenda）装置",
      data: {
        cat: "第一幕 · 立体空间装置",
        title: "亡灵节家庭祭坛（Ofrenda）复原装置",
        meta: "墨西哥传统文化装置",
        desc: "三级阶梯象征天地与冥界的连接，万寿菊指引归途，摇曳烛火与照片迎接所爱之人短暂重逢。",
        imgUrl: createExhibitPosterCanvas({ cat: "第一幕 · 立体装置", title: "亡灵节家庭祭坛 Ofrenda", theme: "marigold", quote: "烛火、照片与万寿菊，\n是生者为逝者留下的归途。" }).toDataURL("image/png"),
      },
    };
    altar.add(hitBox);
    interactables.push(hitBox);
    scene.add(altar);
  }

  // ==================== 【亮点3】3D 发光生命沙漏刻度柱 ====================
  function buildLifeHourglassPillar() {
    const pillar = new THREE.Group();
    pillar.position.set(-4.2, 0, 1.6);

    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e1915, roughness: 0.4, metalness: 0.4 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0a843, emissive: 0x6b3a08, emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.25 });

    // 上下金属台座
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.36, 24), darkMat);
    base.position.y = 0.18;
    pillar.add(base);

    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 24), goldMat);
    topCap.position.y = 2.45;
    pillar.add(topCap);

    // 透明光柱玻璃罩
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 2.0, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xffdfaa, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
    );
    glass.position.y = 1.38;
    pillar.add(glass);

    // 内部悬浮旋转的金色沙漏光球（象征900个月刻度）
    const orbGroup = new THREE.Group();
    orbGroup.position.y = 1.4;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 1),
      new THREE.MeshStandardMaterial({ color: 0xffc864, emissive: 0xe07b22, emissiveIntensity: 0.85, wireframe: true })
    );
    orbGroup.add(core);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.015, 8, 32), goldMat);
    ring1.rotation.x = Math.PI / 3;
    orbGroup.add(ring1);
    pillar.add(orbGroup);
    hourglassOrb = orbGroup;

    // 地面发光提示环
    const floorRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.82, 32),
      new THREE.MeshBasicMaterial({ color: 0xffcc66, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.015;
    pillar.add(floorRing);

    // 顶部标牌
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.38),
      new THREE.MeshBasicMaterial({ map: createSimpleSignTexture("900个月生命刻度", "按 [E] 展开你的有限时光", "#f0a843"), side: THREE.DoubleSide })
    );
    sign.position.set(0, 2.82, 0);
    sign.rotation.y = Math.PI / 4;
    pillar.add(sign);

    // 交互热区
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 2.6, 12), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 1.3;
    hit.userData = {
      interactType: "hourglass",
      promptText: "体验「900 个月的生命刻度」时间装置",
    };
    pillar.add(hit);
    interactables.push(hit);

    scene.add(pillar);
  }

  // ==================== 【亮点2】《芳草年年》3D 发光花海庭院 ====================
  function buildGlowingGarden() {
    // 庭院柔和发光地面微光圆床（x=1.8, z=-1.1）
    const bed = new THREE.Mesh(
      new THREE.CircleGeometry(1.95, 36),
      new THREE.MeshStandardMaterial({ color: 0x1f2d23, emissive: 0x16261a, emissiveIntensity: 0.55, roughness: 0.9 })
    );
    bed.rotation.x = -Math.PI / 2;
    bed.position.set(1.8, 0.014, -1.1);
    scene.add(bed);

    const rim = new THREE.Mesh(
      new THREE.RingGeometry(1.94, 2.02, 42),
      new THREE.MeshBasicMaterial({ color: 0x6ba87c, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.set(1.8, 0.018, -1.1);
    scene.add(rim);

    // 根据预置的记忆墙卡片种下初始 8 株发光花
    wallCards.slice(0, 8).forEach((card, i) => {
      const ang = (i / 8) * Math.PI * 2 + 0.3;
      const rad = 0.75 + (i % 2) * 0.65;
      spawnGardenFlower(card, 1.8 + Math.cos(ang) * rad, -1.1 + Math.sin(ang) * rad, false);
    });
  }

  function spawnGardenFlower(card, x, z, animateGrow = true) {
    const group = new THREE.Group();
    group.position.set(x, 0.02, z);

    const colorMap = {
      marigold: { petal: 0xf49d2a, glow: 0xd96b14 },
      ink: { petal: 0xb8d4d9, glow: 0x4f7f8c },
      cosmos: { petal: 0x8ea8f5, glow: 0x3b58b5 },
      mountain: { petal: 0x76c794, glow: 0x2d7849 },
      collage: { petal: 0xf26d5b, glow: 0xb53424 },
    };
    const pal = colorMap[card.theme] || colorMap.marigold;

    // 弯曲花茎
    const h = 0.75 + Math.random() * 0.55;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.028, h, 8),
      new THREE.MeshStandardMaterial({ color: 0x3f7852, emissive: 0x163320, emissiveIntensity: 0.4 })
    );
    stem.position.y = h / 2;
    group.add(stem);

    // 两片嫩叶
    const leafGeo = new THREE.SphereGeometry(0.08, 6, 6);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x569c6b, emissive: 0x1e472b, emissiveIntensity: 0.4 });
    [-1, 1].forEach((dir) => {
      const lf = new THREE.Mesh(leafGeo, leafMat);
      lf.scale.set(1.6, 0.35, 0.7);
      lf.position.set(dir * 0.1, h * 0.45, 0);
      lf.rotation.z = dir * 0.45;
      group.add(lf);
    });

    // 发光花冠
    const head = new THREE.Group();
    head.position.y = h;
    const petalMat = new THREE.MeshStandardMaterial({
      color: pal.petal,
      emissive: pal.glow,
      emissiveIntensity: 0.75,
      roughness: 0.35,
    });
    const petalCount = 7;
    for (let p = 0; p < petalCount; p++) {
      const a = (p / petalCount) * Math.PI * 2;
      const pet = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 7), petalMat);
      pet.scale.set(1.3, 0.45, 0.8);
      pet.position.set(Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09);
      pet.rotation.y = -a;
      head.add(pet);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff0b8 }));
    head.add(core);
    group.add(head);

    // 悬浮在花冠上方的迷你诗行标牌（Sprite）
    const labelTex = createFlowerLabelTexture(card.text);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex, transparent: true, opacity: 0.9 }));
    sprite.scale.set(0.95, 0.28, 1);
    sprite.position.y = h + 0.28;
    group.add(sprite);

    const startScale = animateGrow ? 0.05 : 1.0;
    group.scale.setScalar(startScale);
    scene.add(group);

    gardenFlowers.push({
      group,
      head,
      x,
      z,
      baseScale: 1.0,
      currentScale: startScale,
      phase: Math.random() * 6.28,
      swayX: 0,
      swayZ: 0,
      lastChime: 0,
    });
  }

  // ==================== 中央互动触摸台 ====================
  function buildInteractiveKiosk() {
    const kiosk = new THREE.Group();
    kiosk.position.set(4.6, 0, -0.25);
    kiosk.rotation.y = -Math.PI / 5;

    const baseMat = new THREE.MeshStandardMaterial({ color: 0x241d17, roughness: 0.55, metalness: 0.25 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe69c38, emissive: 0x5c3008, emissiveIntensity: 0.4, metalness: 0.6, roughness: 0.3 });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.8), baseMat);
    plinth.position.y = 0.07;
    kiosk.add(plinth);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.96, 0.42), baseMat);
    pillar.position.y = 0.62;
    kiosk.add(pillar);
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.72, 0.07), goldMat);
    bezel.position.set(0, 1.18, 0.08);
    bezel.rotation.x = -0.52;
    kiosk.add(bezel);

    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 0.62),
      new THREE.MeshBasicMaterial({ map: createKioskScreenTexture() })
    );
    screenMesh.position.set(0, 1.2, 0.118);
    screenMesh.rotation.x = -0.52;
    screenMesh.userData = {
      interactType: "kiosk",
      promptText: "打开互动创作台 · 声波化花 & 写下墓志铭",
    };
    kiosk.add(screenMesh);
    interactables.push(screenMesh);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 0.93, 36),
      new THREE.MeshBasicMaterial({ color: 0xf0a843, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.015;
    kiosk.add(ring);
    scene.add(kiosk);
  }

  // ==================== 【亮点1】会慢慢遗忘的 3D 记忆投影墙 ====================
  function buildMemoryProjectionWall() {
    const backing = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x0e0b09, roughness: 0.95 })
    );
    backing.position.set(6.05, 2.15, 4.84);
    backing.rotation.y = Math.PI;
    scene.add(backing);

    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 0.52),
      new THREE.MeshBasicMaterial({ map: createSimpleSignTexture("芳草年年 · 凝视即留存记忆墙", "无人注视的记忆会缓缓褪色 · 凝视卡片或献花可重新唤醒", "#e07b22") })
    );
    banner.position.set(6.05, 3.62, 4.8);
    banner.rotation.y = Math.PI;
    scene.add(banner);

    const cols = 4, rows = 2, cardW = 1.02, cardH = 1.36, gapX = 0.24, gapY = 0.22;
    const startX = 6.05 + ((cols - 1) * (cardW + gapX)) / 2;
    const startY = 2.62;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const x = startX - c * (cardW + gapX);
        const y = startY - r * (cardH + gapY);

        const glowMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(cardW + 0.07, cardH + 0.07),
          new THREE.MeshBasicMaterial({ color: 0xf4a83b, transparent: true, opacity: 0.5 })
        );
        glowMesh.position.set(x, y, 4.8);
        glowMesh.rotation.y = Math.PI;
        scene.add(glowMesh);

        const mesh = new THREE.Mesh(
          new THREE.PlaneGeometry(cardW, cardH),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 })
        );
        mesh.position.set(x, y, 4.78);
        mesh.rotation.y = Math.PI;
        // 故意给初始卡片不同的留存度，让用户一走进来就能直观看到“正在褪色 vs 明亮”的对比！
        const initVitality = idx === 0 ? 1.0 : 0.35 + (idx % 3) * 0.22;
        const slot = { mesh, glowMesh, vitality: initVitality, cardId: null, awakenedNotified: initVitality > 0.95 };
        mesh.userData = {
          interactType: "wallCard",
          slotIndex: idx,
          slotRef: slot,
          promptText: "查看记忆墙卡片",
        };
        scene.add(mesh);
        memoryWallSlots.push(slot);
        interactables.push(mesh);
      }
    }
    refreshMemoryWallTextures();
  }

  function refreshMemoryWallTextures() {
    memoryWallSlots.forEach((slot, idx) => {
      const card = wallCards[idx];
      if (!card) return;
      const img = new Image();
      img.onload = () => {
        const tex = new THREE.Texture(img);
        tex.encoding = THREE.sRGBEncoding;
        tex.needsUpdate = true;
        if (slot.mesh.material.map) slot.mesh.material.map.dispose();
        slot.mesh.material.map = tex;
        slot.mesh.material.needsUpdate = true;
      };
      img.src = card.imageData;
      slot.cardId = card.id;
      slot.mesh.userData.cardId = card.id;
      slot.mesh.userData.author = card.author;
      slot.mesh.userData.flowers = card.flowers || 0;
    });
  }

  // ==================== 空中花瓣粒子 ====================
  function buildFloatingPetals() {
    const count = 170;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 17;
      positions[i * 3 + 1] = Math.random() * 4.4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 9.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    petalParticles = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0xf5b041, size: 0.085, transparent: true, opacity: 0.78 })
    );
    scene.add(petalParticles);
  }

  // ==================== 移动、碰撞、凝视唤醒与花海物理互动 ====================
  function bindControls() {
    const dom = renderer.domElement;
    document.addEventListener("keydown", (e) => {
      player.keys[e.code] = true;
      if (e.code === "KeyE" && !player.modalOpen && player.hoveredObj) {
        triggerInteract(player.hoveredObj);
      }
      if (e.code === "Escape") closeAllModals();
    });
    document.addEventListener("keyup", (e) => { player.keys[e.code] = false; });

    dom.addEventListener("click", () => {
      if (player.modalOpen) return;
      if (player.pointerLocked && player.hoveredObj) {
        triggerInteract(player.hoveredObj);
      } else if (!player.pointerLocked && dom.requestPointerLock) {
        dom.requestPointerLock();
      }
    });
    document.addEventListener("pointerlockchange", () => {
      player.pointerLocked = document.pointerLockElement === dom;
    });
    dom.addEventListener("mousedown", (e) => {
      if (player.modalOpen || player.pointerLocked) return;
      player.draggingLook = true;
      player.lastMouse = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener("mouseup", () => { player.draggingLook = false; });
    window.addEventListener("mousemove", (e) => {
      if (player.modalOpen) return;
      if (player.pointerLocked) {
        player.yaw -= e.movementX * 0.0022;
        player.pitch = Math.max(-1.15, Math.min(1.15, player.pitch - e.movementY * 0.0022));
      } else if (player.draggingLook) {
        const dx = e.clientX - player.lastMouse.x;
        const dy = e.clientY - player.lastMouse.y;
        player.lastMouse = { x: e.clientX, y: e.clientY };
        player.yaw -= dx * 0.004;
        player.pitch = Math.max(-1.15, Math.min(1.15, player.pitch - dy * 0.004));
      }
    });
  }

  function isBlocked(x, z) {
    if (x < ROOM.minX || x > ROOM.maxX || z < ROOM.minZ || z > ROOM.maxZ) return true;
    for (const o of OBSTACLES) {
      if (x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ) return true;
    }
    return false;
  }

  const raycaster = new THREE.Raycaster();
  const centerNDC = new THREE.Vector2(0, 0);
  const crosshairEl = document.getElementById("crosshair");
  const gazeCircle = document.getElementById("gaze-progress-circle");
  const promptEl = document.getElementById("interact-prompt");
  const promptLabel = document.getElementById("interact-label");

  function updateMovementAndGaze(dt, elapsed) {
    if (!player.modalOpen) {
      const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
      const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
      const move = new THREE.Vector3();
      if (player.keys["KeyW"] || player.keys["ArrowUp"]) move.add(forward);
      if (player.keys["KeyS"] || player.keys["ArrowDown"]) move.sub(forward);
      if (player.keys["KeyD"] || player.keys["ArrowRight"]) move.add(right);
      if (player.keys["KeyA"] || player.keys["ArrowLeft"]) move.sub(right);

      if (move.lengthSq() > 0) {
        move.normalize();
        const spd = (player.keys["ShiftLeft"] || player.keys["ShiftRight"]) ? player.speed * 1.65 : player.speed;
        const nx = player.pos.x + move.x * spd * dt;
        const nz = player.pos.z + move.z * spd * dt;
        if (!isBlocked(nx, player.pos.z)) player.pos.x = nx;
        if (!isBlocked(player.pos.x, nz)) player.pos.z = nz;
      }

      camera.position.copy(player.pos);
      camera.rotation.y = player.yaw;
      camera.rotation.x = player.pitch;
      updateZoneIndicator();
    }

    // 射线检测
    raycaster.setFromCamera(centerNDC, camera);
    const hits = raycaster.intersectObjects(interactables, false);
    const hit = !player.modalOpen ? hits.find((h) => h.distance <= 5.5) : null;
    let gazedSlot = null;

    if (hit && hit.object.userData && hit.object.userData.interactType) {
      player.hoveredObj = hit.object;
      crosshairEl.classList.add("active");
      promptEl.classList.remove("hidden");

      if (hit.object.userData.interactType === "wallCard") {
        gazedSlot = hit.object.userData.slotRef;
        const pct = Math.round(gazedSlot.vitality * 100);
        const statusTxt = pct < 96 ? `记忆留存 ${pct}% · 凝视唤醒中…` : `记忆已点亮 100%`;
        promptLabel.textContent = `${hit.object.userData.author || "记忆卡片"}（${statusTxt}）· 按 [E] 阅读献花`;
      } else {
        promptLabel.textContent = hit.object.userData.promptText || "交互查看";
      }
    } else {
      player.hoveredObj = null;
      crosshairEl.classList.remove("active");
      promptEl.classList.add("hidden");
    }

    // 【亮点1】更新记忆墙所有卡片的衰减（遗忘）与凝视唤醒
    memoryWallSlots.forEach((slot) => {
      if (slot === gazedSlot) {
        slot.vitality = Math.min(1.0, slot.vitality + dt * 0.45);
        if (slot.vitality >= 0.99 && !slot.awakenedNotified) {
          slot.awakenedNotified = true;
          SoundFX.playChime(-1, 0.08, 1.4);
          showToast("✦ 你的凝视重新点亮了一段即将褪色的记忆");
        }
      } else {
        // 缓慢遗忘衰减（约 60 秒慢慢淡化到 20%，保留朦胧轮廓）
        slot.vitality = Math.max(0.2, slot.vitality - dt * 0.014);
        if (slot.vitality < 0.72) slot.awakenedNotified = false;
      }

      const v = slot.vitality;
      slot.mesh.material.opacity = 0.25 + v * 0.75;
      slot.mesh.material.color.setRGB(0.45 + v * 0.55, 0.42 + v * 0.58, 0.38 + v * 0.62);
      slot.glowMesh.material.opacity = Math.max(0.03, (v - 0.25) * 0.78);
    });

    // 更新准星金色进度环
    if (gazedSlot) {
      const dashOffset = 113.1 * (1 - gazedSlot.vitality);
      gazeCircle.style.strokeDashoffset = String(dashOffset);
    } else {
      gazeCircle.style.strokeDashoffset = "113.1";
    }

    // 【亮点2】3D 发光花海：新花破土生长 + 玩家走近花草摇曳与风铃
    gardenFlowers.forEach((fl) => {
      if (fl.currentScale < fl.baseScale) {
        fl.currentScale = Math.min(fl.baseScale, fl.currentScale + dt * 0.85);
        fl.group.scale.setScalar(fl.currentScale);
      }
      const dx = fl.x - player.pos.x;
      const dz = fl.z - player.pos.z;
      const dist = Math.hypot(dx, dz);
      let targetSwayX = Math.sin(elapsed * 1.4 + fl.phase) * 0.06;
      let targetSwayZ = Math.cos(elapsed * 1.2 + fl.phase) * 0.06;

      if (dist < 1.35 && dist > 0.01) {
        const push = (1.35 - dist) * 0.38;
        targetSwayZ += (dx / dist) * push;
        targetSwayX -= (dz / dist) * push;
        if (elapsed - fl.lastChime > 2.2) {
          fl.lastChime = elapsed;
          SoundFX.playChime(-1, 0.045, 0.9);
        }
      }
      fl.swayX += (targetSwayX - fl.swayX) * Math.min(1, dt * 6);
      fl.swayZ += (targetSwayZ - fl.swayZ) * Math.min(1, dt * 6);
      fl.group.rotation.x = fl.swayX;
      fl.group.rotation.z = fl.swayZ;
      fl.head.rotation.y = elapsed * 0.35 + fl.phase;
    });
  }

  function triggerInteract(obj) {
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
    const { interactType, data, cardId, slotRef } = obj.userData;
    if (interactType === "kiosk") {
      openKioskModal();
    } else if (interactType === "hourglass") {
      openHourglassModal();
    } else if (interactType === "exhibit") {
      openExhibitModal(data, false);
    } else if (interactType === "wallCard") {
      const card = wallCards.find((c) => c.id === cardId);
      if (card) {
        if (slotRef) slotRef.vitality = 1.0;
        activeModalCardId = card.id;
        openExhibitModal({
          cat: `第三幕 · 记忆投影墙 · ${card.tag || "观众共创"}`,
          title: `“${card.text}”`,
          meta: `—— ${card.author} | ${card.date || ""}`,
          desc: card.note || "点亮在《芳草年年》记忆墙上的生命注脚。",
          imgUrl: card.imageData,
          flowers: card.flowers || 0,
        }, true);
      }
    }
  }

  // ==================== UI 绑定与 5 大互动弹窗 ====================
  function bindUI() {
    document.getElementById("btn-enter-gallery").addEventListener("click", () => {
      document.getElementById("welcome-overlay").classList.add("hidden");
      player.modalOpen = false;
      SoundFX.playChord();
      if (renderer.domElement.requestPointerLock) renderer.domElement.requestPointerLock();
    });

    // 音效开关
    const soundBtn = document.getElementById("btn-toggle-sound");
    soundBtn.addEventListener("click", () => {
      SoundFX.enabled = !SoundFX.enabled;
      soundBtn.textContent = SoundFX.enabled ? "🔔 音效：开" : "🔕 音效：关";
      if (SoundFX.enabled) SoundFX.playChime(2, 0.06, 0.8);
    });

    // 6 个快捷瞬移点
    const teleport = (x, z, yaw, label) => {
      player.pos.set(x, 1.68, z);
      player.yaw = yaw;
      player.pitch = 0;
      showToast(`已前往：${label}`);
    };
    document.getElementById("btn-tp-intro").addEventListener("click", () => teleport(-2.5, -0.8, 0, "亡灵节祭坛"));
    document.getElementById("btn-tp-hourglass").addEventListener("click", () => teleport(-5.8, 1.6, -Math.PI / 2, "900个月生命刻度柱"));
    document.getElementById("btn-tp-refs").addEventListener("click", () => teleport(5.4, -0.5, -Math.PI / 2, "古今墓志铭展墙"));
    document.getElementById("btn-tp-garden").addEventListener("click", () => teleport(0.1, -1.1, -Math.PI / 2, "3D 发光芳草花海"));
    document.getElementById("btn-tp-kiosk").addEventListener("click", () => teleport(2.8, -1.3, -Math.PI * 0.72, "中央互动创作台"));
    document.getElementById("btn-tp-wall").addEventListener("click", () => teleport(6.0, 1.4, Math.PI, "凝视唤醒记忆投影墙"));

    document.getElementById("btn-close-exhibit").addEventListener("click", closeAllModals);
    document.getElementById("btn-resume-walk").addEventListener("click", closeAllModals);
    document.getElementById("btn-close-kiosk").addEventListener("click", closeAllModals);
    document.getElementById("btn-close-hourglass").addEventListener("click", closeAllModals);

    document.getElementById("btn-3d-flower").addEventListener("click", () => {
      const card = wallCards.find((c) => c.id === activeModalCardId);
      if (!card) return;
      card.flowers = (card.flowers || 0) + 1;
      document.getElementById("flower-num").textContent = String(card.flowers);
      const slot = memoryWallSlots.find((s) => s.cardId === card.id);
      if (slot) slot.vitality = 1.0;
      saveWallCards();
      refreshMemoryWallTextures();
      SoundFX.playChord();
      showToast("🌼 已献上一朵万寿菊，记忆重新点亮！");
    });

    // 触摸台表单
    const kText = document.getElementById("k-text");
    const kAuthor = document.getElementById("k-author");
    const kTheme = document.getElementById("k-theme");
    const kPaper = document.getElementById("k-paper");
    const kLayout = document.getElementById("k-layout");

    kText.value = kioskState.text;
    kText.addEventListener("input", () => {
      kioskState.text = kText.value;
      kioskState.seed = ArtEngine.hashText(kioskState.text || "fangcao");
      const auto = ArtEngine.detectThemeFromText(kioskState.text);
      kioskState.theme = auto.theme;
      kTheme.value = auto.theme;
      renderKioskPreview();
    });
    kAuthor.addEventListener("input", () => { kioskState.author = kAuthor.value; renderKioskPreview(); });
    kTheme.addEventListener("change", () => { kioskState.theme = kTheme.value; renderKioskPreview(); });
    kPaper.addEventListener("change", () => { kioskState.paper = kPaper.value; renderKioskPreview(); });
    kLayout.addEventListener("change", () => { kioskState.layout = kLayout.value; renderKioskPreview(); });

    document.querySelectorAll(".k-chip").forEach((c) => {
      c.addEventListener("click", () => {
        kText.value = c.dataset.t;
        kText.dispatchEvent(new Event("input"));
      });
    });
    document.querySelectorAll(".k-st-btn[data-st]").forEach((btn) => {
      btn.addEventListener("click", () => {
        kioskState.stickers.push({
          id: `ks-${Date.now()}-${Math.random()}`,
          type: btn.dataset.st,
          x: 160 + Math.random() * 580,
          y: 160 + Math.random() * 760,
          scale: 0.95,
          rotation: (Math.random() - 0.5) * 0.4,
        });
        renderKioskPreview();
      });
    });
    document.getElementById("k-st-clear").addEventListener("click", () => {
      kioskState.stickers = [];
      renderKioskPreview();
    });
    document.getElementById("btn-k-download").addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = document.getElementById("kiosk-canvas").toDataURL("image/png");
      a.download = `芳草年年_3D展厅纪念卡_${Date.now()}.png`;
      a.click();
    });

    // 提交创作：上墙 + 庭院破土长花 + 触发米特兰回信
    document.getElementById("btn-k-publish").addEventListener("click", () => {
      const clean = kioskState.text.trim();
      if (!clean) { showToast("请先写下你的墓志铭"); return; }

      const imageData = document.getElementById("kiosk-canvas").toDataURL("image/png");
      const newCard = {
        id: `user3d-${Date.now()}`,
        text: clean,
        author: kioskState.author.trim() || "一位路过的生者",
        tag: "观众共创",
        theme: kioskState.theme,
        isUserCreated: true,
        date: `${ArtEngine.formatToday()} · 3D展厅共创`,
        flowers: 1,
        note: pickedMonthInfo
          ? `带着对生命第 ${pickedMonthInfo.month} 个月的期许写下，并化作庭院中的一株发光花。`
          : "在 3D 虚拟展厅亲手创作，并化作庭院中的一株发光花。",
        imageData,
      };
      wallCards.unshift(newCard);
      saveWallCards();
      refreshMemoryWallTextures();
      if (memoryWallSlots[0]) memoryWallSlots[0].vitality = 1.0;

      // 在庭院中种下一株会破土生长的新花
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.35 + Math.random() * 1.25;
      spawnGardenFlower(newCard, 1.8 + Math.cos(ang) * rad, -1.1 + Math.sin(ang) * rad, true);

      document.getElementById("kiosk-modal").classList.add("hidden");
      SoundFX.playChord();
      openMictlanLetterModal(newCard);
    });

    // 米特兰回信拆信交互
    document.getElementById("btn-open-letter").addEventListener("click", () => {
      document.getElementById("envelope-closed").classList.add("hidden");
      document.getElementById("envelope-opened").classList.remove("hidden");
      SoundFX.playChord();
    });
    document.getElementById("btn-letter-done").addEventListener("click", () => {
      closeAllModals();
      // 视角切到可以同时欣赏庭院新花与发光记忆墙的位置
      player.pos.set(4.5, 1.68, 1.3);
      player.yaw = Math.PI * 0.85;
      player.pitch = 0;
      showToast("🌼 你的墓志铭已长成发光花，并点亮在 3D 记忆墙上！");
    });
  }

  // ==================== 【亮点3】900个月生命刻度 UI ====================
  function initHourglassUI() {
    const ageInput = document.getElementById("hg-age-input");
    const grid = document.getElementById("hg-grid");
    const stats = document.getElementById("hg-stats");
    const selectedInfo = document.getElementById("hg-selected-info");

    const buildGrid = () => {
      const age = Math.max(1, Math.min(74, parseInt(ageInput.value, 10) || 21));
      const lived = age * 12;
      const left = 900 - lived;
      stats.innerHTML = `你已经走过 <strong>${lived}</strong> 个月，余下约 <strong>${left}</strong> 个月。点击任意一颗未来的星格，带它去写下你的墓志铭。`;
      grid.innerHTML = "";
      for (let i = 0; i < 900; i++) {
        const cell = document.createElement("div");
        cell.className = "hg-cell " + (i < lived ? "past" : i === lived ? "now" : "future");
        if (i > lived) {
          cell.title = `第 ${i + 1} 个月（约 ${Math.floor(i / 12)} 岁 ${(i % 12) + 1} 月）`;
          cell.addEventListener("click", () => {
            grid.querySelectorAll(".picked").forEach((el) => el.classList.remove("picked"));
            cell.classList.add("picked");
            const y = Math.floor(i / 12);
            const m = (i % 12) + 1;
            pickedMonthInfo = { month: i + 1, ageText: `${y}岁第${m}个月` };
            selectedInfo.textContent = `✦ 已点亮未来第 ${i + 1} 个月（约 ${y} 岁时）——愿那时你仍热爱这有限人间`;
            SoundFX.playChime(i % 6, 0.06, 0.9);
          });
        }
        grid.appendChild(cell);
      }
    };

    ageInput.addEventListener("input", buildGrid);
    buildGrid();

    document.getElementById("btn-hg-to-kiosk").addEventListener("click", () => {
      document.getElementById("hourglass-modal").classList.add("hidden");
      if (pickedMonthInfo) {
        const t = document.getElementById("k-text");
        t.value = `在生命有限的900个月里，愿我在${pickedMonthInfo.ageText}，仍认真爱着这人间。`;
        t.dispatchEvent(new Event("input"));
      }
      openKioskModal();
    });
  }

  // ==================== 【亮点4】声波化花 UI ====================
  function initVoiceCaptureUI() {
    const btnRec = document.getElementById("btn-record-voice");
    const btnMock = document.getElementById("btn-mock-voice");
    const btnClear = document.getElementById("btn-clear-voice");
    const statusEl = document.getElementById("voice-status");
    const waveCanvas = document.getElementById("voice-wave-canvas");
    const wCtx = waveCanvas.getContext("2d");

    const drawWave = (bins) => {
      wCtx.fillStyle = "#1b1714";
      wCtx.fillRect(0, 0, waveCanvas.width, waveCanvas.height);
      if (!bins) return;
      const barW = waveCanvas.width / bins.length;
      bins.forEach((v, i) => {
        const h = Math.max(4, v * (waveCanvas.height - 6));
        wCtx.fillStyle = "#f4b247";
        wCtx.fillRect(i * barW + 2, (waveCanvas.height - h) / 2, Math.max(3, barW - 4), h);
      });
    };
    drawWave(null);

    btnMock.addEventListener("click", () => {
      const bins = Array.from({ length: 24 }, () => 0.25 + Math.random() * 0.72);
      kioskState.voiceDNA = { bins, energy: 0.78, pitch: 0.35 + Math.random() * 0.5 };
      drawWave(bins);
      statusEl.textContent = "已生成专属声波年轮花 ✦";
      SoundFX.playChord();
      renderKioskPreview();
    });

    btnClear.addEventListener("click", () => {
      kioskState.voiceDNA = null;
      drawWave(null);
      statusEl.textContent = "未采集";
      renderKioskPreview();
    });

    btnRec.addEventListener("click", async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        statusEl.textContent = "当前浏览器不支持麦克风，已切换模拟声纹";
        btnMock.click();
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const AC = window.AudioContext || window.webkitAudioContext;
        const aCtx = new AC();
        const src = aCtx.createMediaStreamSource(stream);
        const analyser = aCtx.createAnalyser();
        analyser.fftSize = 64;
        src.connect(analyser);

        const dataArr = new Uint8Array(analyser.frequencyBinCount);
        const accum = new Float32Array(24);
        let frames = 0;

        btnRec.classList.add("recording");
        btnRec.textContent = "● 正在聆听你的声音 (3s)…";
        statusEl.textContent = "请轻声说一句话或吹一口气";

        const startT = performance.now();
        const tick = () => {
          analyser.getByteFrequencyData(dataArr);
          const curBins = [];
          for (let i = 0; i < 24; i++) {
            const v = (dataArr[i] || 0) / 255;
            accum[i] += v;
            curBins.push(v);
          }
          frames++;
          drawWave(curBins);
          if (performance.now() - startT < 3000) {
            requestAnimationFrame(tick);
          } else {
            stream.getTracks().forEach((tr) => tr.stop());
            aCtx.close().catch(() => {});
            btnRec.classList.remove("recording");
            btnRec.textContent = "● 录制 3 秒声音化花";

            const avgBins = Array.from(accum, (s) => Math.max(0.18, Math.min(1, (s / Math.max(1, frames)) * 1.45)));
            const energy = avgBins.reduce((a, b) => a + b, 0) / avgBins.length;
            const highEnergy = avgBins.slice(12).reduce((a, b) => a + b, 0);
            const pitch = Math.min(1, highEnergy / (avgBins.reduce((a, b) => a + b, 0) + 0.01) * 1.6);

            kioskState.voiceDNA = { bins: avgBins, energy: Math.max(0.55, energy), pitch };
            drawWave(avgBins);
            statusEl.textContent = "真实声波已化作专属年轮花 ✦";
            SoundFX.playChord();
            renderKioskPreview();
          }
        };
        tick();
      } catch (err) {
        statusEl.textContent = "未获麦克风权限，已用模拟声纹替代";
        btnMock.click();
      }
    });
  }

  // ==================== 【亮点5】来自米特兰的回信 ====================
  function openMictlanLetterModal(userCard) {
    player.modalOpen = true;
    const pool = wallCards.filter((c) => c.id !== userCard.id);
    // 优先匹配相同意象主题的同行者
    const matched = pool.find((c) => c.theme === userCard.theme) || pool[Math.floor(Math.random() * pool.length)];
    document.getElementById("envelope-closed").classList.remove("hidden");
    document.getElementById("envelope-opened").classList.add("hidden");
    document.getElementById("letter-quote").textContent = `“${matched.text}”`;
    document.getElementById("letter-from").textContent = `—— ${matched.author}`;
    document.getElementById("letter-blessing").textContent =
      "在生命有限的地方，我们用记忆对抗遗忘。愿这句跨越时空的回响，伴随你认真度过接下来的每一个平凡日子。";
    document.getElementById("letter-modal").classList.remove("hidden");
  }

  function renderKioskPreview() {
    ArtEngine.renderCard(document.getElementById("kiosk-canvas"), kioskState, { showSelection: false });
  }

  function openExhibitModal(data, isWallCard) {
    player.modalOpen = true;
    document.getElementById("exhibit-cat").textContent = data.cat;
    document.getElementById("exhibit-title").textContent = data.title;
    document.getElementById("exhibit-meta").textContent = data.meta;
    document.getElementById("exhibit-desc").textContent = data.desc;
    document.getElementById("exhibit-img").src = data.imgUrl;
    const flowerBtn = document.getElementById("btn-3d-flower");
    flowerBtn.classList.toggle("hidden", !isWallCard);
    if (isWallCard) document.getElementById("flower-num").textContent = String(data.flowers || 0);
    document.getElementById("exhibit-modal").classList.remove("hidden");
  }

  function openKioskModal() {
    player.modalOpen = true;
    renderKioskPreview();
    document.getElementById("kiosk-modal").classList.remove("hidden");
  }

  function openHourglassModal() {
    player.modalOpen = true;
    document.getElementById("hourglass-modal").classList.remove("hidden");
  }

  function closeAllModals() {
    ["exhibit-modal", "kiosk-modal", "hourglass-modal", "letter-modal"].forEach((id) => {
      document.getElementById(id).classList.add("hidden");
    });
    if (document.getElementById("welcome-overlay").classList.contains("hidden")) {
      player.modalOpen = false;
    }
  }

  // ==================== 区域指示器 & 小地图 ====================
  const zoneEl = document.getElementById("zone-indicator");
  function updateZoneIndicator() {
    const { x, z } = player.pos;
    if (x < -5.2) zoneEl.textContent = "当前区域：单元四入口 · 万寿菊引路花径";
    else if (x < -2.6 && z > 0.3) zoneEl.textContent = "当前区域：900 个月的生命刻度柱";
    else if (x < 0.2 && z < 0.5) zoneEl.textContent = "当前区域：第一幕 · 亡灵节文化导入与祭坛";
    else if (x >= 0.2 && x < 3.6 && z < 1.2) zoneEl.textContent = "当前区域：芳草年年 · 3D 发光花海庭院";
    else if (x > 6.0 && z < 2.0) zoneEl.textContent = "当前区域：第二幕 · 古今与当代墓志铭展墙";
    else if (z >= 1.5 && x >= 2.5) zoneEl.textContent = "当前区域：第三幕 · 凝视唤醒记忆投影墙";
    else zoneEl.textContent = "当前区域：第三幕 · 声波化花互动创作台";
  }

  const miniCanvas = document.getElementById("minimap-canvas");
  const miniCtx = miniCanvas.getContext("2d");
  function drawMinimap() {
    const W = miniCanvas.width, H = miniCanvas.height;
    miniCtx.clearRect(0, 0, W, H);
    const mapX = (wx) => ((wx + 9) / 18) * (W - 20) + 10;
    const mapZ = (wz) => ((wz + 5) / 10) * (H - 20) + 10;

    miniCtx.strokeStyle = "rgba(240, 168, 67, 0.5)";
    miniCtx.lineWidth = 1.5;
    miniCtx.strokeRect(10, 10, W - 20, H - 20);

    // 凸出卫生间隔墙
    miniCtx.fillStyle = "rgba(180, 140, 100, 0.25)";
    miniCtx.fillRect(mapX(-3.2), mapZ(2.4), mapX(2.8) - mapX(-3.2), mapZ(5) - mapZ(2.4));

    // 生命刻度柱
    miniCtx.fillStyle = "#ffe08a";
    miniCtx.beginPath();
    miniCtx.arc(mapX(-4.2), mapZ(1.6), 4.5, 0, Math.PI * 2);
    miniCtx.fill();

    // 3D 发光花海庭院
    miniCtx.fillStyle = "rgba(107, 168, 124, 0.35)";
    miniCtx.beginPath();
    miniCtx.arc(mapX(1.8), mapZ(-1.1), 16, 0, Math.PI * 2);
    miniCtx.fill();

    // 祭坛 & 触摸台 & 记忆墙
    miniCtx.fillStyle = "#e07b22";
    miniCtx.fillRect(mapX(-3.9), mapZ(-4.8), 26, 9);
    miniCtx.fillStyle = "#f4b247";
    miniCtx.beginPath();
    miniCtx.arc(mapX(4.6), mapZ(-0.25), 5, 0, Math.PI * 2);
    miniCtx.fill();
    miniCtx.fillStyle = "#ffbe55";
    miniCtx.fillRect(mapX(3.4), mapZ(4.6), mapX(8.6) - mapX(3.4), 4);

    // 玩家位置与朝向
    const px = mapX(player.pos.x), pz = mapZ(player.pos.z);
    const ang = Math.atan2(-Math.cos(player.yaw), -Math.sin(player.yaw));
    miniCtx.fillStyle = "rgba(244, 178, 71, 0.28)";
    miniCtx.beginPath();
    miniCtx.moveTo(px, pz);
    miniCtx.arc(px, pz, 18, ang - 0.5, ang + 0.5);
    miniCtx.closePath();
    miniCtx.fill();
    miniCtx.fillStyle = "#ff5c47";
    miniCtx.beginPath();
    miniCtx.arc(px, pz, 3.8, 0, Math.PI * 2);
    miniCtx.fill();
  }

  // ==================== 渲染主循环 ====================
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    updateMovementAndGaze(dt, elapsed);
    drawMinimap();

    if (hourglassOrb) {
      hourglassOrb.rotation.y = elapsed * 0.7;
      hourglassOrb.position.y = 1.4 + Math.sin(elapsed * 1.8) * 0.08;
    }

    candleFlames.forEach((f) => {
      f.mesh.position.y = f.baseY + Math.sin(elapsed * 7 + f.phase) * 0.008;
      const s = 0.85 + Math.sin(elapsed * 11 + f.phase) * 0.14;
      f.mesh.scale.set(0.8 * s, 1.6 * s, 0.8 * s);
    });

    if (petalParticles) {
      const pos = petalParticles.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - dt * 0.22;
        let x = pos.getX(i) + Math.sin(elapsed * 0.8 + i) * dt * 0.08;
        if (y < 0.05) y = 4.35;
        pos.setXY(i, x, y);
      }
      pos.needsUpdate = true;
    }

    renderer.render(scene, camera);
  }

  // ==================== 记忆墙数据初始化 ====================
  function loadWallCards() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) { wallCards = parsed; return; }
      }
    } catch (_) {}

    const defaults = [
      { id: "s1", text: "死是一件不必急于求成的事，死是一个必然会降临的节日。", author: "史铁生《我与地坛》", tag: "诗意哲思", theme: "mountain", paper: "rice", layout: "monument", seed: 199101, date: "1991 · 文学选段", flowers: 28, note: "以豁达平静的中式哲思回归当下。", stickers: [{ id: "a", type: "sprout", x: 760, y: 1030, scale: 1.0, rotation: 0 }] },
      { id: "s2", text: "假寐，盖以诱敌。", author: "展厅匿名观众", tag: "幽默烟火", theme: "collage", paper: "kraft", layout: "monument", seed: 202602, date: "参考案例 · 网友手迹", flowers: 41, note: "以经典幽默消解死亡的沉重。", stickers: [{ id: "b", type: "seal", x: 750, y: 1050, scale: 0.9, rotation: 0 }] },
      { id: "s3", text: "我爱吃炒饭！I ♥ CF", author: "爱吃炒饭的理想主义者", tag: "幽默烟火", theme: "collage", paper: "rice", layout: "postcard", seed: 202603, date: "参考案例 · 网友手迹", flowers: 53, note: "藏在日常烟火气里的真挚热爱。", stickers: [{ id: "c", type: "marigold", x: 760, y: 650, scale: 1.0, rotation: 0.2 }] },
      { id: "s4", text: "此地长眠者，声名水上书。", author: "约翰·济慈", tag: "诗意哲思", theme: "ink", paper: "moss", layout: "vertical", seed: 182102, date: "1821 · 罗马新教公墓", flowers: 34, note: "浪漫主义诗人的诗意凝视。", stickers: [] },
      { id: "s5", text: "死亡从不是终点，同样也蕴含着新生的希望。", author: "展厅匿名观众", tag: "温柔告别", theme: "marigold", paper: "rice", layout: "postcard", seed: 202605, date: "参考案例 · 网友手迹", flowers: 24, note: "在终结处看见新生。", stickers: [{ id: "d", type: "marigold", x: 760, y: 120, scale: 0.9, rotation: 0 }] },
      { id: "s6", text: "我就知道，如果我活得够久，这种事迟早会发生。", author: "乔治·萧伯纳", tag: "幽默烟火", theme: "collage", paper: "kraft", layout: "postcard", seed: 195011, date: "1950 · 名人墓志铭", flowers: 37, note: "坦然洒脱的英式幽默。", stickers: [{ id: "e", type: "stamp", x: 760, y: 140, scale: 0.9, rotation: 0.1 }] },
      { id: "s7", text: "在隆冬，我终于知道，我身上有一个不可战胜的夏天。", author: "阿尔贝·加缪", tag: "热烈当下", theme: "marigold", paper: "night", layout: "monument", seed: 195407, date: "1954 ·《重返蒂帕萨》", flowers: 46, note: "确认内心不可磨灭的生命热忱。", stickers: [{ id: "f", type: "candle", x: 140, y: 1030, scale: 1.0, rotation: 0 }] },
      { id: "s8", text: "我与春风皆过客，你携秋水揽星河。", author: "林间拾花人", tag: "温柔告别", theme: "cosmos", paper: "night", layout: "postcard", seed: 202608, date: "2026.12 · 观众共创", flowers: 19, note: "留给生者的温柔祝福。", stickers: [{ id: "g", type: "star", x: 760, y: 130, scale: 1.0, rotation: 0 }] },
    ];
    wallCards = defaults.map((d) => ({ ...d, imageData: ArtEngine.renderToDataURL(d) }));
    saveWallCards();
  }

  function saveWallCards() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(wallCards)); } catch (_) {}
  }

  // ==================== 程序化纹理工具 ====================
  function createFloorTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#2b2520"; ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(255, 240, 220, 0.05)"; ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 252, 252); ctx.strokeRect(258, 258, 252, 252);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(255, 232, 200, ${Math.random() * 0.04})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createFlowerLabelTexture(text) {
    const c = document.createElement("canvas");
    c.width = 480; c.height = 140;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(20, 16, 13, 0.72)";
    ctx.strokeStyle = "rgba(244, 178, 71, 0.65)";
    ctx.lineWidth = 3;
    ctx.fillRect(8, 12, 464, 116);
    ctx.strokeRect(8, 12, 464, 116);
    ctx.fillStyle = "#fff6e5";
    ctx.font = '600 30px "Noto Serif SC", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const short = text.length > 13 ? text.slice(0, 12) + "…" : text;
    ctx.fillText(`“${short}”`, 240, 70);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createTitleWallTexture() {
    const c = document.createElement("canvas");
    c.width = 1400; c.height = 650;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#1e1a17"; ctx.fillRect(0, 0, 1400, 650);
    ctx.strokeStyle = "rgba(240, 168, 67, 0.45)"; ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, 1344, 594);
    ctx.fillStyle = "#f0a843"; ctx.font = '600 28px "Noto Sans SC", sans-serif';
    ctx.fillText("UNIT 04 · 《在生命有限的地方》第四单元", 86, 128);
    ctx.fillStyle = "#fff7ea"; ctx.font = '700 108px "Noto Serif SC", serif';
    ctx.fillText("芳 草 年 年", 82, 268);
    ctx.fillStyle = "#d9c7ad"; ctx.font = '400 38px "Noto Serif SC", serif';
    ctx.fillText("“野火烧不尽，春风吹又生。”", 86, 355);
    ctx.fillStyle = "rgba(246, 239, 228, 0.75)"; ctx.font = '400 25px "Noto Sans SC", sans-serif';
    ctx.fillText("凝视唤醒褪色记忆 · 900个月生命刻度 · 声波化花 · 3D发光花海", 86, 470);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createQuestionWallTexture() {
    const c = document.createElement("canvas");
    c.width = 1200; c.height = 480;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#221c17"; ctx.fillRect(0, 0, 1200, 480);
    ctx.strokeStyle = "rgba(240, 168, 67, 0.35)"; ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 1152, 432);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f0a843"; ctx.font = '600 24px "Noto Sans SC", sans-serif';
    ctx.fillText("✦  CURATORIAL QUESTION  ✦", 600, 115);
    ctx.fillStyle = "#fff6e8"; ctx.font = '700 54px "Noto Serif SC", serif';
    ctx.fillText("如果遗忘才是真正的终点，", 600, 230);
    ctx.fillText("你希望以怎样的姿态被记住？", 600, 312);
    ctx.fillStyle = "rgba(246, 239, 228, 0.65)"; ctx.font = '400 22px "Noto Sans SC", sans-serif';
    ctx.fillText("→ 穿过前方发光花海，在创作台留下你的声音与铭文", 600, 405);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createSimpleSignTexture(mainText, subText, accent) {
    const c = document.createElement("canvas");
    c.width = 1024; c.height = 240;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#171310"; ctx.fillRect(0, 0, 1024, 240);
    ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.strokeRect(10, 10, 1004, 220);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff8ec"; ctx.font = '700 50px "Noto Serif SC", serif';
    ctx.fillText(mainText, 512, 112);
    ctx.fillStyle = accent; ctx.font = '500 26px "Noto Sans SC", sans-serif';
    ctx.fillText(subText, 512, 178);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createKioskScreenTexture() {
    const c = document.createElement("canvas");
    c.width = 960; c.height = 620;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 960, 620);
    g.addColorStop(0, "#241b13"); g.addColorStop(1, "#18241d");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 620);
    ctx.strokeStyle = "#f0a843"; ctx.lineWidth = 6; ctx.strokeRect(24, 24, 912, 572);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f0a843"; ctx.font = '600 28px "Noto Sans SC", sans-serif';
    ctx.fillText("✦ 声波化花 · 墓志铭共创台 ✦", 480, 138);
    ctx.fillStyle = "#fff7ea"; ctx.font = '700 64px "Noto Serif SC", serif';
    ctx.fillText("写下你的墓志铭", 480, 260);
    ctx.fillStyle = "rgba(255, 244, 224, 0.78)"; ctx.font = '400 28px "Noto Sans SC", sans-serif';
    ctx.fillText("声波生成年轮花 · 种出3D发光花 · 收获米特兰回信", 480, 345);
    ctx.fillStyle = "#e07b22"; ctx.fillRect(280, 428, 400, 84);
    ctx.fillStyle = "#fff"; ctx.font = '700 32px "Noto Sans SC", sans-serif';
    ctx.fillText("按 [E] 或点击开始创作", 480, 482);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createExhibitPosterCanvas(ex) {
    const c = document.createElement("canvas");
    c.width = 1000; c.height = 720;
    const ctx = c.getContext("2d");
    const artCanvas = document.createElement("canvas");
    artCanvas.width = 900; artCanvas.height = 1200;
    ArtEngine.renderCard(artCanvas, { text: ex.quote || ex.title, author: ex.cat, theme: ex.theme || "marigold", paper: "rice", layout: "monument", seed: ArtEngine.hashText(ex.title), stickers: [] }, { showSelection: false });
    ctx.fillStyle = "#f6f0e4"; ctx.fillRect(0, 0, 1000, 720);
    ctx.strokeStyle = "rgba(47, 82, 62, 0.3)"; ctx.lineWidth = 4; ctx.strokeRect(20, 20, 960, 680);
    ctx.drawImage(artCanvas, 80, 82, 740, 580, 48, 56, 460, 608);
    ctx.fillStyle = "#d9721e"; ctx.font = '600 22px "Noto Sans SC", sans-serif';
    ctx.fillText(ex.cat, 545, 115);
    ctx.fillStyle = "#1f2421"; ctx.font = '700 34px "Noto Serif SC", serif';
    wrapAndDraw(ctx, ex.title, 545, 175, 405, 48);
    ctx.strokeStyle = "rgba(47, 82, 62, 0.25)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(545, 290); ctx.lineTo(930, 290); ctx.stroke();
    ctx.fillStyle = "#354a3d"; ctx.font = '600 28px "Noto Serif SC", serif';
    wrapAndDraw(ctx, `“${ex.quote || ""}”`, 545, 360, 405, 44);
    ctx.fillStyle = "#7a7f79"; ctx.font = '400 20px "Noto Sans SC", sans-serif';
    ctx.fillText("走近按 [E] 查看完整策展解读", 545, 648);
    return c;
  }

  function wrapAndDraw(ctx, text, x, y, maxW, lineH) {
    let curY = y;
    String(text).split("\n").forEach((p) => {
      let line = "";
      for (let i = 0; i < p.length; i++) {
        const test = line + p[i];
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, x, curY); line = p[i]; curY += lineH;
        } else line = test;
      }
      if (line) { ctx.fillText(line, x, curY); curY += lineH; }
    });
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000);
  }

  window.addEventListener("DOMContentLoaded", init);
})();
