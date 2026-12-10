/**
 * 《芳草年年》生成艺术与明信片渲染引擎
 * 支持确定性算法绘画（5种意象主题）、纸张肌理、3种排版、8款矢量手作贴纸与外部AI图像融合
 */
(function (global) {
  const CARD_W = 900;
  const CARD_H = 1200;

  // 确定性伪随机数（保证拖拽贴纸重绘时底画稳定不变）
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

  // 根据墓志铭文本智能匹配意象主题
  function detectThemeFromText(text) {
    if (!text || !text.trim()) return { theme: "marigold", label: "万寿菊与新芽" };
    const t = text.toLowerCase();
    if (/(海|雨|水|河|湖|泪|舟|渡|雪|霜|江|潮|water|rain|sea)/.test(t)) {
      return { theme: "ink", label: "水墨涟漪" };
    }
    if (/(星|夜|月|梦|光|宇宙|银河|睡|眠|黑夜|star|moon|night|dream)/.test(t)) {
      return { theme: "cosmos", label: "微光星轨" };
    }
    if (/(山|风|云|远方|路|鸟|林|地坛|自由|飞|天空|wind|sky|mountain)/.test(t)) {
      return { theme: "mountain", label: "远山流云" };
    }
    if (/(吃|饭|炒饭|猫|狗|玩|笑|假寐|诱敌|发财|奶茶|酒|睡懒觉|下班|游戏|haha|love|cf)/.test(t)) {
      return { theme: "collage", label: "烟火拼贴" };
    }
    return { theme: "marigold", label: "万寿菊与新芽" };
  }

  const PAPERS = {
    rice: {
      bg: "#f8f3e8",
      bg2: "#efe6d5",
      ink: "#242825",
      sub: "#6b7069",
      border: "rgba(47, 82, 62, 0.28)",
      accent: "#d9721e",
    },
    kraft: {
      bg: "#ead9bc",
      bg2: "#dec7a0",
      ink: "#2d2219",
      sub: "#6d5845",
      border: "rgba(92, 61, 35, 0.32)",
      accent: "#b53a2a",
    },
    moss: {
      bg: "#e7efe8",
      bg2: "#d8e5da",
      ink: "#1e3327",
      sub: "#4e6b5a",
      border: "rgba(47, 82, 62, 0.3)",
      accent: "#d9721e",
    },
    night: {
      bg: "#191817",
      bg2: "#24201c",
      ink: "#f6efe2",
      sub: "#b7aa95",
      border: "rgba(244, 178, 71, 0.34)",
      accent: "#f4b247",
    },
  };

  // 绘制细腻纸张底色与颗粒肌理
  function drawPaperBackground(ctx, paperKey, rand) {
    const p = PAPERS[paperKey] || PAPERS.rice;
    const grad = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
    grad.addColorStop(0, p.bg);
    grad.addColorStop(1, p.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    // 纸张纤维颗粒
    ctx.save();
    const isDark = paperKey === "night";
    for (let i = 0; i < 1600; i++) {
      const x = rand() * CARD_W;
      const y = rand() * CARD_H;
      const r = rand() * 1.4 + 0.3;
      ctx.fillStyle = isDark
        ? `rgba(255, 240, 210, ${rand() * 0.045})`
        : `rgba(80, 62, 40, ${rand() * 0.045})`;
      ctx.fillRect(x, y, r, r);
    }
    // 细微宣纸长纤维
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 45; i++) {
      const x = rand() * CARD_W;
      const y = rand() * CARD_H;
      const len = 14 + rand() * 34;
      const ang = rand() * Math.PI * 2;
      ctx.strokeStyle = isDark
        ? `rgba(244, 178, 71, ${rand() * 0.06})`
        : `rgba(120, 95, 65, ${rand() * 0.06})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.restore();
    return p;
  }

  // ==================== 5 种生成艺术插画 ====================
  function drawArtFrame(ctx, box, theme, seed, aiImage) {
    const { x, y, w, h } = box;
    ctx.save();
    // 圆角裁切画框
    roundRectPath(ctx, x, y, w, h, 14);
    ctx.clip();

    // 若用户通过 AI 文生图生成了图像，优先绘制该图像
    if (aiImage && aiImage.complete && aiImage.naturalWidth > 0) {
      const imgRatio = aiImage.naturalWidth / aiImage.naturalHeight;
      const boxRatio = w / h;
      let sx = 0, sy = 0, sw = aiImage.naturalWidth, sh = aiImage.naturalHeight;
      if (imgRatio > boxRatio) {
        sw = aiImage.naturalHeight * boxRatio;
        sx = (aiImage.naturalWidth - sw) / 2;
      } else {
        sh = aiImage.naturalWidth / boxRatio;
        sy = (aiImage.naturalHeight - sh) / 2;
      }
      ctx.drawImage(aiImage, sx, sy, sw, sh, x, y, w, h);
      // 轻柔暖调暗角融合纸张感
      const vig = ctx.createRadialGradient(x + w / 2, y + h / 2, w * 0.2, x + w / 2, y + h / 2, w * 0.75);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(25, 18, 12, 0.22)");
      ctx.fillStyle = vig;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
      return;
    }

    const rand = mulberry32(seed);
    if (theme === "ink") {
      drawInkArt(ctx, x, y, w, h, rand);
    } else if (theme === "cosmos") {
      drawCosmosArt(ctx, x, y, w, h, rand);
    } else if (theme === "mountain") {
      drawMountainArt(ctx, x, y, w, h, rand);
    } else if (theme === "collage") {
      drawCollageArt(ctx, x, y, w, h, rand);
    } else {
      drawMarigoldArt(ctx, x, y, w, h, rand);
    }
    ctx.restore();

    // 画框微细描边
    ctx.save();
    roundRectPath(ctx, x, y, w, h, 14);
    ctx.strokeStyle = "rgba(40, 35, 28, 0.14)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // 1. 万寿菊与新芽
  function drawMarigoldArt(ctx, x, y, w, h, rand) {
    const bg = ctx.createLinearGradient(x, y, x + w, y + h);
    bg.addColorStop(0, "#241b14");
    bg.addColorStop(0.55, "#3b2618");
    bg.addColorStop(1, "#1e2a21");
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    // 柔和暖日辉光
    const sunX = x + w * (0.35 + rand() * 0.35);
    const sunY = y + h * (0.28 + rand() * 0.22);
    const glow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, w * 0.58);
    glow.addColorStop(0, "rgba(255, 206, 108, 0.52)");
    glow.addColorStop(0.45, "rgba(232, 126, 36, 0.22)");
    glow.addColorStop(1, "rgba(232, 126, 36, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x, y, w, h);

    // 芳草枝叶曲线
    for (let i = 0; i < 14; i++) {
      const bx = x + w * (0.08 + rand() * 0.84);
      const by = y + h + 15;
      const topX = bx + (rand() - 0.5) * 180;
      const topY = y + h * (0.18 + rand() * 0.52);
      const cpX = (bx + topX) / 2 + (rand() - 0.5) * 110;
      const cpY = (by + topY) / 2;

      ctx.strokeStyle = i % 2 === 0 ? "rgba(92, 146, 108, 0.55)" : "rgba(134, 184, 138, 0.38)";
      ctx.lineWidth = 1.6 + rand() * 2.2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(cpX, cpY, topX, topY);
      ctx.stroke();

      // 叶片
      for (let t = 0.35; t <= 0.85; t += 0.25) {
        const lx = (1 - t) * (1 - t) * bx + 2 * (1 - t) * t * cpX + t * t * topX;
        const ly = (1 - t) * (1 - t) * by + 2 * (1 - t) * t * cpY + t * t * topY;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate((rand() - 0.5) * 1.4);
        ctx.fillStyle = "rgba(104, 158, 114, 0.45)";
        ctx.beginPath();
        ctx.ellipse(12, 0, 14, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 绽放的万寿菊花朵
    const flowerCount = 5 + Math.floor(rand() * 3);
    for (let f = 0; f < flowerCount; f++) {
      const fx = x + w * (0.16 + rand() * 0.68);
      const fy = y + h * (0.2 + rand() * 0.58);
      const radius = 34 + rand() * 44;
      drawMarigoldBlossom(ctx, fx, fy, radius, rand);
    }

    // 飘散的金色花瓣与微光尘埃
    for (let i = 0; i < 65; i++) {
      const px = x + rand() * w;
      const py = y + rand() * h;
      const r = 1.2 + rand() * 3.5;
      ctx.fillStyle = `rgba(255, 214, 120, ${0.25 + rand() * 0.65})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMarigoldBlossom(ctx, cx, cy, R, rand) {
    ctx.save();
    ctx.translate(cx, cy);
    const layers = [
      { petals: 18, len: R, wid: R * 0.22, color: "rgba(209, 86, 22, 0.85)" },
      { petals: 16, len: R * 0.78, wid: R * 0.2, color: "rgba(235, 128, 32, 0.9)" },
      { petals: 14, len: R * 0.55, wid: R * 0.17, color: "rgba(248, 178, 56, 0.94)" },
      { petals: 10, len: R * 0.34, wid: R * 0.14, color: "rgba(255, 218, 110, 0.95)" },
    ];
    layers.forEach((layer, idx) => {
      const offset = rand() * Math.PI + idx * 0.25;
      ctx.fillStyle = layer.color;
      for (let i = 0; i < layer.petals; i++) {
        const a = offset + (i / layer.petals) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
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

  // 2. 水墨涟漪
  function drawInkArt(ctx, x, y, w, h, rand) {
    const bg = ctx.createLinearGradient(x, y, x, y + h);
    bg.addColorStop(0, "#eceae3");
    bg.addColorStop(0.65, "#dedcd4");
    bg.addColorStop(1, "#cbc9bf");
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    // 墨晕
    for (let i = 0; i < 6; i++) {
      const ix = x + rand() * w;
      const iy = y + rand() * h * 0.7;
      const ir = 80 + rand() * 170;
      const g = ctx.createRadialGradient(ix, iy, 5, ix, iy, ir);
      g.addColorStop(0, `rgba(38, 46, 44, ${0.14 + rand() * 0.12})`);
      g.addColorStop(1, "rgba(38, 46, 44, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
    }

    // 水面涟漪
    const centers = 3 + Math.floor(rand() * 2);
    for (let c = 0; c < centers; c++) {
      const cx = x + w * (0.2 + rand() * 0.6);
      const cy = y + h * (0.45 + rand() * 0.42);
      for (let r = 18; r < 185; r += 22) {
        ctx.strokeStyle = `rgba(42, 52, 50, ${Math.max(0.04, 0.34 - r / 520)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, r * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 细雨与落花点缀
    ctx.strokeStyle = "rgba(55, 65, 62, 0.16)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 42; i++) {
      const rx = x + rand() * w;
      const ry = y + rand() * h;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 28 + rand() * 22);
      ctx.stroke();
    }
    // 一点朱红/橙金孤舟或落英
    const fx = x + w * (0.3 + rand() * 0.4);
    const fy = y + h * 0.56;
    ctx.fillStyle = "#c95a2b";
    ctx.beginPath();
    ctx.ellipse(fx, fy, 7, 3.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. 微光星轨
  function drawCosmosArt(ctx, x, y, w, h, rand) {
    const bg = ctx.createLinearGradient(x, y, x + w, y + h);
    bg.addColorStop(0, "#0f1524");
    bg.addColorStop(0.6, "#1b2438");
    bg.addColorStop(1, "#261d24");
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    const cx = x + w * (0.35 + rand() * 0.3);
    const cy = y + h * (0.35 + rand() * 0.25);

    // 星云薄光
    const neb = ctx.createRadialGradient(cx, cy, 10, cx, cy, w * 0.65);
    neb.addColorStop(0, "rgba(244, 184, 86, 0.22)");
    neb.addColorStop(0.5, "rgba(104, 134, 186, 0.14)");
    neb.addColorStop(1, "rgba(15, 21, 36, 0)");
    ctx.fillStyle = neb;
    ctx.fillRect(x, y, w, h);

    // 同心星轨弧线
    for (let i = 0; i < 18; i++) {
      const r = 36 + i * 24 + rand() * 10;
      const start = rand() * Math.PI * 2;
      const span = 0.6 + rand() * 2.4;
      ctx.strokeStyle = i % 3 === 0
        ? `rgba(244, 188, 92, ${0.14 + rand() * 0.28})`
        : `rgba(218, 228, 245, ${0.08 + rand() * 0.18})`;
      ctx.lineWidth = i % 4 === 0 ? 1.8 : 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, start, start + span);
      ctx.stroke();
    }

    // 弦月
    const mx = x + w * 0.76;
    const my = y + h * 0.24;
    ctx.save();
    ctx.fillStyle = "#f7d794";
    ctx.beginPath();
    ctx.arc(mx, my, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#182033";
    ctx.beginPath();
    ctx.arc(mx + 10, my - 6, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 繁星
    for (let i = 0; i < 120; i++) {
      const sx = x + rand() * w;
      const sy = y + rand() * h;
      const sr = 0.7 + rand() * 2.1;
      ctx.fillStyle = `rgba(255, 245, 220, ${0.25 + rand() * 0.75})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. 远山流云
  function drawMountainArt(ctx, x, y, w, h, rand) {
    const sky = ctx.createLinearGradient(x, y, x, y + h);
    sky.addColorStop(0, "#e9dcc8");
    sky.addColorStop(0.55, "#f3e6d3");
    sky.addColorStop(1, "#c8d6cc");
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);

    // 暖阳
    const sx = x + w * (0.25 + rand() * 0.5);
    const sy = y + h * 0.28;
    ctx.fillStyle = "rgba(226, 122, 46, 0.82)";
    ctx.beginPath();
    ctx.arc(sx, sy, 46, 0, Math.PI * 2);
    ctx.fill();

    // 四层青绿远山
    const palette = [
      "rgba(128, 158, 144, 0.48)",
      "rgba(86, 124, 106, 0.65)",
      "rgba(52, 88, 72, 0.82)",
      "rgba(31, 56, 45, 0.94)",
    ];
    palette.forEach((color, layer) => {
      const baseY = y + h * (0.48 + layer * 0.12);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      const steps = 8;
      for (let i = 0; i <= steps; i++) {
        const px = x + (w / steps) * i;
        const peak = Math.sin(i * 1.15 + layer * 1.7 + rand() * 0.8) * (42 - layer * 5);
        const py = baseY - Math.abs(peak) - rand() * 18;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();
    });

    // 飞鸟
    ctx.strokeStyle = "rgba(34, 48, 40, 0.65)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const bx = x + w * (0.2 + rand() * 0.6);
      const by = y + h * (0.18 + rand() * 0.24);
      ctx.beginPath();
      ctx.moveTo(bx - 10, by + 3);
      ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 10, by + 3);
      ctx.stroke();
    }
  }

  // 5. 烟火波普拼贴
  function drawCollageArt(ctx, x, y, w, h, rand) {
    ctx.fillStyle = "#f4ead8";
    ctx.fillRect(x, y, w, h);

    const colors = ["#e67e35", "#d94f3d", "#3d6b56", "#f2b84b", "#4f7d8c"];
    // 手工撕纸几何色块
    for (let i = 0; i < 7; i++) {
      ctx.save();
      const cx = x + w * (0.1 + rand() * 0.8);
      const cy = y + h * (0.12 + rand() * 0.76);
      ctx.translate(cx, cy);
      ctx.rotate((rand() - 0.5) * 0.9);
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.72 + rand() * 0.2;
      if (i % 3 === 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 48 + rand() * 68, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const rw = 110 + rand() * 130;
        const rh = 70 + rand() * 90;
        ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
      }
      ctx.restore();
    }

    // 手绘网格与波点装饰
    ctx.save();
    ctx.fillStyle = "rgba(255, 250, 240, 0.55)";
    for (let i = 0; i < 36; i++) {
      const dx = x + rand() * w;
      const dy = y + rand() * h;
      ctx.beginPath();
      ctx.arc(dx, dy, 3 + rand() * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(34, 38, 35, 0.35)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + h * 0.5, 110 + rand() * 40, 0.2, Math.PI * 1.45);
    ctx.stroke();
    ctx.restore();
  }

  // ==================== 文字排版系统 ====================
  function wrapText(ctx, text, maxWidth) {
    const lines = [];
    const paragraphs = text.split(/\n/);
    paragraphs.forEach((para) => {
      let line = "";
      for (let i = 0; i < para.length; i++) {
        const ch = para[i];
        const test = line + ch;
        if (ctx.measureText(test).width > maxWidth && line.length > 0) {
          lines.push(line);
          line = ch;
        } else {
          line = test;
        }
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

    ctx.save();
    if (layout === "vertical") {
      // 竖排诗签（右侧竖排，左留印章感）
      ctx.fillStyle = paper.ink;
      const fontSize = text.length > 36 ? 30 : 36;
      ctx.font = `600 ${fontSize}px "Noto Serif SC", "Songti SC", serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const maxCharsPerCol = 10;
      const cols = [];
      for (let i = 0; i < text.length; i += maxCharsPerCol) {
        cols.push(text.slice(i, i + maxCharsPerCol));
      }
      const colGap = fontSize + 18;
      const startX = CARD_W - 140;
      const startY = 740;

      cols.slice(0, 6).forEach((col, cIdx) => {
        const cx = startX - cIdx * colGap;
        for (let r = 0; r < col.length; r++) {
          ctx.fillText(col[r], cx, startY + r * (fontSize + 4));
        }
      });

      // 左下落款
      ctx.textAlign = "left";
      ctx.font = `400 22px "Noto Serif SC", serif`;
      ctx.fillStyle = paper.sub;
      ctx.fillText(`—— ${author}`, 92, 1068);
      ctx.font = `400 17px "Noto Sans SC", sans-serif`;
      ctx.fillText(`${dateStr} · 芳草年年`, 92, 1102);
    } else if (layout === "monument") {
      // 居中碑铭
      ctx.textAlign = "center";
      ctx.fillStyle = paper.accent;
      ctx.font = `600 18px "Noto Sans SC", sans-serif`;
      ctx.fillText("✦  IN MEMORY OF A FINITE LIFE  ✦", CARD_W / 2, 725);

      ctx.fillStyle = paper.ink;
      const fontSize = text.length > 44 ? 30 : text.length > 24 ? 36 : 42;
      ctx.font = `700 ${fontSize}px "Noto Serif SC", "Songti SC", serif`;
      const lines = wrapText(ctx, text, 700);
      const lineH = fontSize * 1.62;
      const startY = 815 - ((lines.length - 1) * lineH) / 2 + 25;
      lines.slice(0, 5).forEach((ln, idx) => {
        ctx.fillText(ln, CARD_W / 2, startY + idx * lineH);
      });

      // 分割短横线
      ctx.strokeStyle = paper.border;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(CARD_W / 2 - 60, 1020);
      ctx.lineTo(CARD_W / 2 + 60, 1020);
      ctx.stroke();

      ctx.fillStyle = paper.sub;
      ctx.font = `400 23px "Noto Serif SC", serif`;
      ctx.fillText(`— ${author} —`, CARD_W / 2, 1062);
      ctx.font = `400 16px "Noto Sans SC", sans-serif`;
      ctx.fillText(`${dateStr} · 《在生命有限的地方》`, CARD_W / 2, 1098);
    } else {
      // 默认：手账明信片
      ctx.textAlign = "left";
      ctx.fillStyle = paper.accent;
      ctx.font = `600 18px "Noto Sans SC", sans-serif`;
      ctx.fillText("EPITAPH · 我的墓志铭", 88, 724);

      ctx.fillStyle = paper.ink;
      const fontSize = text.length > 44 ? 30 : text.length > 22 ? 36 : 42;
      ctx.font = `600 ${fontSize}px "Noto Serif SC", "Songti SC", serif`;
      const lines = wrapText(ctx, text, 720);
      const lineH = fontSize * 1.6;
      lines.slice(0, 5).forEach((ln, idx) => {
        ctx.fillText(ln, 88, 790 + idx * lineH);
      });

      // 底部展签信息栏
      ctx.strokeStyle = paper.border;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(88, 1032);
      ctx.lineTo(CARD_W - 88, 1032);
      ctx.stroke();

      ctx.fillStyle = paper.sub;
      ctx.font = `500 22px "Noto Serif SC", serif`;
      ctx.fillText(`—— ${author}`, 88, 1078);

      ctx.textAlign = "right";
      ctx.font = `400 17px "Noto Sans SC", sans-serif`;
      ctx.fillText(`${dateStr} · 单元四《芳草年年》`, CARD_W - 88, 1078);
    }
    ctx.restore();
  }

  // ==================== 8 款精致矢量手作贴纸 ====================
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
        ctx.fillStyle = "rgba(255, 206, 98, 0.7)";
        ctx.beginPath();
        ctx.ellipse(-2, 2, 5, 14, 0.1, 0, Math.PI * 2);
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
        // 朱砂方印「芳草年年」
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
        ctx.fillText("芳", 13, -12);
        ctx.fillText("草", 13, 13);
        ctx.fillText("年", -13, -12);
        ctx.fillText("年", -13, 13);
        break;
      case "stamp":
        // 复古邮票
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
        ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
        ctx.lineWidth = 1;
        for (let i = -60; i < 65; i += 16) {
          ctx.beginPath();
          ctx.moveTo(i, -16);
          ctx.lineTo(i + 10, 16);
          ctx.stroke();
        }
        break;
      case "candle":
        // 暖光小烛
        const cg = ctx.createRadialGradient(0, -24, 2, 0, -24, 34);
        cg.addColorStop(0, "rgba(255, 224, 130, 0.85)");
        cg.addColorStop(1, "rgba(255, 160, 40, 0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, -24, 34, 0, Math.PI * 2);
        ctx.fill();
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
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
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

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // 声波化花：将声音频谱/振幅特征转译为独一无二的几何花瓣年轮
  function drawVoiceFlowerOverlay(ctx, box, dna) {
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const bins = Array.isArray(dna.bins) && dna.bins.length > 0 ? dna.bins : [0.4, 0.7, 0.5, 0.9, 0.6, 0.8, 0.4, 0.7, 0.6, 0.5, 0.8, 0.6];
    const energy = dna.energy || 0.6;
    const petals = Math.max(12, Math.min(36, Math.round(14 + (dna.pitch || 0.5) * 20)));

    ctx.save();
    // 柔光光晕底
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 195);
    glow.addColorStop(0, "rgba(255, 226, 150, 0.32)");
    glow.addColorStop(0.6, "rgba(232, 138, 42, 0.12)");
    glow.addColorStop(1, "rgba(232, 138, 42, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 195, 0, Math.PI * 2);
    ctx.fill();

    // 三层声音频谱年轮花瓣
    const rings = [
      { baseR: 58, amp: 88 * energy, color: "rgba(255, 212, 118, 0.82)", width: 2.2 },
      { baseR: 42, amp: 66 * energy, color: "rgba(240, 140, 48, 0.72)", width: 1.8 },
      { baseR: 26, amp: 44 * energy, color: "rgba(255, 245, 220, 0.88)", width: 1.4 },
    ];
    rings.forEach((ring, rIdx) => {
      ctx.beginPath();
      const steps = 120;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const binVal = bins[i % bins.length];
        const wave = Math.sin(a * petals + rIdx * 1.1) * 0.5 + 0.5;
        const r = ring.baseR + ring.amp * (0.35 + 0.65 * binVal) * (0.45 + 0.55 * wave);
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

    // 底部小角标
    ctx.fillStyle = "rgba(255, 246, 226, 0.82)";
    ctx.font = '500 16px "Noto Sans SC", sans-serif';
    ctx.textAlign = "right";
    ctx.fillText(`✦ 声波年轮 · ${petals}瓣声纹花`, box.x + box.w - 20, box.y + box.h - 18);
    ctx.restore();
  }

  function formatToday() {
    const d = new Date();
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
  }

  // 主渲染入口
  function renderCard(canvas, state, options = {}) {
    const ctx = canvas.getContext("2d");
    const rand = mulberry32(state.seed || hashText(state.text || "fangcao"));
    ctx.clearRect(0, 0, CARD_W, CARD_H);

    // 1. 纸张底纹
    const paper = drawPaperBackground(ctx, state.paper || "rice", rand);

    // 2. 美术馆双线细框
    ctx.save();
    ctx.strokeStyle = paper.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, CARD_W - 72, CARD_H - 72);
    ctx.lineWidth = 1;
    ctx.strokeRect(46, 46, CARD_W - 92, CARD_H - 92);
    ctx.restore();

    // 3. 上半幅意象插画
    drawArtFrame(
      ctx,
      { x: 80, y: 82, w: CARD_W - 160, h: 580 },
      state.theme || "marigold",
      state.seed || 202612,
      state.aiImage || null
    );

    // 3.5 可选：声波化花（根据麦克风采样 voiceDNA 叠加独一无二的声音年轮花）
    if (state.voiceDNA) {
      drawVoiceFlowerOverlay(ctx, { x: 80, y: 82, w: CARD_W - 160, h: 580 }, state.voiceDNA);
    }

    // 4. 下半幅文字排版
    drawTypography(ctx, state, paper);

    // 5. 自由拼贴贴纸
    const showSelection = options.showSelection !== false;
    (state.stickers || []).forEach((st) => {
      drawSticker(ctx, st, showSelection && state.selectedStickerId === st.id);
    });
  }

  // 离屏渲染示范卡片为 DataURL（用于初始化记忆墙）
  function renderToDataURL(state) {
    const off = document.createElement("canvas");
    off.width = CARD_W;
    off.height = CARD_H;
    renderCard(off, state, { showSelection: false });
    return off.toDataURL("image/png");
  }

  global.ArtEngine = {
    CARD_W,
    CARD_H,
    detectThemeFromText,
    hashText,
    renderCard,
    renderToDataURL,
    formatToday,
  };
})(window);
