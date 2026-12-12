/**
 * 《芳草年年》AIGC 视觉转译、多字体排版与明信片渲染引擎 v2.0
 * 支持：
 * 1. 墓志铭 → 白话意象转译 → 中/英文生图 Prompt 生成
 * 2. 预置高清 AIGC 美术馆插画库（零费用本地演示）+ 外部 API 图像融合 + 算法画作无缝兜底
 * 3. 6 款免费开源中文字体与智能风格推荐
 * 4. 独立涂鸦画板图层合成 + 8 款可拖拽手作贴纸 + 声波化花年轮
 */
(function (global) {
  const CARD_W = 900;
  const CARD_H = 1200;

  // 6 款开源中文字体库
  const FONTS = {
    serif: { name: "思源宋体", tag: "典雅碑刻", css: '"Noto Serif SC", "Songti SC", "STSong", serif' },
    mashan: { name: "马善政毛笔", tag: "古风手迹", css: '"Ma Shan Zheng", "KaiTi", "STKaiti", cursive' },
    xiaowei: { name: "站酷小薇体", tag: "温润诗意", css: '"ZCOOL XiaoWei", "Noto Serif SC", serif' },
    kuaile: { name: "站酷快乐体", tag: "幽默搞怪", css: '"ZCOOL KuaiLe", "YouYuan", "Comic Sans MS", cursive' },
    longcang: { name: "龙藏手写体", tag: "随性便签", css: '"Long Cang", "KaiTi", cursive' },
    maocao: { name: "流江毛草体", tag: "洒脱行草", css: '"Liu Jian Mao Cao", "STXingkai", cursive' },
  };

  // 内置 AIGC 高清画库映射（相对于 03_芳草年年互动装置/ 与 04_3D虚拟展厅/ 均为 ../assets/aigc/）
  const AIGC_PRESETS = {
    marigold: {
      file: "../assets/aigc/marigold_spring.jpg",
      label: "万寿菊与春风",
      vernacular: "把告别转化为温暖的延续：金色万寿菊铺就归途，春风吹拂新生的芳草，象征记忆永不枯萎。",
      prompt: "Warm golden-hour fine-art gouache illustration of a quiet meadow path scattered with glowing orange marigold petals and fresh green spring grass in soft sunlight, hopeful and poetic atmosphere, museum print texture, no text",
      recommendFont: "xiaowei",
    },
    ink: {
      file: "../assets/aigc/keats_water.jpg",
      label: "水上书与涟漪",
      vernacular: "以极致的平静与留白凝视有限人生：月色下微澜的水面与一叶孤舟，声名虽如水上书，瞬间却成永恒。",
      prompt: "Serene watercolor and ink wash fine-art illustration of calm misty water ripples under pale moonlight, a single fallen amber leaf floating gently on textured rice paper, quiet poetic minimalism, no text",
      recommendFont: "mashan",
    },
    mountain: {
      file: "../assets/aigc/ditan_tree.jpg",
      label: "地坛古柏与四季",
      vernacular: "像史铁生笔下的地坛一样从容：午后阳光穿过古柏枝叶洒在红墙上，把必然的终点化作认真活在当下的底气。",
      prompt: "Poetic fine-art painting of an ancient cypress tree inside a quiet Beijing courtyard park, warm afternoon sunbeams filtering through leaves onto weathered red walls and fallen blossoms, tranquil and resilient mood, no text",
      recommendFont: "serif",
    },
    collage: {
      file: "../assets/aigc/fried_rice_warmth.jpg",
      label: "人间烟火与幽默",
      vernacular: "褪去所有宏大叙事，用松弛的幽默和一碗热腾腾的日常烟火气，留下最鲜活、最接地气的生命注脚。",
      prompt: "Cozy storybook gouache illustration of a steaming ceramic bowl of golden egg fried rice on a warm wooden kitchen table at dusk, soft lamp glow, a sleeping cat nearby, everyday human warmth and joyful humor, no text",
      recommendFont: "kuaile",
    },
    winter: {
      file: "../assets/aigc/winter_summer.jpg",
      label: "隆冬与不可战胜的夏天",
      vernacular: "直面寒冬与生命的有限，却在冰霜融化之处看见耀眼的暖阳与野花——内心永远藏着一个不可战胜的夏天。",
      prompt: "Atmospheric fine-art illustration of a quiet snow-covered pine forest at twilight with a radiant warm golden sun breaking through the horizon, melting frost into glowing golden wildflowers, no text",
      recommendFont: "xiaowei",
    },
    cosmos: {
      file: "../assets/aigc/cosmos_breeze.jpg",
      label: "星轨与夜风",
      vernacular: "把告别寄托给浩瀚宇宙：深蓝夜空中的金色星轨与随风飘散的蒲公英，我们都是春风与星河间的过客。",
      prompt: "Dreamy fine-art illustration of a tranquil deep indigo night sky filled with delicate golden star trails, a thin crescent moon, and soft glowing dandelion seeds drifting upward into the galaxy, no text",
      recommendFont: "longcang",
    },
  };

  // 预加载本地 AIGC 图像缓存（优先使用内联 Data URI 彻底规避 file:// 协议 Canvas 污染问题）
  const aigcImageCache = {};
  const aigcLoadCallbacks = [];
  let aigcInitStarted = false;

  function preloadAIGCImages(onLoadCallback) {
    if (typeof onLoadCallback === "function") {
      aigcLoadCallbacks.push(onLoadCallback);
      // 若已有图片加载完成，立即触发一次回调
      if (Object.values(aigcImageCache).some((im) => im && im.complete && im.naturalWidth > 0)) {
        setTimeout(() => onLoadCallback("cached", null), 0);
      }
    }
    if (aigcInitStarted) return;
    aigcInitStarted = true;

    const inlineMap = global.AIGC_INLINE_DATA || {};
    Object.keys(AIGC_PRESETS).forEach((key) => {
      const src = inlineMap[key] || AIGC_PRESETS[key].file;
      const img = new Image();
      img.onload = () => {
        aigcImageCache[key] = img;
        aigcLoadCallbacks.forEach((cb) => {
          try { cb(key, img); } catch (_) {}
        });
      };
      img.onerror = () => {
        aigcImageCache[key] = null;
      };
      img.src = src;
    });
  }

  // 文字 → 白话意象转译 → 生图 Prompt → 推荐字体
  function analyzeEpitaph(text) {
    const clean = (text || "").trim();
    const t = clean.toLowerCase();
    let theme = "marigold";

    if (/(海|雨|水|河|湖|泪|舟|渡|江|潮|水上|water|rain|sea)/.test(t)) {
      theme = "ink";
    } else if (/(冬|雪|寒|夏|冰|严寒|隆冬|winter|snow)/.test(t)) {
      theme = "winter";
    } else if (/(星|夜|月|梦|宇宙|银河|睡|眠|黑夜|过客|star|moon|night)/.test(t)) {
      theme = "cosmos";
    } else if (/(山|风|云|远方|路|鸟|林|地坛|节日|古|柏|陶|归|山阿|wind|mountain)/.test(t)) {
      theme = "mountain";
    } else if (/(吃|饭|炒饭|红薯|猫|狗|玩|笑|假寐|诱敌|老板|加班|合同|续签|躺平|奶茶|酒|cf|love)/.test(t)) {
      theme = "collage";
    }

    const preset = AIGC_PRESETS[theme] || AIGC_PRESETS.marigold;
    // 动态把用户原文融入白话解读与 Prompt
    const customVernacular = clean
      ? `【原文意象】“${clean.slice(0, 26)}${clean.length > 26 ? "…" : ""}” → ${preset.vernacular}`
      : preset.vernacular;

    const customPrompt = clean
      ? `${preset.prompt}, visually inspired by the epitaph mood: "${clean.replace(/\n/g, " ")}"`
      : preset.prompt;

    return {
      theme,
      label: preset.label,
      vernacular: customVernacular,
      prompt: customPrompt,
      recommendFont: preset.recommendFont,
    };
  }

  function detectThemeFromText(text) {
    const res = analyzeEpitaph(text);
    return { theme: res.theme, label: res.label };
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashText(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  const PAPERS = {
    rice: { bg: "#f8f3e8", bg2: "#efe6d5", ink: "#242825", sub: "#6b7069", border: "rgba(47, 82, 62, 0.28)", accent: "#d9721e" },
    kraft: { bg: "#ead9bc", bg2: "#dec7a0", ink: "#2d2219", sub: "#6d5845", border: "rgba(92, 61, 35, 0.32)", accent: "#b53a2a" },
    moss: { bg: "#e7efe8", bg2: "#d8e5da", ink: "#1e3327", sub: "#4e6b5a", border: "rgba(47, 82, 62, 0.3)", accent: "#d9721e" },
    night: { bg: "#191817", bg2: "#24201c", ink: "#f6efe2", sub: "#b7aa95", border: "rgba(244, 178, 71, 0.34)", accent: "#f4b247" },
  };

  function drawPaperBackground(ctx, paperKey, rand) {
    const p = PAPERS[paperKey] || PAPERS.rice;
    const grad = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
    grad.addColorStop(0, p.bg);
    grad.addColorStop(1, p.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    ctx.save();
    const isDark = paperKey === "night";
    for (let i = 0; i < 1200; i++) {
      const x = rand() * CARD_W;
      const y = rand() * CARD_H;
      ctx.fillStyle = isDark ? `rgba(255, 240, 210, ${rand() * 0.04})` : `rgba(80, 62, 40, ${rand() * 0.04})`;
      ctx.fillRect(x, y, 1.3, 1.3);
    }
    ctx.restore();
    return p;
  }

  function drawCoverImage(ctx, img, x, y, w, h) {
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = w / h;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (imgRatio > boxRatio) {
      sw = img.naturalHeight * boxRatio;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth / boxRatio;
      sy = (img.naturalHeight - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    const vig = ctx.createRadialGradient(x + w / 2, y + h / 2, w * 0.25, x + w / 2, y + h / 2, w * 0.78);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(22, 16, 10, 0.18)");
    ctx.fillStyle = vig;
    ctx.fillRect(x, y, w, h);
  }

  function drawArtFrame(ctx, box, state) {
    const { x, y, w, h } = box;
    ctx.save();
    roundRectPath(ctx, x, y, w, h, 14);
    ctx.clip();

    // 若用户选择“纯白手绘底板”模式，留出干净的画纸供自由涂鸦
    if (state.blankArtBoard) {
      ctx.fillStyle = state.paper === "night" ? "#231f1b" : "#fffdf8";
      ctx.fillRect(x, y, w, h);
      ctx.restore();
      ctx.save();
      roundRectPath(ctx, x, y, w, h, 14);
      ctx.strokeStyle = "rgba(47, 82, 62, 0.22)";
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      return;
    }

    // 优先级 1：外部 API 实时生成图
    if (state.aiImage && state.aiImage.complete && state.aiImage.naturalWidth > 0) {
      drawCoverImage(ctx, state.aiImage, x, y, w, h);
      ctx.restore();
      return;
    }

    // 优先级 2：本地预置高清 AIGC 画库（由图像模型生成，零费用；未补齐的风格自动匹配最贴近的已生成 AIGC 大图）
    const fallbackOrder = {
      collage: aigcImageCache.collage || aigcImageCache.marigold,
      winter: aigcImageCache.winter || aigcImageCache.ditan_tree || aigcImageCache.mountain,
      cosmos: aigcImageCache.cosmos || aigcImageCache.ink,
    };
    const cached = aigcImageCache[state.theme] || fallbackOrder[state.theme] || aigcImageCache.marigold || aigcImageCache.mountain || aigcImageCache.ink;
    if (cached && cached.complete && cached.naturalWidth > 0) {
      drawCoverImage(ctx, cached, x, y, w, h);
      ctx.restore();
      ctx.save();
      roundRectPath(ctx, x, y, w, h, 14);
      ctx.strokeStyle = "rgba(40, 35, 28, 0.15)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 优先级 3：若离线或图片未加载，回退到柔和渐变艺术底画
    const rand = mulberry32(state.seed || 202612);
    const bg = ctx.createLinearGradient(x, y, x + w, y + h);
    if (state.theme === "ink") { bg.addColorStop(0, "#eceae3"); bg.addColorStop(1, "#c8c6bc"); }
    else if (state.theme === "cosmos") { bg.addColorStop(0, "#101728"); bg.addColorStop(1, "#2a202b"); }
    else if (state.theme === "mountain") { bg.addColorStop(0, "#e6d8c3"); bg.addColorStop(1, "#446b57"); }
    else if (state.theme === "winter") { bg.addColorStop(0, "#2b3847"); bg.addColorStop(1, "#e5a64b"); }
    else { bg.addColorStop(0, "#2b1e14"); bg.addColorStop(1, "#4a321c"); }
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(255, 214, 130, ${0.12 + rand() * 0.35})`;
      ctx.beginPath();
      ctx.arc(x + rand() * w, y + rand() * h, 2 + rand() * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function wrapText(ctx, text, maxWidth) {
    const lines = [];
    text.split(/\n/).forEach((para) => {
      let line = "";
      for (let i = 0; i < para.length; i++) {
        const test = line + para[i];
        if (ctx.measureText(test).width > maxWidth && line.length > 0) {
          lines.push(line);
          line = para[i];
        } else line = test;
      }
      if (line) lines.push(line);
    });
    return lines;
  }

  function drawTypography(ctx, state, paper) {
    const text = (state.text || "野火烧不尽，春风吹又生。").trim();
    const author = (state.author || "一位路过的生者").trim();
    const layout = state.layout || "postcard";
    const dateStr = state.date || formatToday();
    const fontMeta = FONTS[state.font] || FONTS.serif;
    const fontScale = state.fontScale || 1;

    ctx.save();
    if (layout === "vertical") {
      ctx.fillStyle = paper.ink;
      const fontSize = Math.round((text.length > 36 ? 32 : 38) * fontScale);
      ctx.font = `600 ${fontSize}px ${fontMeta.css}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const maxCharsPerCol = 10;
      const cols = [];
      for (let i = 0; i < text.length; i += maxCharsPerCol) cols.push(text.slice(i, i + maxCharsPerCol));
      const colGap = fontSize + 18;
      cols.slice(0, 6).forEach((col, cIdx) => {
        const cx = CARD_W - 140 - cIdx * colGap;
        for (let r = 0; r < col.length; r++) ctx.fillText(col[r], cx, 738 + r * (fontSize + 4));
      });
      ctx.textAlign = "left";
      ctx.font = `400 22px ${fontMeta.css}`;
      ctx.fillStyle = paper.sub;
      ctx.fillText(`—— ${author}`, 92, 1068);
      ctx.font = `400 17px "Noto Sans SC", sans-serif`;
      ctx.fillText(`${dateStr} · 字体：${fontMeta.name}`, 92, 1102);
    } else if (layout === "monument") {
      ctx.textAlign = "center";
      ctx.fillStyle = paper.accent;
      ctx.font = `600 18px "Noto Sans SC", sans-serif`;
      ctx.fillText("✦  IN MEMORY OF A FINITE LIFE  ✦", CARD_W / 2, 722);
      ctx.fillStyle = paper.ink;
      const baseSize = text.length > 44 ? 30 : text.length > 24 ? 36 : 44;
      const fontSize = Math.round(baseSize * fontScale);
      ctx.font = `600 ${fontSize}px ${fontMeta.css}`;
      const lines = wrapText(ctx, text, 710);
      const lineH = fontSize * 1.58;
      const startY = 825 - ((lines.length - 1) * lineH) / 2 + 16;
      lines.slice(0, 5).forEach((ln, idx) => ctx.fillText(ln, CARD_W / 2, startY + idx * lineH));

      ctx.strokeStyle = paper.border;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(CARD_W / 2 - 60, 1020);
      ctx.lineTo(CARD_W / 2 + 60, 1020);
      ctx.stroke();

      ctx.fillStyle = paper.sub;
      ctx.font = `400 23px ${fontMeta.css}`;
      ctx.fillText(`— ${author} —`, CARD_W / 2, 1062);
      ctx.font = `400 16px "Noto Sans SC", sans-serif`;
      ctx.fillText(`${dateStr} · ${fontMeta.name} · 《芳草年年》`, CARD_W / 2, 1098);
    } else {
      ctx.textAlign = "left";
      ctx.fillStyle = paper.accent;
      ctx.font = `600 18px "Noto Sans SC", sans-serif`;
      ctx.fillText(`EPITAPH · 我的墓志铭  |  ${fontMeta.name}`, 88, 724);
      ctx.fillStyle = paper.ink;
      const baseSize = text.length > 44 ? 30 : text.length > 22 ? 36 : 44;
      const fontSize = Math.round(baseSize * fontScale);
      ctx.font = `600 ${fontSize}px ${fontMeta.css}`;
      const lines = wrapText(ctx, text, 720);
      const lineH = fontSize * 1.56;
      lines.slice(0, 5).forEach((ln, idx) => ctx.fillText(ln, 88, 790 + idx * lineH));

      ctx.strokeStyle = paper.border;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(88, 1032);
      ctx.lineTo(CARD_W - 88, 1032);
      ctx.stroke();

      ctx.fillStyle = paper.sub;
      ctx.font = `500 23px ${fontMeta.css}`;
      ctx.fillText(`—— ${author}`, 88, 1078);
      ctx.textAlign = "right";
      ctx.font = `400 17px "Noto Sans SC", sans-serif`;
      ctx.fillText(`${dateStr} · 单元四《芳草年年》`, CARD_W - 88, 1078);
    }
    ctx.restore();
  }

  function drawMarigoldBlossom(ctx, cx, cy, R, rand) {
    ctx.save();
    ctx.translate(cx, cy);
    [
      { petals: 16, len: R, wid: R * 0.22, color: "rgba(209, 86, 22, 0.88)" },
      { petals: 14, len: R * 0.72, wid: R * 0.19, color: "rgba(240, 144, 38, 0.92)" },
      { petals: 10, len: R * 0.44, wid: R * 0.15, color: "rgba(255, 214, 102, 0.96)" },
    ].forEach((layer, idx) => {
      const offset = rand() * Math.PI + idx * 0.3;
      ctx.fillStyle = layer.color;
      for (let i = 0; i < layer.petals; i++) {
        ctx.save();
        ctx.rotate(offset + (i / layer.petals) * Math.PI * 2);
        ctx.beginPath();
        ctx.ellipse(layer.len * 0.5, 0, layer.len * 0.52, layer.wid, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });
    ctx.fillStyle = "#8a3610";
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSticker(ctx, st, isSelected) {
    ctx.save();
    ctx.translate(st.x, st.y);
    ctx.rotate(st.rotation || 0);
    const s = st.scale || 1;
    ctx.scale(s, s);
    switch (st.type) {
      case "marigold":
        drawMarigoldBlossom(ctx, 0, 0, 44, mulberry32(101));
        break;
      case "petal":
        ctx.fillStyle = "rgba(235, 132, 36, 0.9)";
        ctx.beginPath();
        ctx.moveTo(0, -28);
        ctx.bezierCurveTo(22, -16, 20, 18, 0, 28);
        ctx.bezierCurveTo(-18, 14, -18, -14, 0, -28);
        ctx.fill();
        break;
      case "sprout":
        ctx.strokeStyle = "#3a6b4c";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, 34);
        ctx.quadraticCurveTo(-4, 0, 2, -26);
        ctx.stroke();
        ctx.fillStyle = "#4d8a62";
        ctx.beginPath();
        ctx.ellipse(-16, -8, 18, 8, -0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#69a67c";
        ctx.beginPath();
        ctx.ellipse(16, -16, 16, 7, 0.55, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "seal":
        ctx.fillStyle = "rgba(181, 58, 42, 0.92)";
        roundRectPath(ctx, -34, -34, 68, 68, 6);
        ctx.fill();
        ctx.strokeStyle = "#fbf4e8";
        ctx.lineWidth = 2;
        roundRectPath(ctx, -28, -28, 56, 56, 3);
        ctx.stroke();
        ctx.fillStyle = "#fbf4e8";
        ctx.font = `700 22px "Noto Serif SC", serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("芳", 13, -12); ctx.fillText("草", 13, 13);
        ctx.fillText("年", -13, -12); ctx.fillText("年", -13, 13);
        break;
      case "stamp":
        ctx.fillStyle = "#fdf8ee";
        ctx.strokeStyle = "#b99c72";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.fillRect(-44, -52, 88, 104);
        ctx.strokeRect(-44, -52, 88, 104);
        ctx.setLineDash([]);
        ctx.fillStyle = "#e07b22";
        ctx.fillRect(-34, -40, 68, 56);
        ctx.fillStyle = "#fff5dc";
        ctx.beginPath();
        ctx.arc(0, -12, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#5c4a38";
        ctx.font = `600 13px "Noto Serif SC", serif`;
        ctx.textAlign = "center";
        ctx.fillText("米特兰来信", 0, 36);
        break;
      case "tape":
        ctx.fillStyle = "rgba(235, 178, 92, 0.56)";
        ctx.fillRect(-72, -16, 144, 32);
        break;
      case "candle":
        ctx.fillStyle = "#f4ead5";
        roundRectPath(ctx, -11, -8, 22, 42, 4);
        ctx.fill();
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.quadraticCurveTo(10, -18, 0, -10);
        ctx.quadraticCurveTo(-10, -18, 0, -34);
        ctx.fill();
        break;
      case "star":
        ctx.fillStyle = "#e8a02e";
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? 30 : 8;
          const a = (i * Math.PI) / 4;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        break;
    }
    if (isSelected) {
      ctx.strokeStyle = "#e07b22";
      ctx.lineWidth = 2.5 / s;
      ctx.setLineDash([6 / s, 5 / s]);
      ctx.strokeRect(-56, -56, 112, 112);
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawVoiceFlowerOverlay(ctx, box, dna) {
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const bins = Array.isArray(dna.bins) && dna.bins.length > 0 ? dna.bins : [0.5, 0.7, 0.6, 0.8, 0.5, 0.7];
    const energy = dna.energy || 0.6;
    const petals = Math.max(12, Math.min(36, Math.round(14 + (dna.pitch || 0.5) * 20)));
    ctx.save();
    [
      { baseR: 58, amp: 88 * energy, color: "rgba(255, 212, 118, 0.82)", width: 2.2 },
      { baseR: 40, amp: 64 * energy, color: "rgba(240, 140, 48, 0.75)", width: 1.8 },
    ].forEach((ring, rIdx) => {
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const a = (i / 120) * Math.PI * 2;
        const r = ring.baseR + ring.amp * (0.35 + 0.65 * bins[i % bins.length]) * (0.45 + 0.55 * (Math.sin(a * petals + rIdx) * 0.5 + 0.5));
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = ring.width;
      ctx.stroke();
    });
    ctx.restore();
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function formatToday() {
    const d = new Date();
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
  }

  function renderCard(canvas, state, options = {}) {
    const ctx = canvas.getContext("2d");
    const rand = mulberry32(state.seed || hashText(state.text || "fangcao"));
    ctx.clearRect(0, 0, CARD_W, CARD_H);

    const paper = drawPaperBackground(ctx, state.paper || "rice", rand);

    ctx.save();
    ctx.strokeStyle = paper.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, CARD_W - 72, CARD_H - 72);
    ctx.lineWidth = 1;
    ctx.strokeRect(46, 46, CARD_W - 92, CARD_H - 92);
    ctx.restore();

    drawArtFrame(ctx, { x: 80, y: 82, w: CARD_W - 160, h: 580 }, state);

    if (state.voiceDNA) {
      drawVoiceFlowerOverlay(ctx, { x: 80, y: 82, w: CARD_W - 160, h: 580 }, state.voiceDNA);
    }

    drawTypography(ctx, state, paper);

    // 贴纸层
    const showSelection = options.showSelection !== false;
    (state.stickers || []).forEach((st) => {
      drawSticker(ctx, st, showSelection && state.selectedStickerId === st.id);
    });

    // 独立自由涂鸦层（可覆盖在插画或整张卡片上）
    if (state.doodleCanvas) {
      ctx.drawImage(state.doodleCanvas, 0, 0, CARD_W, CARD_H);
    }
  }

  function renderToDataURL(state) {
    const off = document.createElement("canvas");
    off.width = CARD_W;
    off.height = CARD_H;
    renderCard(off, state, { showSelection: false });
    return off.toDataURL("image/png");
  }

  // 启动时自动预加载本地 AIGC 画库
  preloadAIGCImages();

  global.ArtEngine = {
    CARD_W,
    CARD_H,
    FONTS,
    AIGC_PRESETS,
    preloadAIGCImages,
    analyzeEpitaph,
    detectThemeFromText,
    hashText,
    renderCard,
    renderToDataURL,
    formatToday,
  };
})(window);
