/**
 * 《在生命有限的地方》单元四《芳草年年》3D 美术馆级虚拟展厅 v3.0
 * 视觉与建筑全面精修：
 * - ACESFilmic 电影级色调映射 + PCFSoft 实时软阴影 + PBR 程序化微水泥/石膏/胡桃木贴图
 * - 真实轨道射灯系统 + 柔和体积光锥（丁达尔光束）+ 天花隐藏式洗墙灯槽
 * - 美术馆级立体双层画框 + 独立墙面展签 + 观展实木长椅 + 空间导流隔断墙
 * - 墨西哥镂空剪纸彩旗（Papel Picado）+ 精致三级亡灵节祭坛（烛光摇曳光晕）
 * - 枯山水石材花坛 + 弧形茎叶多层发光万寿菊花海 + 300粒子旋转沙漏光柱
 * - 保留全部五重 Novelty 交互（凝视唤醒记忆墙、3D花海摇曳、900月生命刻度、声波化花、米特兰回信）
 */
(function () {
  if (typeof THREE === "undefined") {
    alert("Three.js 加载失败，请确认网络连接正常后刷新页面。");
    return;
  }

  const STORAGE_KEY = "fangcao_memory_wall_v1";

  // 展厅物理尺寸与障碍物（对应平面图最右侧单元四拐角区域，1 unit = 1m）
  const ROOM = { minX: -8.45, maxX: 8.45, minZ: -4.45, maxZ: 4.45, height: 4.8 };
  const OBSTACLES = [
    { minX: -3.5, maxX: 3.1, minZ: 2.0, maxZ: 5.2 },     // 平面图南侧凸出隔墙（卫生间/通道）
    { minX: 4.0, maxX: 5.3, minZ: -1.0, maxZ: 0.5 },     // 中央互动触摸台
    { minX: -4.3, maxX: -0.7, minZ: -4.9, maxZ: -3.0 },  // 亡灵节阶梯祭坛
    { minX: -5.0, maxX: -3.4, minZ: 0.85, maxZ: 2.35 },  // 生命刻度沙漏柱
    { minX: -1.1, maxX: 0.7, minZ: 0.35, maxZ: 1.25 },   // 观展实木长椅 1
    { minX: 6.1, maxX: 7.4, minZ: -0.9, maxZ: 0.7 },     // 观展实木长椅 2
  ];

  // ==================== 全局变量 ====================
  let scene, camera, renderer;
  const clock = new THREE.Clock();
  const interactables = [];
  const exhibitMeshRefs = [];
  const memoryWallSlots = [];
  const gardenFlowers = [];
  const candleFlames = [];
  const papelFlags = [];
  let petalParticles = null;
  let hourglassGroup = null;
  let glowSpriteTex = null;

  const player = {
    pos: new THREE.Vector3(-7.3, 1.66, -0.2),
    yaw: -Math.PI / 2,
    pitch: 0,
    speed: 4.0,
    walkTime: 0,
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

  // ==================== 五声音阶风铃音频引擎 ====================
  const SoundFX = {
    enabled: true,
    ctx: null,
    notes: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5],
    ensureCtx() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    playChime(index = -1, volume = 0.075, duration = 1.25) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const freq = index >= 0 ? this.notes[index % this.notes.length] : this.notes[Math.floor(Math.random() * this.notes.length)];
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
      [0, 2, 4].forEach((n, i) => setTimeout(() => this.playChime(n, 0.065, 1.7), i * 110));
    },
  };

  // ==================== 初始化 ====================
  function init() {
    loadWallCards();
    initThree();
    glowSpriteTex = createSoftGlowTexture();

    buildMuseumArchitecture();
    buildTrackLightingSystem();
    buildGalleryBenches();
    buildMarigoldPath();
    buildCuratorialExhibits();
    buildOfrendaAltarAndFlags();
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

    // 当高清 AIGC 大图就绪时，刷新全部 3D 展板、记忆投影墙与创作台
    if (ArtEngine.preloadAIGCImages) {
      let timer = null;
      ArtEngine.preloadAIGCImages(() => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          exhibitMeshRefs.forEach((item) => {
            const c = createExhibitPosterCanvas(item.ex);
            const tex = new THREE.CanvasTexture(c);
            tex.encoding = THREE.sRGBEncoding;
            tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
            if (item.mesh.material.map) item.mesh.material.map.dispose();
            item.mesh.material.map = tex;
            item.mesh.material.needsUpdate = true;
            item.mesh.userData.data.imgUrl = c.toDataURL("image/png");
          });
          wallCards.forEach((c) => {
            if (!c.isUserCreated) c.imageData = ArtEngine.renderToDataURL(c);
          });
          saveWallCards();
          refreshMemoryWallTextures();
          renderKioskPreview();
        }, 60);
      });
    }

    animate();
  }

  function initThree() {
    const container = document.getElementById("scene-container");
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x181512);
    scene.fog = new THREE.FogExp2(0x1b1714, 0.017);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 65);
    camera.rotation.order = "YXZ";
    camera.position.copy(player.pos);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    // 电影级 ACES 色调映射 + 柔和阴影
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 美术馆基础柔和漫反射环境光
    scene.add(new THREE.HemisphereLight(0xfff1dc, 0x3a322a, 0.62));
    scene.add(new THREE.AmbientLight(0xffe9d2, 0.24));

    window.addEventListener("resize", () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  // ==================== 1. 美术馆级建筑空间与 PBR 材质 ====================
  function buildMuseumArchitecture() {
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // 地面：精致暖灰微水泥水磨石（带凹凸 BumpMap 和低粗糙微反光）
    const floorDiff = createTerrazzoTexture(false);
    const floorBump = createTerrazzoTexture(true);
    [floorDiff, floorBump].forEach((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(9, 5);
      t.anisotropy = maxAniso;
    });
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorDiff,
      bumpMap: floorBump,
      bumpScale: 0.012,
      roughness: 0.42,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18.4, 10.4), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // 墙面：高级美术馆暖浅灰石膏肌理（告别暗沉黑屋，高级通透！）
    const wallDiff = createPlasterTexture(false);
    const wallBump = createPlasterTexture(true);
    [wallDiff, wallBump].forEach((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(6, 2);
      t.anisotropy = maxAniso;
    });
    const galleryWallMat = new THREE.MeshStandardMaterial({
      map: wallDiff,
      bumpMap: wallBump,
      bumpScale: 0.015,
      roughness: 0.88,
      metalness: 0.02,
    });

    // 深胡桃木装饰护墙板与踢脚线材质
    const woodTex = createWalnutTexture();
    woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
    woodTex.repeat.set(4, 1);
    const walnutMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.52,
      metalness: 0.05,
    });
    const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x241f1b, roughness: 0.55, metalness: 0.25 });

    const addWall = (w, h, d, x, y, z, mat = galleryWallMat) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      m.castShadow = true;
      scene.add(m);
      // 精致深金属踢脚线
      const kick = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.14, d + 0.03), darkTrimMat);
      kick.position.set(x, 0.07, z);
      kick.receiveShadow = true;
      scene.add(kick);
      // 顶部石膏阴角压条
      const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.12, d + 0.04), darkTrimMat);
      crown.position.set(x, ROOM.height - 0.36, z);
      scene.add(crown);
    };

    // 四周主墙
    addWall(18.4, ROOM.height, 0.28, 0, ROOM.height / 2, -5.0); // 北墙
    addWall(18.4, ROOM.height, 0.28, 0, ROOM.height / 2, 5.0);  // 南墙
    addWall(0.28, ROOM.height, 10.2, 9.0, ROOM.height / 2, 0);  // 东墙
    addWall(0.28, ROOM.height, 10.2, -9.0, ROOM.height / 2, 0); // 西墙
    // 南侧凸出隔墙（严格还原课程平面图卫生间/通道凹角）
    addWall(6.0, ROOM.height, 2.6, -0.2, ROOM.height / 2, 3.7);

    // 架构立柱（对应平面图 9000mm 柱网结构，极具真实建筑骨架感）
    const pillarPositions = [[-8.75, -4.75], [-0.2, -4.75], [8.75, -4.75], [8.75, 4.75], [-8.75, 4.75]];
    pillarPositions.forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, ROOM.height, 0.45), darkTrimMat);
      col.position.set(px, ROOM.height / 2, pz);
      col.castShadow = true;
      col.receiveShadow = true;
      scene.add(col);
    });

    // 深色工业风挑高吊顶 + 实木格栅吊梁 + 四周隐藏式暖光灯槽（Cove Light）
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x1d1a17, roughness: 0.92 });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(18.4, 10.4), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = ROOM.height;
    scene.add(ceiling);

    for (let x = -8.2; x <= 8.2; x += 1.65) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 10.0), walnutMat);
      slat.position.set(x, ROOM.height - 0.14, 0);
      scene.add(slat);
    }

    // 隐藏式洗墙暖光灯带（沿北墙与东墙顶部发出柔和金光）
    const coveMat = new THREE.MeshBasicMaterial({ color: 0xffd79e });
    const northCove = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.04, 0.06), coveMat);
    northCove.position.set(0, ROOM.height - 0.42, -4.82);
    scene.add(northCove);
    const eastCove = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 9.4), coveMat);
    eastCove.position.set(8.82, ROOM.height - 0.42, 0);
    scene.add(eastCove);

    // 西墙入口主标题背景板（深胡桃木底座 + 立体浮雕板）
    const titleBacking = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.76, 5.76), walnutMat);
    titleBacking.position.set(-8.82, 2.25, -1.6);
    titleBacking.castShadow = true;
    scene.add(titleBacking);
    const introTex = createTitleWallTexture();
    introTex.anisotropy = maxAniso;
    const introPlane = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.6), new THREE.MeshBasicMaterial({ map: introTex }));
    introPlane.position.set(-8.77, 2.25, -1.6);
    introPlane.rotation.y = Math.PI / 2;
    scene.add(introPlane);

    // 凸出隔墙北立面：暖木边框核心设问墙
    const qBack = new THREE.Mesh(new THREE.BoxGeometry(4.96, 2.06, 0.08), darkTrimMat);
    qBack.position.set(-0.2, 2.2, 2.36);
    scene.add(qBack);
    const qWall = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.9), new THREE.MeshBasicMaterial({ map: createQuestionWallTexture() }));
    qWall.position.set(-0.2, 2.2, 2.31);
    qWall.rotation.y = Math.PI;
    scene.add(qWall);

    // 左下方“展厅出口”发光吊牌
    const exitSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.65),
      new THREE.MeshBasicMaterial({ map: createSimpleSignTexture("← 展厅出口 EXIT", "返回第三单元《落红如雨》方向", "#2e8b57", 2.1, 0.65) })
    );
    exitSign.position.set(-6.4, 3.05, 4.82);
    exitSign.rotation.y = Math.PI;
    scene.add(exitSign);
  }

  // ==================== 2. 轨道射灯系统 + 柔和体积光锥（丁达尔光束） ====================
  function buildTrackLightingSystem() {
    const railMat = new THREE.MeshStandardMaterial({ color: 0x161412, roughness: 0.4, metalness: 0.7 });
    // 两条黑色吊装轨道
    [-2.8, 1.8].forEach((z) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.05, 0.07), railMat);
      rail.position.set(0, 4.18, z);
      scene.add(rail);
    });
    const eastRail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 7.6), railMat);
    eastRail.position.set(6.4, 4.18, 0);
    scene.add(eastRail);

    // 关键聚光灯配置（带真实阴影 + 柔和体积光锥）
    const spots = [
      { pos: [-5.8, 4.1, -2.8], target: [-6.1, 2.1, -4.8], color: 0xffe2bc, intensity: 1.4, cast: false },
      { pos: [-2.5, 4.1, -2.6], target: [-2.5, 1.0, -4.1], color: 0xffc67a, intensity: 2.0, cast: true },  // 亡灵节祭坛主光
      { pos: [1.8, 4.1, -2.2], target: [1.8, 0.5, -1.1], color: 0xe6ffd9, intensity: 1.45, cast: true },  // 发光花海主光
      { pos: [4.6, 4.1, -1.8], target: [4.6, 1.1, -0.25], color: 0xffd79e, intensity: 1.65, cast: true }, // 中央创作台主光
      { pos: [6.4, 4.1, -1.8], target: [8.8, 2.1, -1.5], color: 0xffe8c8, intensity: 1.35, cast: false }, // 东墙墓志铭
      { pos: [6.4, 4.1, 1.6], target: [8.8, 2.1, 1.8], color: 0xffe8c8, intensity: 1.35, cast: false },
      { pos: [6.0, 4.1, 2.3], target: [6.0, 2.1, 4.8], color: 0xffcf87, intensity: 1.5, cast: false },    // 巨幅记忆墙
      { pos: [-4.2, 4.1, 1.8], target: [-4.2, 1.4, 1.6], color: 0xffd994, intensity: 1.5, cast: false },  // 生命刻度柱
    ];

    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3d4 });
    spots.forEach((s) => {
      const light = new THREE.SpotLight(s.color, s.intensity, 13, Math.PI / 4.2, 0.62, 1.35);
      light.position.set(...s.pos);
      light.target.position.set(...s.target);
      if (s.cast) {
        light.castShadow = true;
        light.shadow.mapSize.width = 1024;
        light.shadow.mapSize.height = 1024;
        light.shadow.bias = -0.0005;
      }
      scene.add(light);
      scene.add(light.target);

      // 真实射灯灯头模型（朝向目标点）
      const fixture = new THREE.Group();
      fixture.position.set(...s.pos);
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.22, 14), railMat);
      housing.rotation.x = Math.PI / 2;
      fixture.add(housing);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.072, 14), bulbMat);
      lens.position.z = 0.112;
      fixture.add(lens);
      fixture.lookAt(...s.target);
      scene.add(fixture);

      // 极淡柔和的体积光锥（丁达尔氛围光）
      const coneLen = 3.2;
      const coneGeo = new THREE.ConeGeometry(1.05, coneLen, 20, 1, true);
      coneGeo.translate(0, -coneLen / 2, 0);
      coneGeo.rotateX(-Math.PI / 2);
      const coneMat = new THREE.MeshBasicMaterial({
        color: s.color,
        transparent: true,
        opacity: 0.028,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(...s.pos);
      cone.lookAt(...s.target);
      scene.add(cone);
    });
  }

  // ==================== 3. 美术馆实木观展长椅 ====================
  function buildGalleryBenches() {
    const woodMat = new THREE.MeshStandardMaterial({ map: createWalnutTexture(), roughness: 0.45, metalness: 0.05 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x2c2622, roughness: 0.65, metalness: 0.08 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1a1715, roughness: 0.35, metalness: 0.75 });

    const createBench = (x, z, rotY) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;

      const base = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.07, 0.56), woodMat);
      base.position.y = 0.42;
      base.castShadow = true;
      base.receiveShadow = true;
      g.add(base);

      const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.07, 0.5), leatherMat);
      cushion.position.y = 0.485;
      cushion.castShadow = true;
      g.add(cushion);

      [[-0.64, -0.2], [-0.64, 0.2], [0.64, -0.2], [0.64, 0.2]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.4, 10), legMat);
        leg.position.set(lx, 0.2, lz);
        leg.castShadow = true;
        g.add(leg);
      });
      scene.add(g);
    };

    createBench(-0.2, 0.8, 0);
    createBench(6.75, -0.1, Math.PI / 2);
  }

  // ==================== 精细通用建模工具（卷曲花瓣、多层立体万寿菊、车削陶瓶） ====================
  function createCurvedPetalGeometry(length = 0.08, width = 0.042, curl = 0.018) {
    // 自定义水滴形带卷翘弧度的真实 3D 花瓣几何体
    const geo = new THREE.PlaneGeometry(length, width, 5, 3);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); // [-length/2, length/2]
      const y = pos.getY(i); // [-width/2, width/2]
      const u = (x + length / 2) / length; // 0 (根部) -> 1 (花瓣尖端)
      // 轮廓收窄：根部细、中段饱满、尖端微圆尖
      const profile = Math.sin(Math.pow(u, 0.72) * Math.PI);
      const ny = y * (0.18 + 0.92 * profile);
      // 纵向微微上翘 + 横向轻微杯状内凹，立体感极强
      const z = Math.sin(u * Math.PI) * curl - (ny * ny) * 2.2;
      pos.setXYZ(i, x + length / 2, ny, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createDetailedMarigoldHead(scale = 1.0, colors = { outer: 0xd95816, mid: 0xf28c22, inner: 0xffc447 }) {
    const head = new THREE.Group();
    const petalGeo = createCurvedPetalGeometry(0.085 * scale, 0.04 * scale, 0.022 * scale);

    // 绿色花萼托
    const calyx = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032 * scale, 0.018 * scale, 0.035 * scale, 8),
      new THREE.MeshStandardMaterial({ color: 0x2f5e3b, roughness: 0.75 })
    );
    calyx.position.y = -0.022 * scale;
    head.add(calyx);

    // 4 层交错排布、共 34 片真实卷翘立体花瓣
    const layers = [
      { count: 11, y: 0.0, pitch: 0.18, sc: 1.05, color: colors.outer, em: 0x5c1f04 },
      { count: 10, y: 0.012 * scale, pitch: 0.45, sc: 0.88, color: colors.mid, em: 0x783206 },
      { count: 8, y: 0.024 * scale, pitch: 0.76, sc: 0.68, color: colors.inner, em: 0x8a480a },
      { count: 5, y: 0.032 * scale, pitch: 1.08, sc: 0.48, color: 0xffe07d, em: 0x996012 },
    ];
    layers.forEach((layer, lIdx) => {
      const mat = new THREE.MeshStandardMaterial({
        color: layer.color,
        emissive: layer.em,
        emissiveIntensity: 0.48,
        roughness: 0.48,
        side: THREE.DoubleSide,
      });
      for (let i = 0; i < layer.count; i++) {
        const a = (i / layer.count) * Math.PI * 2 + lIdx * 0.37;
        const p = new THREE.Mesh(petalGeo, mat);
        p.scale.setScalar(layer.sc);
        p.position.y = layer.y;
        p.rotation.order = "YXZ";
        p.rotation.y = a;
        p.rotation.z = layer.pitch;
        head.add(p);
      }
    });

    // 柔和发光花蕊点
    const center = new THREE.Mesh(
      new THREE.SphereGeometry(0.022 * scale, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff3ba })
    );
    center.position.y = 0.035 * scale;
    head.add(center);
    return head;
  }

  function createLatheVaseGeometry(scale = 1.0) {
    // 真实车削曲线陶瓷花瓶轮廓
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.065 * scale, 0.0),
      new THREE.Vector2(0.072 * scale, 0.02 * scale),
      new THREE.Vector2(0.11 * scale, 0.09 * scale),
      new THREE.Vector2(0.118 * scale, 0.16 * scale),
      new THREE.Vector2(0.085 * scale, 0.23 * scale),
      new THREE.Vector2(0.052 * scale, 0.27 * scale),
      new THREE.Vector2(0.068 * scale, 0.31 * scale),
      new THREE.Vector2(0.06 * scale, 0.315 * scale),
    ];
    return new THREE.LatheGeometry(pts, 24);
  }

  // ==================== 4. 精致地面卷曲万寿菊花瓣小径 + 沿途地面玻璃烛杯 ====================
  function buildMarigoldPath() {
    const petalGeo = createCurvedPetalGeometry(0.072, 0.036, 0.015);
    const petalMats = [0xf5b342, 0xe87b1e, 0xd65316, 0xffcd61, 0xc94218].map(
      (col) =>
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: 0x5c2205,
          emissiveIntensity: 0.28,
          roughness: 0.62,
          side: THREE.DoubleSide,
        })
    );

    const pathCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-8.0, 0, -0.1),
      new THREE.Vector3(-6.2, 0, -0.45),
      new THREE.Vector3(-4.0, 0, -0.95),
      new THREE.Vector3(-1.4, 0, -1.0),
      new THREE.Vector3(0.6, 0, -0.35),
      new THREE.Vector3(2.8, 0, 0.1),
      new THREE.Vector3(4.6, 0, 0.7),
      new THREE.Vector3(5.9, 0, 2.0),
    ]);

    // 沿曲线撒落 320 片 3D 卷曲有机花瓣（中心密、边缘疏，自然立体叠压）
    for (let i = 0; i < 320; i++) {
      const t = Math.random();
      const pt = pathCurve.getPoint(t);
      // 高斯近似分布让路径中心更密、两边自然零星散落
      const spread = ((Math.random() + Math.random() - 1) * 0.62);
      const tangent = pathCurve.getTangent(t);
      const normalX = -tangent.z;
      const normalZ = tangent.x;

      const m = new THREE.Mesh(petalGeo, petalMats[i % petalMats.length]);
      m.position.set(
        pt.x + normalX * spread,
        0.008 + Math.random() * 0.008,
        pt.z + normalZ * spread
      );
      m.rotation.set(
        -Math.PI / 2 + (Math.random() - 0.5) * 0.35,
        Math.random() * Math.PI * 2,
        (Math.random() - 0.5) * 0.3
      );
      const sc = 0.75 + Math.random() * 0.85;
      m.scale.setScalar(sc);
      scene.add(m);
    }

    // 沿花径边缘点缀 10 朵完整落下的小万寿菊花头 + 6 盏地面暖光玻璃烛杯
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffe8c2, transparent: true, opacity: 0.32, roughness: 0.15, side: THREE.DoubleSide });
    [0.08, 0.22, 0.38, 0.54, 0.72, 0.88].forEach((t, idx) => {
      const pt = pathCurve.getPoint(t);
      const tan = pathCurve.getTangent(t);
      const side = idx % 2 === 0 ? 1 : -1;
      const gx = pt.x - tan.z * side * 0.62;
      const gz = pt.z + tan.x * side * 0.62;

      // 地面玻璃小烛杯（Votive Candle）
      const cup = new THREE.Group();
      cup.position.set(gx, 0, gz);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.044, 0.11, 16, 1, true), glassMat);
      glass.position.y = 0.055;
      cup.add(glass);
      const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.04, 0.055, 12), new THREE.MeshStandardMaterial({ color: 0xf7ecd4 }));
      wax.position.y = 0.028;
      cup.add(wax);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.045, 8), new THREE.MeshBasicMaterial({ color: 0xffe488 }));
      flame.position.y = 0.078;
      cup.add(flame);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSpriteTex, color: 0xffa638, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.scale.set(0.26, 0.26, 1);
      halo.position.y = 0.085;
      cup.add(halo);
      candleFlames.push({ mesh: flame, halo, baseY: 0.078, phase: idx * 1.3 });
      scene.add(cup);

      // 烛杯旁落一朵立体小万寿菊
      const fallen = createDetailedMarigoldHead(0.68);
      fallen.position.set(gx + side * 0.11, 0.025, gz + 0.08);
      fallen.rotation.set(0.15, idx * 1.1, 0.1);
      scene.add(fallen);
    });
  }

  // ==================== 5. 美术馆立体双层画框与独立墙面展签 ====================
  function buildCuratorialExhibits() {
    const exhibits = [
      { id: "ex-borgia", cat: "第一幕 · 文化导入", title: "《博尔贾手抄本》阿兹特克生死循环观", meta: "15世纪末—16世纪初 | Wikimedia Commons Public Domain", desc: "在阿兹特克古老宇宙观中，生命、死亡与重生不断循环。死亡并非毁灭，而是灵魂踏上前往米特兰冥界（Mictlan）的旅程。", theme: "cosmos", quote: "死亡不是毁灭，而是去往另一个平行世界。", pos: [-6.1, 2.15, -4.84], rotY: 0, size: [2.25, 1.58] },
      { id: "ex-marigold", cat: "第一幕 · 文化导入", title: "墨西哥亡灵节 · 万寿菊引路花径", meta: "当代纪实摄影 | Wikimedia Commons", desc: "橙黄色的万寿菊（Cempasúchil）铺成从家门通向祭坛的“引路星光”，照亮亡灵归途。", theme: "marigold", quote: "橙黄花瓣与浓郁香气，是亡灵回家的引路星光。", pos: [1.1, 2.15, -4.84], rotY: 0, size: [2.25, 1.58] },
      { id: "ex-coco", cat: "第一幕 · 文化导入", title: "《寻梦环游记》与“终极死亡”", meta: "2017年 | 皮克斯动画工作室设定解析", desc: "“死亡不是生命的终点，遗忘才是永恒的消亡。”只要世上还有生者记得，灵魂便从未真正消散。", theme: "marigold", quote: "死亡不是生命的终点，遗忘才是永恒的消亡。", pos: [4.0, 2.15, -4.84], rotY: 0, size: [2.25, 1.58] },
      { id: "ex-shitiesheng", cat: "第二幕 · 名人文字墙", title: "史铁生《我与地坛》生死观铭文", meta: "1991年 | 《上海文学》首发", desc: "“死是一件不必急于求成的事，死是一个必然会降临的节日。”以从容豁达的中式哲思回归当下。", theme: "mountain", quote: "死是一件不必急于求成的事，\n死是一个必然会降临的节日。", pos: [6.9, 2.15, -4.84], rotY: 0, size: [2.1, 1.58] },
      { id: "ex-keats", cat: "第二幕 · 名人文字墙", title: "约翰·济慈罗马墓碑铭文", meta: "1821年 | 罗马新教公墓", desc: "英国诗人济慈临终前自拟：“此地长眠者，声名水上书”。", theme: "ink", quote: "此地长眠者，声名水上书。", pos: [8.84, 2.15, -2.5], rotY: -Math.PI / 2, size: [1.95, 1.48] },
      { id: "ex-shaw", cat: "第二幕 · 名人文字墙", title: "乔治·萧伯纳与沈从文铭文", meta: "20世纪 | 东西方豁达与赤子之心", desc: "萧伯纳：“我就知道，如果我活得够久，这种事迟早会发生。” / 沈从文：“不折不从，亦慈亦让；星斗其文，赤子其人。”", theme: "mountain", quote: "我就知道，如果我活得够久，\n这种事迟早会发生。", pos: [8.84, 2.15, -0.1], rotY: -Math.PI / 2, size: [1.95, 1.48] },
      { id: "ex-netizen", cat: "第二幕 · 当代人便签墙", title: "当代普通人活着写下的墓志铭", meta: "2020s | 线下展便签纸与社交媒体调研", desc: "“假寐，盖以诱敌。” / “我爱吃炒饭！I ♥ CF” / “这颗星球曾有一个人类，非常认真地热爱过热腾腾的红薯和傍晚六点的夕阳。”", theme: "collage", quote: "「假寐，盖以诱敌。」\n「我爱吃炒饭！I ♥ CF」", pos: [8.84, 2.15, 2.3], rotY: -Math.PI / 2, size: [1.95, 1.48] },
    ];

    const outerFrameMat = new THREE.MeshStandardMaterial({ map: createWalnutTexture(), roughness: 0.42, metalness: 0.12 });
    const innerBrassMat = new THREE.MeshStandardMaterial({ color: 0xc99a49, roughness: 0.35, metalness: 0.72 });
    const labelMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.85 });

    exhibits.forEach((ex) => {
      const [w, h] = ex.size;
      const texCanvas = createExhibitPosterCanvas(ex);
      const tex = new THREE.CanvasTexture(texCanvas);
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

      const group = new THREE.Group();
      group.position.set(...ex.pos);
      group.rotation.y = ex.rotY;

      // 立体胡桃木外框（带真实阴影）
      const outer = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.085), outerFrameMat);
      outer.castShadow = true;
      outer.receiveShadow = true;
      group.add(outer);

      // 拉丝古铜内嵌细边
      const inner = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.095), innerBrassMat);
      group.add(inner);

      // 画面本体
      const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
      art.position.z = 0.052;
      art.userData = {
        interactType: "exhibit",
        promptText: `查看展品《${ex.title}》`,
        data: { ...ex, imgUrl: texCanvas.toDataURL("image/png") },
      };
      group.add(art);

      // 美术馆右下角独立小型墙面展签牌（Wall Label）
      const wallLabel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.015), labelMat);
      wallLabel.position.set(w / 2 + 0.28, -h / 2 + 0.15, 0.01);
      group.add(wallLabel);

      interactables.push(art);
      exhibitMeshRefs.push({ mesh: art, ex });
      scene.add(group);
    });
  }

  // ==================== 6. 精致亡灵节阶梯祭坛 + 镂空剪纸彩旗 (Papel Picado) ====================
  function buildOfrendaAltarAndFlags() {
    const altar = new THREE.Group();
    altar.position.set(-2.5, 0, -4.05);

    const woodMat = new THREE.MeshStandardMaterial({ map: createWalnutTexture(), roughness: 0.58 });
    const runnerMat = new THREE.MeshStandardMaterial({ color: 0xa6341e, roughness: 0.82 });
    const goldEdgeMat = new THREE.MeshStandardMaterial({ color: 0xd99b38, metalness: 0.65, roughness: 0.35 });

    // 三级阶梯（带金色镶边与红布桌旗）
    [
      { w: 3.1, h: 0.44, d: 1.5, y: 0.22, z: 0 },
      { w: 2.35, h: 0.44, d: 1.0, y: 0.66, z: -0.24 },
      { w: 1.5, h: 0.44, d: 0.55, y: 1.1, z: -0.46 },
    ].forEach((t) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), woodMat);
      box.position.set(0, t.y, t.z);
      box.castShadow = true;
      box.receiveShadow = true;
      altar.add(box);

      const cloth = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.02, 0.03, t.d + 0.02), runnerMat);
      cloth.position.set(0, t.y + t.h / 2 + 0.01, t.z);
      altar.add(cloth);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.04, 0.025, 0.03), goldEdgeMat);
      trim.position.set(0, t.y + t.h / 2, t.z + t.d / 2 + 0.01);
      altar.add(trim);
    });

    // 顶层精雕相框
    const photoBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.05), goldEdgeMat);
    photoBack.position.set(0, 1.72, -0.46);
    photoBack.castShadow = true;
    altar.add(photoBack);
    const photoInner = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.6), new THREE.MeshStandardMaterial({ color: 0x3b332c, roughness: 0.4 }));
    photoInner.position.set(0, 1.72, -0.43);
    altar.add(photoInner);

    // 陶瓷车削花瓶 + 真实 34 瓣立体万寿菊花束
    const vaseGeo = createLatheVaseGeometry(1.0);
    const vaseMat = new THREE.MeshStandardMaterial({ color: 0x264659, roughness: 0.22, metalness: 0.18 });
    [[-1.18, 0.45, 0.44], [1.18, 0.45, 0.44], [-0.82, 0.89, 0.08], [0.82, 0.89, 0.08]].forEach(([vx, vy, vz]) => {
      const vase = new THREE.Mesh(vaseGeo, vaseMat);
      vase.position.set(vx, vy, vz);
      vase.castShadow = true;
      altar.add(vase);
      // 每个陶瓶里插 3 朵高低错落的真实多瓣立体万寿菊
      [[0, 0.34, 0, 0.92, 0, 0], [-0.07, 0.31, 0.05, 0.78, 0.25, 0.35], [0.07, 0.32, -0.04, 0.82, -0.2, -0.3]].forEach(([ox, oy, oz, sc, rx, rz]) => {
        const fl = createDetailedMarigoldHead(sc);
        fl.position.set(vx + ox, vy + oy, vz + oz);
        fl.rotation.set(rx, Math.random() * 6.28, rz);
        altar.add(fl);
      });
    });

    // 中层供盘 + 亡灵节传统面包 (Pan de Muerto) 与供果
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xd9cfc1, roughness: 0.3, metalness: 0.1 });
    const breadMat = new THREE.MeshStandardMaterial({ color: 0xc27b38, roughness: 0.85 });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.04, 20), plateMat);
    plate.position.set(0, 0.91, 0.14);
    plate.castShadow = true;
    altar.add(plate);
    const bread = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), breadMat);
    bread.scale.set(1.15, 0.62, 1.15);
    bread.position.set(0, 0.97, 0.14);
    altar.add(bread);
    const breadKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), breadMat);
    breadKnob.position.set(0, 1.05, 0.14);
    altar.add(breadKnob);

    // 高低错落的真实蜡烛 + 柔和光晕 Sprite
    const waxMat = new THREE.MeshStandardMaterial({ color: 0xf7eedc, roughness: 0.5 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffe484 });
    [[-0.55, 0.44, 0.48, 0.26], [0.55, 0.44, 0.48, 0.22], [-0.25, 0.44, 0.54, 0.18], [0.25, 0.44, 0.54, 0.28], [-0.46, 0.88, 0.12, 0.24], [0.46, 0.88, 0.12, 0.2]].forEach(([cx, cy, cz, ch]) => {
      const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, ch, 12), waxMat);
      wax.position.set(cx, cy + ch / 2, cz);
      wax.castShadow = true;
      altar.add(wax);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 8), flameMat);
      flame.position.set(cx, cy + ch + 0.045, cz);
      altar.add(flame);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowSpriteTex,
        color: 0xffa838,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      halo.scale.set(0.32, 0.32, 1);
      halo.position.set(cx, cy + ch + 0.05, cz);
      altar.add(halo);
      candleFlames.push({ mesh: flame, halo, baseY: cy + ch + 0.045, phase: Math.random() * 6.28 });
    });

    // 祭坛上方悬挂的墨西哥镂空剪纸彩旗（Papel Picado）
    const flagColors = ["#e87b24", "#d94350", "#2f8f72", "#f2b830", "#7c4aa8", "#e87b24", "#d94350"];
    const stringPts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const sx = -2.2 + t * 4.4;
      const sy = 3.15 - Math.sin(t * Math.PI) * 0.42;
      stringPts.push(new THREE.Vector3(sx, sy, 0.1));
    }
    const stringGeo = new THREE.BufferGeometry().setFromPoints(stringPts);
    altar.add(new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: 0xd9c2a0 })));

    flagColors.forEach((col, i) => {
      const t = (i + 0.8) / (flagColors.length + 0.6);
      const fx = -2.1 + t * 4.2;
      const fy = 3.12 - Math.sin(t * Math.PI) * 0.42 - 0.19;
      const flag = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.32),
        new THREE.MeshBasicMaterial({ map: createPapelPicadoTexture(col), transparent: true, side: THREE.DoubleSide })
      );
      flag.position.set(fx, fy, 0.1);
      altar.add(flag);
      papelFlags.push({ mesh: flag, phase: i * 0.9 });
    });

    // 交互热区
    const hitBox = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.0, 1.5), new THREE.MeshBasicMaterial({ visible: false }));
    hitBox.position.set(0, 1.0, 0);
    hitBox.userData = {
      interactType: "exhibit",
      promptText: "了解亡灵节家庭祭坛（Ofrenda）与剪纸彩旗装置",
      data: {
        cat: "第一幕 · 立体空间装置",
        title: "亡灵节家庭祭坛（Ofrenda）与 Papel Picado 镂空彩旗",
        meta: "墨西哥传统文化装置",
        desc: "三级阶梯象征天地与冥界的连接，镂空剪纸彩旗随风轻摆象征生命的脆弱与轻盈，万寿菊与摇曳烛火为归来的灵魂照亮归途。",
        imgUrl: createExhibitPosterCanvas({ cat: "第一幕 · 立体装置", title: "亡灵节家庭祭坛 Ofrenda", theme: "marigold", quote: "烛火、照片与万寿菊，\n是生者为逝者留下的归途。" }).toDataURL("image/png"),
      },
    };
    altar.add(hitBox);
    interactables.push(hitBox);
    scene.add(altar);
  }

  // ==================== 7. 精致 900 个月生命刻度玻璃沙漏柱 ====================
  function buildLifeHourglassPillar() {
    const pillar = new THREE.Group();
    pillar.position.set(-4.2, 0, 1.6);

    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e1a16, roughness: 0.38, metalness: 0.65 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a043, roughness: 0.28, metalness: 0.8 });

    // 分层阶梯金属底座
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.16, 32), darkMat);
    b1.position.y = 0.08;
    b1.castShadow = true; b1.receiveShadow = true;
    pillar.add(b1);
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.24, 32), brassMat);
    b2.position.y = 0.28;
    b2.castShadow = true;
    pillar.add(b2);

    // 顶部金属冠盖 + 四根细铜立柱
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.54, 0.14, 32), darkMat);
    topCap.position.y = 2.52;
    topCap.castShadow = true;
    pillar.add(topCap);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.1, 8), brassMat);
      rod.position.set(Math.cos(a) * 0.52, 1.44, Math.sin(a) * 0.52);
      pillar.add(rod);
    }

    // 真实高光玻璃罩
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 2.04, 32, 1, true),
      new THREE.MeshPhysicalMaterial({ color: 0xfff0d6, transparent: true, opacity: 0.16, roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide })
    );
    glass.position.y = 1.44;
    pillar.add(glass);

    // 内部真实双曲线透明玻璃沙漏本体 + 300 颗发光流沙粒子 + 细细下落的金沙线
    hourglassGroup = new THREE.Group();
    hourglassGroup.position.y = 1.44;
    const bulbPts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const y = (t - 0.5) * 1.68;
      const r = 0.032 + Math.pow(Math.abs(y) / 0.84, 1.35) * 0.31;
      bulbPts.push(new THREE.Vector2(r, y));
    }
    const hourglassBulb = new THREE.Mesh(
      new THREE.LatheGeometry(bulbPts, 28),
      new THREE.MeshPhysicalMaterial({ color: 0xffeed0, transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0.15, side: THREE.DoubleSide })
    );
    hourglassGroup.add(hourglassBulb);

    // 上下细沙堆 + 中央落沙光柱
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xf4b247, emissive: 0xa8580e, emissiveIntensity: 0.55, roughness: 0.6 });
    const botSand = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.36, 20), sandMat);
    botSand.position.y = -0.66;
    hourglassGroup.add(botSand);
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.82, 8), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    stream.position.y = -0.22;
    hourglassGroup.add(stream);

    const pCount = 300;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const t = i / pCount;
      const y = (t - 0.5) * 1.6;
      const r = 0.04 + Math.abs(y) * 0.3;
      const ang = t * Math.PI * 22;
      pPos[i * 3] = Math.cos(ang) * r;
      pPos[i * 3 + 1] = y;
      pPos[i * 3 + 2] = Math.sin(ang) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    hourglassGroup.add(new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xffd578, size: 0.042, transparent: true, opacity: 0.92 })));

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.012, 10, 40), brassMat);
    ring.rotation.x = Math.PI / 2.6;
    hourglassGroup.add(ring);
    pillar.add(hourglassGroup);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 0.36),
      new THREE.MeshBasicMaterial({ map: createSimpleSignTexture("900个月生命刻度", "按 [E] 展开你的有限时光", "#f0a843", 1.45, 0.36), side: THREE.DoubleSide })
    );
    sign.position.set(0, 2.86, 0);
    sign.rotation.y = Math.PI / 4;
    pillar.add(sign);

    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 2.6, 12), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 1.3;
    hit.userData = { interactType: "hourglass", promptText: "体验「900 个月的生命刻度」时间装置" };
    pillar.add(hit);
    interactables.push(hit);
    scene.add(pillar);
  }

  // ==================== 8. 枯山水石材花坛 + 3D 发光芳草花海 ====================
  function buildGlowingGarden() {
    const gardenX = 1.8, gardenZ = -1.1;

    // 低矮深灰花岗岩石材围边（环形立体石阶）
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x383430, roughness: 0.78, metalness: 0.1 });
    const curb = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.09, 12, 48), stoneMat);
    curb.rotation.x = Math.PI / 2;
    curb.position.set(gardenX, 0.06, gardenZ);
    curb.castShadow = true;
    curb.receiveShadow = true;
    scene.add(curb);

    // 苔藓与细砾石微光花床
    const mossBed = new THREE.Mesh(
      new THREE.CircleGeometry(1.94, 48),
      new THREE.MeshStandardMaterial({ color: 0x223326, emissive: 0x102114, emissiveIntensity: 0.45, roughness: 0.95 })
    );
    mossBed.rotation.x = -Math.PI / 2;
    mossBed.position.set(gardenX, 0.03, gardenZ);
    mossBed.receiveShadow = true;
    scene.add(mossBed);

    // 预置 8 株精致发光花
    wallCards.slice(0, 8).forEach((card, i) => {
      const ang = (i / 8) * Math.PI * 2 + 0.35;
      const rad = 0.7 + (i % 2) * 0.68;
      spawnGardenFlower(card, gardenX + Math.cos(ang) * rad, gardenZ + Math.sin(ang) * rad, false);
    });
  }

  function spawnGardenFlower(card, x, z, animateGrow = true) {
    const group = new THREE.Group();
    group.position.set(x, 0.03, z);

    const colorMap = {
      marigold: { petal: 0xf7a22e, glow: 0xd96614 },
      ink: { petal: 0xaad4de, glow: 0x3b7687 },
      cosmos: { petal: 0x9ab0f8, glow: 0x3b58c2 },
      mountain: { petal: 0x7fd49c, glow: 0x267546 },
      collage: { petal: 0xf4745c, glow: 0xb83522 },
      winter: { petal: 0xf5c86b, glow: 0xba751e },
    };
    const pal = colorMap[card.theme] || colorMap.marigold;

    // 优雅弯曲的花茎（CatmullRomCurve3 + TubeGeometry）
    const h = 0.8 + Math.random() * 0.52;
    const bendX = (Math.random() - 0.5) * 0.16;
    const bendZ = (Math.random() - 0.5) * 0.16;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(bendX * 0.6, h * 0.5, bendZ * 0.6),
      new THREE.Vector3(bendX, h, bendZ),
    ]);
    const stem = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 10, 0.015, 7, false),
      new THREE.MeshStandardMaterial({ color: 0x3e7d54, emissive: 0x13301c, emissiveIntensity: 0.4 })
    );
    stem.castShadow = true;
    group.add(stem);

    // 舒展的双层叶片
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4f9968, emissive: 0x194228, emissiveIntensity: 0.35, side: THREE.DoubleSide });
    [-1, 1].forEach((dir) => {
      const lf = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 5), leafMat);
      lf.scale.set(1, 1, 0.28);
      lf.position.set(bendX * 0.4 + dir * 0.08, h * 0.42, bendZ * 0.4);
      lf.rotation.z = dir * -0.95;
      group.add(lf);
    });

    // 真实 34 瓣卷翘立体花冠（按意象主题自动配色）+ 柔光辉光
    const paletteMap = {
      marigold: { outer: 0xd95816, mid: 0xf28c22, inner: 0xffc447 },
      ink: { outer: 0x4c7c8a, mid: 0x84b8c7, inner: 0xd6eef5 },
      cosmos: { outer: 0x3f58b5, mid: 0x7b96f0, inner: 0xd6e0ff },
      mountain: { outer: 0x2d7d4d, mid: 0x62b882, inner: 0xc2f0d2 },
      collage: { outer: 0xc43c2b, mid: 0xf06e54, inner: 0xffbe8f },
      winter: { outer: 0xc47b1e, mid: 0xf0ae43, inner: 0xffe6a3 },
    };
    const head = createDetailedMarigoldHead(1.45, paletteMap[card.theme] || paletteMap.marigold);
    head.position.set(bendX, h, bendZ);

    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowSpriteTex,
      color: pal.petal,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    glow.scale.set(0.62, 0.62, 1);
    glow.position.y = 0.04;
    head.add(glow);
    group.add(head);

    // 悬浮诗行微光标牌
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: createFlowerLabelTexture(card.text), transparent: true, opacity: 0.92 }));
    sprite.scale.set(0.95, 0.27, 1);
    sprite.position.set(bendX, h + 0.3, bendZ);
    group.add(sprite);

    const startScale = animateGrow ? 0.05 : 1.0;
    group.scale.setScalar(startScale);
    scene.add(group);

    gardenFlowers.push({ group, head, x, z, baseScale: 1.0, currentScale: startScale, phase: Math.random() * 6.28, swayX: 0, swayZ: 0, lastChime: 0 });
  }

  // ==================== 9. 博物馆定制级斜切拉丝金属+胡桃木交互触摸台 ====================
  function buildInteractiveKiosk() {
    const kiosk = new THREE.Group();
    kiosk.position.set(4.65, 0, -0.25);
    kiosk.rotation.y = -Math.PI / 5;

    const woodMat = new THREE.MeshStandardMaterial({ map: createWalnutTexture(), roughness: 0.42 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1a1816, roughness: 0.3, metalness: 0.82 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xdca144, roughness: 0.25, metalness: 0.86 });

    // 圆角阶梯式金属底座 + 暖金悬浮灯带
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.7, 0.08, 36), darkMetal);
    base1.scale.set(1.05, 1, 0.75);
    base1.position.y = 0.04;
    base1.castShadow = true; base1.receiveShadow = true;
    kiosk.add(base1);

    const underRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.014, 8, 36), new THREE.MeshBasicMaterial({ color: 0xf4b247 }));
    underRing.rotation.x = Math.PI / 2;
    underRing.scale.set(1.05, 0.75, 1);
    underRing.position.y = 0.085;
    kiosk.add(underRing);

    // 双拉丝金属承重立柱 + 中央胡桃木弧面核心柱
    const corePillar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.92, 24), woodMat);
    corePillar.scale.set(1.4, 1, 0.85);
    corePillar.position.y = 0.54;
    corePillar.castShadow = true;
    kiosk.add(corePillar);

    [-0.36, 0.36].forEach((rx) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.98, 12), brassMat);
      strut.position.set(rx, 0.56, 0.02);
      strut.castShadow = true;
      kiosk.add(strut);
    });

    // 倾斜一体式金属机身 + 玻璃防眩光边框 + 侧边磁吸手写笔
    const consoleGroup = new THREE.Group();
    consoleGroup.position.set(0, 1.16, 0.06);
    consoleGroup.rotation.x = -0.52;

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.8, 0.065), darkMetal);
    chassis.castShadow = true;
    consoleGroup.add(chassis);

    const brassTrim = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.82, 0.04), brassMat);
    brassTrim.position.z = -0.015;
    consoleGroup.add(brassTrim);

    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.68), new THREE.MeshBasicMaterial({ map: createKioskScreenTexture() }));
    screenMesh.position.z = 0.036;
    screenMesh.userData = { interactType: "kiosk", promptText: "打开互动创作台 · 声波化花 & 写下墓志铭" };
    consoleGroup.add(screenMesh);
    interactables.push(screenMesh);

    // 右侧磁吸手写笔细节
    const stylus = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.007, 0.22, 10), brassMat);
    stylus.position.set(0.62, 0, 0.01);
    consoleGroup.add(stylus);

    kiosk.add(consoleGroup);

    // 底座正面实体黄铜铭牌
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.02), brassMat);
    plaque.position.set(0, 0.52, 0.22);
    kiosk.add(plaque);

    scene.add(kiosk);
  }

  // ==================== 10. 巨幅凝视唤醒记忆投影墙 ====================
  function buildMemoryProjectionWall() {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1a1613, roughness: 0.5, metalness: 0.4 });
    const wallBox = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.85, 0.12), frameMat);
    wallBox.position.set(6.05, 2.15, 4.84);
    wallBox.receiveShadow = true;
    scene.add(wallBox);

    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 0.56),
      new THREE.MeshBasicMaterial({ map: createSimpleSignTexture("芳草年年 · 凝视即留存记忆墙", "无人注视的记忆会缓缓褪色 · 凝视卡片或献花可重新唤醒", "#e07b22", 4.8, 0.56) })
    );
    banner.position.set(6.05, 3.68, 4.76);
    banner.rotation.y = Math.PI;
    scene.add(banner);

    const cols = 4, rows = 2, cardW = 1.04, cardH = 1.38, gapX = 0.24, gapY = 0.22;
    const startX = 6.05 + ((cols - 1) * (cardW + gapX)) / 2;
    const startY = 2.64;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const x = startX - c * (cardW + gapX);
        const y = startY - r * (cardH + gapY);

        const glowMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(cardW + 0.08, cardH + 0.08),
          new THREE.MeshBasicMaterial({ color: 0xf4a83b, transparent: true, opacity: 0.5 })
        );
        glowMesh.position.set(x, y, 4.77);
        glowMesh.rotation.y = Math.PI;
        scene.add(glowMesh);

        const mesh = new THREE.Mesh(
          new THREE.PlaneGeometry(cardW, cardH),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 })
        );
        mesh.position.set(x, y, 4.75);
        mesh.rotation.y = Math.PI;
        const initVitality = idx === 0 ? 1.0 : 0.36 + (idx % 3) * 0.22;
        const slot = { mesh, glowMesh, vitality: initVitality, cardId: null, awakenedNotified: initVitality > 0.95 };
        mesh.userData = { interactType: "wallCard", slotIndex: idx, slotRef: slot, promptText: "查看记忆墙卡片" };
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
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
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

  // ==================== 空中柔光微尘与花瓣粒子 ====================
  function buildFloatingPetals() {
    const count = 180;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 17;
      positions[i * 3 + 1] = Math.random() * 4.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 9.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    petalParticles = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        map: glowSpriteTex,
        color: 0xffc866,
        size: 0.14,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    scene.add(petalParticles);
  }

  // ==================== 控制、脚步呼吸感、凝视唤醒与花海互动 ====================
  function bindControls() {
    const dom = renderer.domElement;
    document.addEventListener("keydown", (e) => {
      player.keys[e.code] = true;
      if (e.code === "KeyE" && !player.modalOpen && player.hoveredObj) triggerInteract(player.hoveredObj);
      if (e.code === "Escape") closeAllModals();
    });
    document.addEventListener("keyup", (e) => { player.keys[e.code] = false; });

    dom.addEventListener("click", () => {
      if (player.modalOpen) return;
      if (player.pointerLocked && player.hoveredObj) triggerInteract(player.hoveredObj);
      else if (!player.pointerLocked && dom.requestPointerLock) dom.requestPointerLock();
    });
    document.addEventListener("pointerlockchange", () => { player.pointerLocked = document.pointerLockElement === dom; });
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
        const isFast = player.keys["ShiftLeft"] || player.keys["ShiftRight"];
        const spd = isFast ? player.speed * 1.65 : player.speed;
        const nx = player.pos.x + move.x * spd * dt;
        const nz = player.pos.z + move.z * spd * dt;
        if (!isBlocked(nx, player.pos.z)) player.pos.x = nx;
        if (!isBlocked(player.pos.x, nz)) player.pos.z = nz;
        player.walkTime += dt * (isFast ? 11 : 7.5);
      }

      // 极轻柔的真实行走脚步呼吸起伏
      const bobY = move.lengthSq() > 0 ? Math.sin(player.walkTime) * 0.026 : 0;
      camera.position.set(player.pos.x, player.pos.y + bobY, player.pos.z);
      camera.rotation.y = player.yaw;
      camera.rotation.x = player.pitch;
      updateZoneIndicator();
    }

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
        promptLabel.textContent = `${hit.object.userData.author || "记忆卡片"}（${pct < 96 ? `记忆留存 ${pct}% · 凝视唤醒中…` : "记忆已点亮 100%"}）· 按 [E] 阅读献花`;
      } else {
        promptLabel.textContent = hit.object.userData.promptText || "交互查看";
      }
    } else {
      player.hoveredObj = null;
      crosshairEl.classList.remove("active");
      promptEl.classList.add("hidden");
    }

    memoryWallSlots.forEach((slot) => {
      if (slot === gazedSlot) {
        slot.vitality = Math.min(1.0, slot.vitality + dt * 0.48);
        if (slot.vitality >= 0.99 && !slot.awakenedNotified) {
          slot.awakenedNotified = true;
          SoundFX.playChime(-1, 0.08, 1.4);
          showToast("✦ 你的凝视重新点亮了一段即将褪色的记忆");
        }
      } else {
        slot.vitality = Math.max(0.22, slot.vitality - dt * 0.014);
        if (slot.vitality < 0.72) slot.awakenedNotified = false;
      }
      const v = slot.vitality;
      slot.mesh.material.opacity = 0.25 + v * 0.75;
      slot.mesh.material.color.setRGB(0.45 + v * 0.55, 0.42 + v * 0.58, 0.38 + v * 0.62);
      slot.glowMesh.material.opacity = Math.max(0.03, (v - 0.25) * 0.78);
    });

    gazeCircle.style.strokeDashoffset = gazedSlot ? String(113.1 * (1 - gazedSlot.vitality)) : "113.1";

    gardenFlowers.forEach((fl) => {
      if (fl.currentScale < fl.baseScale) {
        fl.currentScale = Math.min(fl.baseScale, fl.currentScale + dt * 0.85);
        fl.group.scale.setScalar(fl.currentScale);
      }
      const dx = fl.x - player.pos.x, dz = fl.z - player.pos.z;
      const dist = Math.hypot(dx, dz);
      let sx = Math.sin(elapsed * 1.4 + fl.phase) * 0.05;
      let sz = Math.cos(elapsed * 1.2 + fl.phase) * 0.05;
      if (dist < 1.35 && dist > 0.01) {
        const push = (1.35 - dist) * 0.36;
        sz += (dx / dist) * push;
        sx -= (dz / dist) * push;
        if (elapsed - fl.lastChime > 2.2) {
          fl.lastChime = elapsed;
          SoundFX.playChime(-1, 0.045, 0.9);
        }
      }
      fl.swayX += (sx - fl.swayX) * Math.min(1, dt * 6);
      fl.swayZ += (sz - fl.swayZ) * Math.min(1, dt * 6);
      fl.group.rotation.x = fl.swayX;
      fl.group.rotation.z = fl.swayZ;
      fl.head.rotation.y = elapsed * 0.35 + fl.phase;
    });
  }

  function triggerInteract(obj) {
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
    const { interactType, data, cardId, slotRef } = obj.userData;
    if (interactType === "kiosk") openKioskModal();
    else if (interactType === "hourglass") openHourglassModal();
    else if (interactType === "exhibit") openExhibitModal(data, false);
    else if (interactType === "wallCard") {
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

  // ==================== UI、生命刻度、声波化花与米特兰回信 ====================
  function bindUI() {
    document.getElementById("btn-enter-gallery").addEventListener("click", () => {
      document.getElementById("welcome-overlay").classList.add("hidden");
      player.modalOpen = false;
      SoundFX.playChord();
      if (renderer.domElement.requestPointerLock) renderer.domElement.requestPointerLock();
    });

    const soundBtn = document.getElementById("btn-toggle-sound");
    soundBtn.addEventListener("click", () => {
      SoundFX.enabled = !SoundFX.enabled;
      soundBtn.textContent = SoundFX.enabled ? "🔔 音效：开" : "🔕 音效：关";
      if (SoundFX.enabled) SoundFX.playChime(2, 0.06, 0.8);
    });

    const teleport = (x, z, yaw, label) => {
      player.pos.set(x, 1.66, z);
      player.yaw = yaw;
      player.pitch = 0;
      showToast(`已前往：${label}`);
    };
    document.getElementById("btn-tp-intro").addEventListener("click", () => teleport(-2.5, -0.8, 0, "亡灵节祭坛与剪纸彩旗"));
    document.getElementById("btn-tp-hourglass").addEventListener("click", () => teleport(-6.0, 1.6, -Math.PI / 2, "900个月生命刻度柱"));
    document.getElementById("btn-tp-refs").addEventListener("click", () => teleport(5.4, -0.5, -Math.PI / 2, "名人与当代墓志铭展墙"));
    document.getElementById("btn-tp-garden").addEventListener("click", () => teleport(-0.3, -1.1, -Math.PI / 2, "3D 发光芳草花海"));
    document.getElementById("btn-tp-kiosk").addEventListener("click", () => teleport(2.9, -1.3, -Math.PI * 0.72, "中央互动创作台"));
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
      c.addEventListener("click", () => { kText.value = c.dataset.t; kText.dispatchEvent(new Event("input")); });
    });
    document.querySelectorAll(".k-st-btn[data-st]").forEach((btn) => {
      btn.addEventListener("click", () => {
        kioskState.stickers.push({ id: `ks-${Date.now()}-${Math.random()}`, type: btn.dataset.st, x: 160 + Math.random() * 580, y: 160 + Math.random() * 760, scale: 0.95, rotation: (Math.random() - 0.5) * 0.4 });
        renderKioskPreview();
      });
    });
    document.getElementById("k-st-clear").addEventListener("click", () => { kioskState.stickers = []; renderKioskPreview(); });
    document.getElementById("btn-k-download").addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = document.getElementById("kiosk-canvas").toDataURL("image/png");
      a.download = `芳草年年_3D展厅纪念卡_${Date.now()}.png`;
      a.click();
    });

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
        note: pickedMonthInfo ? `带着对生命第 ${pickedMonthInfo.month} 个月的期许写下，并化作庭院中的一株发光花。` : "在 3D 虚拟展厅亲手创作，并化作庭院中的一株发光花。",
        imageData,
      };
      wallCards.unshift(newCard);
      saveWallCards();
      refreshMemoryWallTextures();
      if (memoryWallSlots[0]) memoryWallSlots[0].vitality = 1.0;

      const ang = Math.random() * Math.PI * 2;
      const rad = 0.35 + Math.random() * 1.2;
      spawnGardenFlower(newCard, 1.8 + Math.cos(ang) * rad, -1.1 + Math.sin(ang) * rad, true);

      document.getElementById("kiosk-modal").classList.add("hidden");
      SoundFX.playChord();
      openMictlanLetterModal(newCard);
    });

    document.getElementById("btn-open-letter").addEventListener("click", () => {
      document.getElementById("envelope-closed").classList.add("hidden");
      document.getElementById("envelope-opened").classList.remove("hidden");
      SoundFX.playChord();
    });
    document.getElementById("btn-letter-done").addEventListener("click", () => {
      closeAllModals();
      player.pos.set(4.5, 1.66, 1.3);
      player.yaw = Math.PI * 0.85;
      player.pitch = 0;
      showToast("🌼 你的墓志铭已长成发光花，并点亮在 3D 记忆墙上！");
    });
  }

  function initHourglassUI() {
    const ageInput = document.getElementById("hg-age-input");
    const grid = document.getElementById("hg-grid");
    const stats = document.getElementById("hg-stats");
    const selectedInfo = document.getElementById("hg-selected-info");
    const buildGrid = () => {
      const age = Math.max(1, Math.min(74, parseInt(ageInput.value, 10) || 21));
      const lived = age * 12;
      stats.innerHTML = `你已经走过 <strong>${lived}</strong> 个月，余下约 <strong>${900 - lived}</strong> 个月。点击任意一颗未来的星格，带它去写下你的墓志铭。`;
      grid.innerHTML = "";
      for (let i = 0; i < 900; i++) {
        const cell = document.createElement("div");
        cell.className = "hg-cell " + (i < lived ? "past" : i === lived ? "now" : "future");
        if (i > lived) {
          cell.addEventListener("click", () => {
            grid.querySelectorAll(".picked").forEach((el) => el.classList.remove("picked"));
            cell.classList.add("picked");
            const y = Math.floor(i / 12), m = (i % 12) + 1;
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
    btnClear.addEventListener("click", () => { kioskState.voiceDNA = null; drawWave(null); statusEl.textContent = "未采集"; renderKioskPreview(); });
    btnRec.addEventListener("click", async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { statusEl.textContent = "已切换模拟声纹"; btnMock.click(); return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const AC = window.AudioContext || window.webkitAudioContext;
        const aCtx = new AC();
        const analyser = aCtx.createAnalyser();
        analyser.fftSize = 64;
        aCtx.createMediaStreamSource(stream).connect(analyser);
        const dataArr = new Uint8Array(analyser.frequencyBinCount);
        const accum = new Float32Array(24);
        let frames = 0;
        btnRec.classList.add("recording");
        btnRec.textContent = "● 正在聆听 (3s)…";
        const startT = performance.now();
        const tick = () => {
          analyser.getByteFrequencyData(dataArr);
          const curBins = [];
          for (let i = 0; i < 24; i++) { const v = (dataArr[i] || 0) / 255; accum[i] += v; curBins.push(v); }
          frames++; drawWave(curBins);
          if (performance.now() - startT < 3000) requestAnimationFrame(tick);
          else {
            stream.getTracks().forEach((tr) => tr.stop()); aCtx.close().catch(() => {});
            btnRec.classList.remove("recording"); btnRec.textContent = "● 录制 3 秒声音化花";
            const avgBins = Array.from(accum, (s) => Math.max(0.18, Math.min(1, (s / Math.max(1, frames)) * 1.45)));
            const energy = avgBins.reduce((a, b) => a + b, 0) / avgBins.length;
            const pitch = Math.min(1, (avgBins.slice(12).reduce((a, b) => a + b, 0) / (avgBins.reduce((a, b) => a + b, 0) + 0.01)) * 1.6);
            kioskState.voiceDNA = { bins: avgBins, energy: Math.max(0.55, energy), pitch };
            drawWave(avgBins); statusEl.textContent = "真实声波已化作年轮花 ✦"; SoundFX.playChord(); renderKioskPreview();
          }
        };
        tick();
      } catch { statusEl.textContent = "未获权限，已用模拟声纹替代"; btnMock.click(); }
    });
  }

  function openMictlanLetterModal(userCard) {
    player.modalOpen = true;
    const pool = wallCards.filter((c) => c.id !== userCard.id);
    const matched = pool.find((c) => c.theme === userCard.theme) || pool[Math.floor(Math.random() * pool.length)];
    document.getElementById("envelope-closed").classList.remove("hidden");
    document.getElementById("envelope-opened").classList.add("hidden");
    document.getElementById("letter-quote").textContent = `“${matched.text}”`;
    document.getElementById("letter-from").textContent = `—— ${matched.author}`;
    document.getElementById("letter-blessing").textContent = "在生命有限的地方，我们用记忆对抗遗忘。愿这句跨越时空的回响，伴随你认真度过接下来的每一个平凡日子。";
    document.getElementById("letter-modal").classList.remove("hidden");
  }

  function renderKioskPreview() { ArtEngine.renderCard(document.getElementById("kiosk-canvas"), kioskState, { showSelection: false }); }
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
  function openKioskModal() { player.modalOpen = true; renderKioskPreview(); document.getElementById("kiosk-modal").classList.remove("hidden"); }
  function openHourglassModal() { player.modalOpen = true; document.getElementById("hourglass-modal").classList.remove("hidden"); }
  function closeAllModals() {
    ["exhibit-modal", "kiosk-modal", "hourglass-modal", "letter-modal"].forEach((id) => document.getElementById(id).classList.add("hidden"));
    if (document.getElementById("welcome-overlay").classList.contains("hidden")) player.modalOpen = false;
  }

  // ==================== 区域指示器 & 迷你雷达 ====================
  const zoneEl = document.getElementById("zone-indicator");
  function updateZoneIndicator() {
    const { x, z } = player.pos;
    if (x < -5.2) zoneEl.textContent = "当前区域：单元四入口 · 万寿菊引路花径";
    else if (x < -2.6 && z > 0.3) zoneEl.textContent = "当前区域：900 个月的生命刻度柱";
    else if (x < 0.2 && z < 0.5) zoneEl.textContent = "当前区域：第一幕 · 亡灵节祭坛与剪纸彩旗";
    else if (x >= 0.2 && x < 3.6 && z < 1.2) zoneEl.textContent = "当前区域：芳草年年 · 3D 发光花海庭院";
    else if (x > 6.0 && z < 2.0) zoneEl.textContent = "当前区域：第二幕 · 名人与当代墓志铭展墙";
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

    miniCtx.strokeStyle = "rgba(240, 168, 67, 0.5)"; miniCtx.lineWidth = 1.5;
    miniCtx.strokeRect(10, 10, W - 20, H - 20);
    miniCtx.fillStyle = "rgba(180, 140, 100, 0.25)";
    miniCtx.fillRect(mapX(-3.2), mapZ(2.4), mapX(2.8) - mapX(-3.2), mapZ(5) - mapZ(2.4));
    miniCtx.fillStyle = "#ffe08a"; miniCtx.beginPath(); miniCtx.arc(mapX(-4.2), mapZ(1.6), 4.5, 0, Math.PI * 2); miniCtx.fill();
    miniCtx.fillStyle = "rgba(107, 168, 124, 0.35)"; miniCtx.beginPath(); miniCtx.arc(mapX(1.8), mapZ(-1.1), 16, 0, Math.PI * 2); miniCtx.fill();
    miniCtx.fillStyle = "#e07b22"; miniCtx.fillRect(mapX(-3.9), mapZ(-4.8), 26, 9);
    miniCtx.fillStyle = "#f4b247"; miniCtx.beginPath(); miniCtx.arc(mapX(4.65), mapZ(-0.25), 5, 0, Math.PI * 2); miniCtx.fill();
    miniCtx.fillStyle = "#ffbe55"; miniCtx.fillRect(mapX(3.4), mapZ(4.6), mapX(8.6) - mapX(3.4), 4);

    const px = mapX(player.pos.x), pz = mapZ(player.pos.z);
    const ang = Math.atan2(-Math.cos(player.yaw), -Math.sin(player.yaw));
    miniCtx.fillStyle = "rgba(244, 178, 71, 0.28)";
    miniCtx.beginPath(); miniCtx.moveTo(px, pz); miniCtx.arc(px, pz, 18, ang - 0.5, ang + 0.5); miniCtx.closePath(); miniCtx.fill();
    miniCtx.fillStyle = "#ff5c47"; miniCtx.beginPath(); miniCtx.arc(px, pz, 3.8, 0, Math.PI * 2); miniCtx.fill();
  }

  // ==================== 渲染主循环 ====================
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    updateMovementAndGaze(dt, elapsed);
    drawMinimap();

    if (hourglassGroup) {
      hourglassGroup.rotation.y = elapsed * 0.45;
    }

    papelFlags.forEach((f) => {
      f.mesh.rotation.x = Math.sin(elapsed * 2.1 + f.phase) * 0.12;
    });

    candleFlames.forEach((f) => {
      f.mesh.position.y = f.baseY + Math.sin(elapsed * 7.5 + f.phase) * 0.006;
      const s = 0.88 + Math.sin(elapsed * 12 + f.phase) * 0.14;
      f.mesh.scale.set(s, s, s);
      if (f.halo) f.halo.material.opacity = 0.52 + Math.sin(elapsed * 10 + f.phase) * 0.15;
    });

    if (petalParticles) {
      const pos = petalParticles.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - dt * 0.18;
        let x = pos.getX(i) + Math.sin(elapsed * 0.7 + i) * dt * 0.07;
        if (y < 0.05) y = 4.45;
        pos.setXY(i, x, y);
      }
      pos.needsUpdate = true;
    }

    renderer.render(scene, camera);
  }

  // ==================== 数据初始化 ====================
  function loadWallCards() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) { wallCards = parsed; return; }
      }
    } catch (_) {}

    const defaults = [
      { id: "s1", text: "死是一件不必急于求成的事，死是一个必然会降临的节日。", author: "史铁生《我与地坛》", tag: "诗意哲思", theme: "mountain", font: "serif", paper: "rice", layout: "monument", seed: 199101, date: "1991 · 名人文字墙", flowers: 28, note: "以豁达平静的中式哲思回归当下。", stickers: [{ id: "a", type: "sprout", x: 760, y: 1030, scale: 1.0, rotation: 0 }] },
      { id: "s2", text: "假寐，盖以诱敌。", author: "展厅匿名观众", tag: "幽默烟火", theme: "marigold", font: "mashan", paper: "kraft", layout: "monument", seed: 202602, date: "当代便签墙 · 网友手迹", flowers: 41, note: "以经典幽默消解死亡的沉重。", stickers: [{ id: "b", type: "seal", x: 750, y: 1050, scale: 0.9, rotation: 0 }] },
      { id: "s3", text: "我爱吃炒饭！I ♥ CF", author: "爱吃炒饭的理想主义者", tag: "幽默烟火", theme: "collage", font: "kuaile", paper: "rice", layout: "postcard", seed: 202603, date: "当代便签墙 · 网友手迹", flowers: 53, note: "藏在日常烟火气里的真挚热爱。", stickers: [{ id: "c", type: "marigold", x: 760, y: 650, scale: 1.0, rotation: 0.2 }] },
      { id: "s4", text: "此地长眠者，声名水上书。", author: "约翰·济慈", tag: "诗意哲思", theme: "ink", font: "mashan", paper: "moss", layout: "vertical", seed: 182102, date: "1821 · 罗马新教公墓", flowers: 34, note: "浪漫主义诗人的诗意凝视。", stickers: [] },
      { id: "s5", text: "死亡从不是终点，同样也蕴含着新生的希望。", author: "展厅匿名观众", tag: "温柔告别", theme: "marigold", font: "xiaowei", paper: "rice", layout: "postcard", seed: 202605, date: "当代便签墙 · 网友手迹", flowers: 24, note: "在终结处看见新生。", stickers: [{ id: "d", type: "marigold", x: 760, y: 120, scale: 0.9, rotation: 0 }] },
      { id: "s6", text: "我就知道，如果我活得够久，这种事迟早会发生。", author: "乔治·萧伯纳", tag: "幽默烟火", theme: "collage", font: "longcang", paper: "kraft", layout: "postcard", seed: 195011, date: "1950 · 名人文字墙", flowers: 37, note: "坦然洒脱的英式幽默。", stickers: [{ id: "e", type: "stamp", x: 760, y: 140, scale: 0.9, rotation: 0.1 }] },
      { id: "s7", text: "在隆冬，我终于知道，我身上有一个不可战胜的夏天。", author: "阿尔贝·加缪", tag: "热烈当下", theme: "winter", font: "xiaowei", paper: "night", layout: "monument", seed: 195407, date: "1954 ·《重返蒂帕萨》", flowers: 46, note: "确认内心不可磨灭的生命热忱。", stickers: [{ id: "f", type: "candle", x: 140, y: 1030, scale: 1.0, rotation: 0 }] },
      { id: "s8", text: "这颗星球曾有一个人类，非常认真地热爱过热腾腾的红薯和傍晚六点的夕阳。", author: "豆瓣匿名网友", tag: "温柔告别", theme: "marigold", font: "xiaowei", paper: "rice", layout: "postcard", seed: 202608, date: "当代便签墙 · 活着写墓志铭", flowers: 49, note: "留住具体而微小的生活细节。", stickers: [{ id: "g", type: "star", x: 760, y: 130, scale: 1.0, rotation: 0 }] },
    ];
    wallCards = defaults.map((d) => ({ ...d, imageData: ArtEngine.renderToDataURL(d) }));
    saveWallCards();
  }

  function saveWallCards() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(wallCards)); } catch (_) {} }

  // ==================== 高精度 PBR 程序化纹理库 ====================
  function createTerrazzoTexture(isBump) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = isBump ? "#808080" : "#5e5851";
    ctx.fillRect(0, 0, 512, 512);
    // 细微接缝
    ctx.strokeStyle = isBump ? "#505050" : "rgba(30,26,22,0.22)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 254, 254);
    ctx.strokeRect(257, 257, 254, 254);
    // 水磨石骨料斑点
    const colors = ["#787066", "#4b453e", "#8f8578", "#a89882", "#3d3832"];
    for (let i = 0; i < 1800; i++) {
      const x = Math.random() * 512, y = Math.random() * 512;
      const r = 0.8 + Math.random() * 2.8;
      ctx.fillStyle = isBump ? (Math.random() > 0.5 ? "#969696" : "#6c6c6c") : colors[Math.floor(Math.random() * colors.length)];
      ctx.globalAlpha = isBump ? 0.45 : 0.48;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    if (!isBump) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createPlasterTexture(isBump) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = isBump ? "#808080" : "#cfc7ba";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * 512, y = Math.random() * 512;
      ctx.fillStyle = isBump ? (Math.random() > 0.5 ? "#8f8f8f" : "#707070") : (Math.random() > 0.5 ? "rgba(255,250,242,0.16)" : "rgba(110,98,84,0.12)");
      ctx.fillRect(x, y, 2 + Math.random() * 4, 2 + Math.random() * 4);
    }
    const tex = new THREE.CanvasTexture(c);
    if (!isBump) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createWalnutTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#4a3322";
    ctx.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 256; y += 2) {
      ctx.strokeStyle = y % 6 === 0 ? "rgba(30,18,10,0.28)" : "rgba(110,78,52,0.18)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.02 + y * 0.05) * 3);
      }
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createSoftGlowTexture() {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, "rgba(255, 248, 220, 1)");
    g.addColorStop(0.3, "rgba(255, 200, 110, 0.55)");
    g.addColorStop(1, "rgba(255, 160, 40, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function createPapelPicadoTexture(bgColor) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 192;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bgColor;
    ctx.fillRect(6, 6, 244, 162);
    // 底部波浪花边
    for (let x = 18; x < 245; x += 28) {
      ctx.beginPath();
      ctx.arc(x, 168, 14, 0, Math.PI);
      ctx.fill();
    }
    // 镂空剪纸图案
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath(); ctx.arc(128, 86, 34, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(128 + Math.cos(a) * 54, 86 + Math.sin(a) * 54, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = bgColor;
    ctx.beginPath(); ctx.arc(128, 86, 14, 0, Math.PI * 2); ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createFlowerLabelTexture(text) {
    const c = document.createElement("canvas");
    c.width = 480; c.height = 140;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(22, 18, 14, 0.78)";
    ctx.strokeStyle = "rgba(244, 178, 71, 0.72)";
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
    ctx.fillStyle = "#1f1b18"; ctx.fillRect(0, 0, 1400, 650);
    ctx.strokeStyle = "rgba(217, 154, 67, 0.55)"; ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, 1344, 594);
    ctx.fillStyle = "#e8a038"; ctx.font = '600 28px "Noto Sans SC", sans-serif';
    ctx.fillText("UNIT 04 · 《在生命有限的地方》第四单元", 86, 128);
    ctx.fillStyle = "#fff7ea"; ctx.font = '700 108px "Noto Serif SC", serif';
    ctx.fillText("芳 草 年 年", 82, 268);
    ctx.fillStyle = "#d9c7ad"; ctx.font = '400 38px "Noto Serif SC", serif';
    ctx.fillText("“野火烧不尽，春风吹又生。”", 86, 355);
    ctx.fillStyle = "rgba(246, 239, 228, 0.76)"; ctx.font = '400 25px "Noto Sans SC", sans-serif';
    ctx.fillText("凝视唤醒褪色记忆 · 900个月生命刻度 · 声波化花 · 3D发光花海", 86, 470);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createQuestionWallTexture() {
    const c = document.createElement("canvas");
    c.width = 1200; c.height = 480;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#221d18"; ctx.fillRect(0, 0, 1200, 480);
    ctx.strokeStyle = "rgba(220, 160, 68, 0.45)"; ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 1152, 432);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f0a843"; ctx.font = '600 24px "Noto Sans SC", sans-serif';
    ctx.fillText("✦  CURATORIAL QUESTION  ✦", 600, 115);
    ctx.fillStyle = "#fff6e8"; ctx.font = '700 54px "Noto Serif SC", serif';
    ctx.fillText("如果遗忘才是真正的终点，", 600, 230);
    ctx.fillText("你希望以怎样的姿态被记住？", 600, 312);
    ctx.fillStyle = "rgba(246, 239, 228, 0.68)"; ctx.font = '400 22px "Noto Sans SC", sans-serif';
    ctx.fillText("→ 穿过前方发光花海，在创作台留下你的声音与铭文", 600, 405);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createSimpleSignTexture(mainText, subText, accent, planeW = 2.0, planeH = 0.5) {
    // 严格按照 3D 平面的真实宽高比生成高清 Canvas，彻底避免字体拉伸变形
    const pxH = 260;
    const pxW = Math.round(pxH * (planeW / planeH));
    const c = document.createElement("canvas");
    c.width = pxW;
    c.height = pxH;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#191512";
    ctx.fillRect(0, 0, pxW, pxH);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, pxW - 24, pxH - 24);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff8ec";
    // 自动根据宽度限制最大字号，防止窄牌溢出
    const mainSize = Math.min(72, Math.floor((pxW - 80) / Math.max(8, mainText.length * 1.12)));
    ctx.font = `700 ${mainSize}px "Noto Serif SC", serif`;
    ctx.fillText(mainText, pxW / 2, pxH * 0.4);

    ctx.fillStyle = accent;
    const subSize = Math.min(34, Math.floor((pxW - 90) / Math.max(12, subText.length * 1.05)));
    ctx.font = `500 ${subSize}px "Noto Sans SC", sans-serif`;
    ctx.fillText(subText, pxW / 2, pxH * 0.74);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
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
    ctx.fillText("AIGC 视觉转译 · 种出3D发光花 · 收获米特兰回信", 480, 345);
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
