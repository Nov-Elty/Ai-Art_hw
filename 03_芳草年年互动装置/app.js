/**
 * 《芳草年年 · AIGC墓志铭、多字体与涂鸦工坊》主控制器 v2.0
 */
(function () {
  const STORAGE_KEY = "fangcao_memory_wall_v2";
  const AI_CONFIG_KEY = "fangcao_ai_config_v1";

  const INSPIRATION_PROMPTS = [
    "如果只能用一道你最爱的食物来总结你的一生，你会怎么写？",
    "如果 50 年后的朋友路过你的墓碑，你想对他们开一个什么玩笑？",
    "在生命有限的旅程里，哪一个普通的瞬间让你觉得“不虚此行”？",
    "抛开宏大的成就，你最希望被记住的生活细节是什么？",
    "假如死亡只是一场漫长的午睡，你会在门牌上挂什么留言？",
    "如果此刻正有一阵春风吹过，你想对今天的自己说些什么？",
  ];

  const SEED_CARDS = [
    { id: "seed-1", text: "死是一件不必急于求成的事，死是一个必然会降临的节日。", author: "史铁生《我与地坛》", tag: "诗意哲思", theme: "mountain", font: "serif", paper: "rice", layout: "monument", seed: 199101, date: "1991 · 名人文字墙", flowers: 28, note: "以从容豁达的中式哲思回归当下。", stickers: [{ id: "s1", type: "sprout", x: 760, y: 1030, scale: 1.0, rotation: -0.1 }] },
    { id: "seed-2", text: "此地长眠者，声名水上书。", author: "约翰·济慈 (John Keats)", tag: "诗意哲思", theme: "ink", font: "mashan", paper: "moss", layout: "vertical", seed: 182102, date: "1821 · 罗马新教公墓", flowers: 34, note: "浪漫主义诗人临终自拟铭文。", stickers: [{ id: "s2", type: "petal", x: 175, y: 740, scale: 1.0, rotation: 0.4 }] },
    { id: "seed-3", text: "假寐，盖以诱敌。", author: "展厅匿名观众", tag: "幽默烟火", theme: "marigold", font: "mashan", paper: "kraft", layout: "monument", seed: 202602, date: "当代便签墙 · 网友手迹", flowers: 41, note: "用六字文言幽默消解死亡的沉重感。", stickers: [{ id: "s3", type: "seal", x: 750, y: 1050, scale: 0.9, rotation: 0 }] },
    { id: "seed-4", text: "我爱吃炒饭！I ♥ CF", author: "爱吃炒饭的理想主义者", tag: "幽默烟火", theme: "collage", font: "kuaile", paper: "rice", layout: "postcard", seed: 202603, date: "当代便签墙 · 网友手迹", flowers: 53, note: "最真挚的留恋藏在日常烟火气里。", stickers: [{ id: "s4", type: "marigold", x: 760, y: 650, scale: 1.0, rotation: 0.2 }] },
    { id: "seed-5", text: "不折不从，亦慈亦让；星斗其文，赤子其人。", author: "沈从文墓碑（张充和撰）", tag: "诗意哲思", theme: "mountain", font: "serif", paper: "rice", layout: "vertical", seed: 198805, date: "1988 · 凤凰听涛山", flowers: 26, note: "十六字凝练概括其温厚人格与文学星光。", stickers: [] },
    { id: "seed-6", text: "我就知道，如果我活得够久，这种事迟早会发生。", author: "乔治·萧伯纳", tag: "幽默烟火", theme: "collage", font: "longcang", paper: "kraft", layout: "postcard", seed: 195011, date: "1950 · 名人文字墙", flowers: 37, note: "举重若轻的英式自嘲。", stickers: [{ id: "s6", type: "stamp", x: 760, y: 140, scale: 0.95, rotation: 0.12 }] },
    { id: "seed-7", text: "这颗星球曾有一个人类，非常认真地热爱过热腾腾的红薯和傍晚六点的夕阳。", author: "豆瓣匿名网友", tag: "温柔告别", theme: "marigold", font: "xiaowei", paper: "rice", layout: "postcard", seed: 202607, date: "当代便签墙 · 活着写墓志铭", flowers: 49, note: "紧扣“留住具体生活细节”的策展主线。", stickers: [{ id: "s7", type: "candle", x: 140, y: 1030, scale: 1.0, rotation: 0 }] },
    { id: "seed-8", text: "合约到期，地球不续签。", author: "当代打工人", tag: "幽默烟火", theme: "cosmos", font: "kuaile", paper: "night", layout: "monument", seed: 202608, date: "当代便签墙 · 网友手迹", flowers: 32, note: "用松弛的黑色幽默对抗内耗。", stickers: [{ id: "s8", type: "star", x: 760, y: 740, scale: 0.9, rotation: 0 }] },
  ];

  // 独立自由涂鸦画布（与卡片同分辨率 900x1200）
  const doodleCanvas = document.createElement("canvas");
  doodleCanvas.width = ArtEngine.CARD_W;
  doodleCanvas.height = ArtEngine.CARD_H;
  const doodleCtx = doodleCanvas.getContext("2d");

  const state = {
    text: "野火烧不尽，春风吹又生。\n我曾认真爱过这有限的人间。",
    author: "",
    tag: "诗意哲思",
    theme: "marigold",
    manualTheme: false,
    font: "xiaowei",
    manualFont: false,
    fontScale: 1,
    paper: "rice",
    layout: "postcard",
    seed: 20261210,
    aiImage: null,
    blankArtBoard: false,
    doodleCanvas,
    stickers: [
      { id: "init-1", type: "marigold", x: 765, y: 655, scale: 0.95, rotation: 0.12 },
      { id: "init-2", type: "seal", x: 775, y: 1055, scale: 0.85, rotation: 0 },
    ],
    selectedStickerId: null,
    interactionMode: "sticker", // 'sticker' | 'doodle'
    draggingSticker: false,
    dragOffset: { x: 0, y: 0 },
    // 涂鸦画板状态
    doodle: {
      drawing: false,
      brush: "pen", // pen | marker | spray | glow | eraser
      color: "#222623",
      size: 8,
      lastPt: null,
      undoStack: [],
      redoStack: [],
    },
    wallFilter: "all",
    wallCards: [],
    activeModalCardId: null,
  };

  // DOM
  const canvas = document.getElementById("epitaph-canvas");
  const inputEpitaph = document.getElementById("input-epitaph");
  const inputAuthor = document.getElementById("input-author");
  const inputTag = document.getElementById("input-tag");
  const charCurrent = document.getElementById("char-current");
  const autoThemeBadge = document.getElementById("auto-theme-badge");
  const fontRecBadge = document.getElementById("font-rec-badge");
  const vernacularOut = document.getElementById("vernacular-output");
  const promptOut = document.getElementById("prompt-output");
  const promptBanner = document.getElementById("prompt-banner");
  const promptText = document.getElementById("prompt-text");
  const activeStickerControls = document.getElementById("active-sticker-controls");
  const doodleToolbar = document.getElementById("doodle-toolbar");
  const stageModeHint = document.getElementById("stage-mode-hint");
  const aiLoading = document.getElementById("ai-loading");
  const wallGrid = document.getElementById("memory-wall-grid");
  const navWallCount = document.getElementById("nav-wall-count");
  const toastEl = document.getElementById("toast");

  function init() {
    inputEpitaph.value = state.text;
    charCurrent.textContent = String(state.text.length);
    saveDoodleSnapshot(); // 初始空白快照用于 Undo
    updateTranslation();
    updateAIStatusBadge();
    bindEvents();

    // 当高清 AIGC 大图或开源字体加载完成时自动重绘
    ArtEngine.preloadAIGCImages(() => {
      redraw();
      refreshSeedWallImages();
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        redraw();
        loadWallCards();
        renderWall();
      });
    } else {
      loadWallCards();
      renderWall();
    }

    redraw();
    initAmbientPetals();
  }

  function redraw(showSelection = true) {
    ArtEngine.renderCard(canvas, state, {
      showSelection: showSelection && state.interactionMode === "sticker",
    });
    activeStickerControls.classList.toggle(
      "hidden",
      state.interactionMode !== "sticker" || !state.selectedStickerId
    );
  }

  function updateTranslation() {
    const res = ArtEngine.analyzeEpitaph(state.text);
    vernacularOut.textContent = res.vernacular;
    promptOut.value = res.prompt;
    if (!state.manualTheme) {
      state.theme = res.theme;
      autoThemeBadge.textContent = `意象：${res.label}`;
      syncThemeButtons();
    }
    if (!state.manualFont) {
      state.font = res.recommendFont;
      const fMeta = ArtEngine.FONTS[res.recommendFont];
      fontRecBadge.textContent = `已智能推荐：${fMeta ? fMeta.name : "思源宋体"}`;
      syncFontButtons();
    }
  }

  // ==================== 记忆墙存储 ====================
  function loadWallCards() {
    let saved = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (_) {}

    if (Array.isArray(saved) && saved.length > 0) {
      state.wallCards = saved;
    } else {
      state.wallCards = SEED_CARDS.map((item) => ({
        ...item,
        imageData: ArtEngine.renderToDataURL(item),
      }));
      saveWallCards();
    }
    navWallCount.textContent = String(state.wallCards.length);
  }

  function refreshSeedWallImages() {
    if (!state.wallCards.length) return;
    let changed = false;
    state.wallCards.forEach((c) => {
      if (!c.isUserCreated) {
        const seedDef = SEED_CARDS.find((s) => s.id === c.id);
        if (seedDef) {
          c.imageData = ArtEngine.renderToDataURL(seedDef);
          changed = true;
        }
      }
    });
    if (changed) {
      saveWallCards();
      renderWall();
    }
  }

  function saveWallCards() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.wallCards));
    } catch (_) {}
    navWallCount.textContent = String(state.wallCards.length);
  }

  // ==================== 视图切换 ====================
  function switchView(viewName) {
    document.querySelectorAll(".nav-pill").forEach((btn) => {
      const isMatch = btn.dataset.view === viewName;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
    });
    document.querySelectorAll(".view-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `view-${viewName}`);
    });
    document.body.classList.toggle("mode-wall", viewName === "wall");
    document.body.classList.toggle("mode-studio", viewName !== "wall");
    if (viewName === "wall") renderWall();
  }

  // ==================== 事件绑定 ====================
  function bindEvents() {
    document.querySelectorAll(".nav-pill").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });
    document.getElementById("btn-go-create").addEventListener("click", () => switchView("studio"));
    document.getElementById("btn-guide-start").addEventListener("click", () => switchView("studio"));

    inputEpitaph.addEventListener("input", () => {
      state.text = inputEpitaph.value;
      charCurrent.textContent = String(state.text.length);
      state.seed = ArtEngine.hashText(state.text || "fangcao");
      state.aiImage = null;
      updateTranslation();
      redraw();
    });

    inputAuthor.addEventListener("input", () => { state.author = inputAuthor.value; redraw(); });
    inputTag.addEventListener("change", () => { state.tag = inputTag.value; });

    document.querySelectorAll(".chip-btn").forEach((chip) => {
      chip.addEventListener("click", () => {
        state.manualTheme = false;
        state.manualFont = false;
        inputEpitaph.value = chip.dataset.sample;
        inputEpitaph.dispatchEvent(new Event("input"));
      });
    });

    let lastIdx = -1;
    document.getElementById("btn-draw-prompt").addEventListener("click", () => {
      let idx = Math.floor(Math.random() * INSPIRATION_PROMPTS.length);
      if (idx === lastIdx) idx = (idx + 1) % INSPIRATION_PROMPTS.length;
      lastIdx = idx;
      promptText.textContent = INSPIRATION_PROMPTS[idx];
      promptBanner.classList.remove("hidden");
    });

    // 意象主题切换
    document.querySelectorAll(".theme-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.theme = btn.dataset.theme;
        state.manualTheme = true;
        state.aiImage = null;
        state.blankArtBoard = false;
        const p = ArtEngine.AIGC_PRESETS[state.theme];
        if (p) {
          autoThemeBadge.textContent = `已选：${p.label}`;
          vernacularOut.textContent = p.vernacular;
          promptOut.value = p.prompt;
        }
        syncThemeButtons();
        redraw();
      });
    });

    // 切换纯白手绘底板
    const btnBlank = document.getElementById("btn-toggle-blank");
    btnBlank.addEventListener("click", () => {
      state.blankArtBoard = !state.blankArtBoard;
      btnBlank.textContent = state.blankArtBoard ? "🖼 恢复 AIGC 艺术配图" : "✎ 切换纯白手绘底板";
      if (state.blankArtBoard) setInteractionMode("doodle");
      redraw();
    });

    // 开源字体选择
    document.querySelectorAll(".font-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.font = btn.dataset.font;
        state.manualFont = true;
        const fMeta = ArtEngine.FONTS[state.font];
        fontRecBadge.textContent = `当前字体：${fMeta.name}`;
        syncFontButtons();
        redraw();
      });
    });

    const fontSlider = document.getElementById("font-scale-slider");
    const fontSliderVal = document.getElementById("font-scale-val");
    fontSlider.addEventListener("input", () => {
      state.fontScale = parseFloat(fontSlider.value);
      fontSliderVal.textContent = `${Math.round(state.fontScale * 100)}%`;
      redraw();
    });

    // 纸张 & 排版
    document.querySelectorAll("#paper-selector .mini-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.paper = btn.dataset.paper;
        document.querySelectorAll("#paper-selector .mini-pill").forEach((b) => b.classList.toggle("active", b === btn));
        redraw();
      });
    });
    document.querySelectorAll("#layout-selector .mini-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.layout = btn.dataset.layout;
        document.querySelectorAll("#layout-selector .mini-pill").forEach((b) => b.classList.toggle("active", b === btn));
        redraw();
      });
    });

    // 贴纸添加与微调
    document.querySelectorAll(".sticker-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        setInteractionMode("sticker");
        const id = `st-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        state.stickers.push({
          id,
          type: btn.dataset.sticker,
          x: 240 + Math.random() * 420,
          y: 240 + Math.random() * 520,
          scale: 1,
          rotation: (Math.random() - 0.5) * 0.35,
        });
        state.selectedStickerId = id;
        redraw();
      });
    });
    document.getElementById("btn-clear-stickers").addEventListener("click", () => {
      state.stickers = [];
      state.selectedStickerId = null;
      redraw();
    });
    document.getElementById("btn-sticker-smaller").addEventListener("click", () => modifySelectedSticker({ scaleDelta: -0.15 }));
    document.getElementById("btn-sticker-larger").addEventListener("click", () => modifySelectedSticker({ scaleDelta: 0.15 }));
    document.getElementById("btn-sticker-rotate").addEventListener("click", () => modifySelectedSticker({ rotDelta: 0.25 }));
    document.getElementById("btn-sticker-delete").addEventListener("click", () => {
      state.stickers = state.stickers.filter((s) => s.id !== state.selectedStickerId);
      state.selectedStickerId = null;
      redraw();
    });

    // 交互模式切换：贴纸 vs 自由涂鸦画板
    document.getElementById("mode-sticker").addEventListener("click", () => setInteractionMode("sticker"));
    document.getElementById("mode-doodle").addEventListener("click", () => setInteractionMode("doodle"));

    // 涂鸦工具栏事件
    document.querySelectorAll(".brush-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.doodle.brush = btn.dataset.brush;
        document.querySelectorAll(".brush-btn").forEach((b) => b.classList.toggle("active", b === btn));
      });
    });
    document.querySelectorAll(".color-dot").forEach((dot) => {
      dot.addEventListener("click", () => {
        state.doodle.color = dot.dataset.color;
        if (state.doodle.brush === "eraser") selectBrush("pen");
        document.querySelectorAll(".color-dot").forEach((d) => d.classList.toggle("active", d === dot));
      });
    });
    document.getElementById("doodle-custom-color").addEventListener("input", (e) => {
      state.doodle.color = e.target.value;
      if (state.doodle.brush === "eraser") selectBrush("pen");
      document.querySelectorAll(".color-dot").forEach((d) => d.classList.remove("active"));
    });
    const sizeSlider = document.getElementById("doodle-size");
    const sizeVal = document.getElementById("doodle-size-val");
    sizeSlider.addEventListener("input", () => {
      state.doodle.size = parseInt(sizeSlider.value, 10);
      sizeVal.textContent = `${state.doodle.size}px`;
    });

    document.getElementById("btn-doodle-undo").addEventListener("click", undoDoodle);
    document.getElementById("btn-doodle-redo").addEventListener("click", redoDoodle);
    document.getElementById("btn-doodle-clear").addEventListener("click", () => {
      doodleCtx.clearRect(0, 0, ArtEngine.CARD_W, ArtEngine.CARD_H);
      saveDoodleSnapshot();
      redraw();
      showToast("已清空涂鸦画板");
    });

    // Canvas 统一指针事件（按模式分发给贴纸拖拽或自由涂鸦）
    bindCanvasPointerEvents();

    // 发布与保存
    document.getElementById("btn-publish").addEventListener("click", publishToWall);
    document.getElementById("btn-download").addEventListener("click", () => {
      redraw(false);
      const url = canvas.toDataURL("image/png");
      redraw(true);
      triggerDownload(url, `芳草年年_我的墓志铭_${Date.now()}.png`);
      showToast("高清纪念卡已保存");
    });

    // 记忆墙与弹窗
    document.querySelectorAll(".filter-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        state.wallFilter = pill.dataset.filter;
        document.querySelectorAll(".filter-pill").forEach((p) => p.classList.toggle("active", p === pill));
        renderWall();
      });
    });
    const exitBtn = document.getElementById("btn-exit-projection");
    document.getElementById("btn-fullscreen-wall").addEventListener("click", () => {
      document.body.classList.add("projection-fullscreen");
      exitBtn.classList.remove("hidden");
      if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    });
    const exitProj = () => {
      document.body.classList.remove("projection-fullscreen");
      exitBtn.classList.add("hidden");
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    };
    exitBtn.addEventListener("click", exitProj);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { exitProj(); closeCardModal(); closeAIModal(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && state.interactionMode === "doodle") {
        e.preventDefault();
        undoDoodle();
      }
    });

    document.getElementById("btn-close-card-modal").addEventListener("click", closeCardModal);
    document.getElementById("card-modal").addEventListener("click", (e) => { if (e.target.id === "card-modal") closeCardModal(); });
    document.getElementById("btn-give-flower").addEventListener("click", () => {
      const card = state.wallCards.find((c) => c.id === state.activeModalCardId);
      if (!card) return;
      card.flowers = (card.flowers || 0) + 1;
      document.getElementById("modal-flower-count").textContent = String(card.flowers);
      saveWallCards();
      renderWall();
      showToast("🌼 已献上一朵万寿菊");
    });
    document.getElementById("btn-modal-download").addEventListener("click", () => {
      const card = state.wallCards.find((c) => c.id === state.activeModalCardId);
      if (card && card.imageData) triggerDownload(card.imageData, `芳草年年_${card.author}.png`);
    });

    // AI API 弹窗
    document.getElementById("btn-ai-config").addEventListener("click", openAIModal);
    document.getElementById("btn-close-ai-modal").addEventListener("click", closeAIModal);
    document.getElementById("ai-modal").addEventListener("click", (e) => { if (e.target.id === "ai-modal") closeAIModal(); });
    document.getElementById("btn-save-ai").addEventListener("click", saveAIConfig);
    document.getElementById("btn-clear-ai").addEventListener("click", () => {
      localStorage.removeItem(AI_CONFIG_KEY);
      updateAIStatusBadge();
      closeAIModal();
      showToast("已切换为内置零费用 AIGC 画库");
    });
    document.getElementById("btn-ai-generate").addEventListener("click", runAIGeneration);
  }

  function setInteractionMode(mode) {
    state.interactionMode = mode;
    document.getElementById("mode-sticker").classList.toggle("active", mode === "sticker");
    document.getElementById("mode-doodle").classList.toggle("active", mode === "doodle");
    doodleToolbar.classList.toggle("hidden", mode !== "doodle");
    canvas.style.cursor = mode === "doodle" ? "crosshair" : "default";
    stageModeHint.textContent = mode === "doodle"
      ? "当前：自由涂鸦画板（支持钢笔/水彩/喷枪/荧光/橡皮擦，Ctrl+Z 撤销）"
      : "当前：贴纸拼贴模式（可拖拽贴纸、双击删除）";
    redraw();
  }

  function selectBrush(name) {
    state.doodle.brush = name;
    document.querySelectorAll(".brush-btn").forEach((b) => b.classList.toggle("active", b.dataset.brush === name));
  }

  function syncThemeButtons() {
    document.querySelectorAll(".theme-btn").forEach((b) => b.classList.toggle("active", b.dataset.theme === state.theme));
  }

  function syncFontButtons() {
    document.querySelectorAll(".font-card").forEach((b) => b.classList.toggle("active", b.dataset.font === state.font));
  }

  function modifySelectedSticker({ scaleDelta = 0, rotDelta = 0 }) {
    const st = state.stickers.find((s) => s.id === state.selectedStickerId);
    if (!st) return;
    st.scale = Math.max(0.45, Math.min(2.2, (st.scale || 1) + scaleDelta));
    st.rotation = (st.rotation || 0) + rotDelta;
    redraw();
  }

  // ==================== 全功能涂鸦画板 + 贴纸拖拽指针引擎 ====================
  function getCanvasCoords(evt) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((evt.clientX - rect.left) / rect.width) * ArtEngine.CARD_W,
      y: ((evt.clientY - rect.top) / rect.height) * ArtEngine.CARD_H,
    };
  }

  function hitTestSticker(x, y) {
    for (let i = state.stickers.length - 1; i >= 0; i--) {
      const st = state.stickers[i];
      if (Math.hypot(x - st.x, y - st.y) <= 56 * (st.scale || 1)) return st;
    }
    return null;
  }

  function drawDoodleSegment(from, to) {
    const { brush, color, size } = state.doodle;
    doodleCtx.save();
    if (brush === "eraser") {
      doodleCtx.globalCompositeOperation = "destination-out";
      doodleCtx.lineWidth = size * 2.2;
      doodleCtx.lineCap = "round";
      doodleCtx.lineJoin = "round";
      doodleCtx.beginPath();
      doodleCtx.moveTo(from.x, from.y);
      doodleCtx.lineTo(to.x, to.y);
      doodleCtx.stroke();
    } else if (brush === "spray") {
      doodleCtx.fillStyle = color;
      const dots = Math.max(12, size * 2);
      const radius = size * 2.4;
      for (let i = 0; i < dots; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * radius;
        doodleCtx.globalAlpha = 0.25 + Math.random() * 0.55;
        doodleCtx.beginPath();
        doodleCtx.arc(to.x + Math.cos(a) * r, to.y + Math.sin(a) * r, 1.2 + Math.random() * 2.2, 0, Math.PI * 2);
        doodleCtx.fill();
      }
    } else if (brush === "marker") {
      doodleCtx.globalAlpha = 0.28;
      doodleCtx.strokeStyle = color;
      doodleCtx.lineWidth = size * 2.2;
      doodleCtx.lineCap = "round";
      doodleCtx.lineJoin = "round";
      doodleCtx.beginPath();
      doodleCtx.moveTo(from.x, from.y);
      doodleCtx.lineTo(to.x, to.y);
      doodleCtx.stroke();
    } else if (brush === "glow") {
      doodleCtx.strokeStyle = color;
      doodleCtx.shadowColor = color;
      doodleCtx.shadowBlur = size * 2.2;
      doodleCtx.lineWidth = size;
      doodleCtx.lineCap = "round";
      doodleCtx.lineJoin = "round";
      doodleCtx.beginPath();
      doodleCtx.moveTo(from.x, from.y);
      doodleCtx.lineTo(to.x, to.y);
      doodleCtx.stroke();
    } else {
      // 默认钢笔
      doodleCtx.strokeStyle = color;
      doodleCtx.lineWidth = size;
      doodleCtx.lineCap = "round";
      doodleCtx.lineJoin = "round";
      doodleCtx.beginPath();
      doodleCtx.moveTo(from.x, from.y);
      doodleCtx.lineTo(to.x, to.y);
      doodleCtx.stroke();
    }
    doodleCtx.restore();
  }

  function saveDoodleSnapshot() {
    const snap = doodleCtx.getImageData(0, 0, ArtEngine.CARD_W, ArtEngine.CARD_H);
    state.doodle.undoStack.push(snap);
    if (state.doodle.undoStack.length > 25) state.doodle.undoStack.shift();
    state.doodle.redoStack = [];
  }

  function undoDoodle() {
    if (state.doodle.undoStack.length <= 1) { showToast("没有可撤销的笔触了"); return; }
    const current = state.doodle.undoStack.pop();
    state.doodle.redoStack.push(current);
    const prev = state.doodle.undoStack[state.doodle.undoStack.length - 1];
    doodleCtx.putImageData(prev, 0, 0);
    redraw();
  }

  function redoDoodle() {
    if (state.doodle.redoStack.length === 0) { showToast("没有可重做的笔触"); return; }
    const next = state.doodle.redoStack.pop();
    state.doodle.undoStack.push(next);
    doodleCtx.putImageData(next, 0, 0);
    redraw();
  }

  function bindCanvasPointerEvents() {
    canvas.addEventListener("pointerdown", (e) => {
      const pt = getCanvasCoords(e);
      if (state.interactionMode === "doodle") {
        state.doodle.drawing = true;
        state.doodle.lastPt = pt;
        canvas.setPointerCapture(e.pointerId);
        drawDoodleSegment(pt, { x: pt.x + 0.1, y: pt.y + 0.1 });
        redraw();
        return;
      }
      const hit = hitTestSticker(pt.x, pt.y);
      if (hit) {
        state.selectedStickerId = hit.id;
        state.draggingSticker = true;
        state.dragOffset = { x: pt.x - hit.x, y: pt.y - hit.y };
        state.stickers = state.stickers.filter((s) => s.id !== hit.id).concat(hit);
        canvas.setPointerCapture(e.pointerId);
        canvas.style.cursor = "grabbing";
      } else {
        state.selectedStickerId = null;
      }
      redraw();
    });

    canvas.addEventListener("pointermove", (e) => {
      const pt = getCanvasCoords(e);
      if (state.interactionMode === "doodle") {
        if (state.doodle.drawing && state.doodle.lastPt) {
          drawDoodleSegment(state.doodle.lastPt, pt);
          state.doodle.lastPt = pt;
          redraw();
        }
        return;
      }
      if (state.draggingSticker && state.selectedStickerId) {
        const st = state.stickers.find((s) => s.id === state.selectedStickerId);
        if (st) {
          st.x = Math.max(40, Math.min(ArtEngine.CARD_W - 40, pt.x - state.dragOffset.x));
          st.y = Math.max(40, Math.min(ArtEngine.CARD_H - 40, pt.y - state.dragOffset.y));
          redraw();
        }
      } else {
        canvas.style.cursor = hitTestSticker(pt.x, pt.y) ? "grab" : "default";
      }
    });

    const endPointer = () => {
      if (state.interactionMode === "doodle" && state.doodle.drawing) {
        state.doodle.drawing = false;
        state.doodle.lastPt = null;
        saveDoodleSnapshot();
      }
      if (state.draggingSticker) {
        state.draggingSticker = false;
        canvas.style.cursor = "default";
      }
    };
    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", endPointer);

    canvas.addEventListener("dblclick", (e) => {
      if (state.interactionMode !== "sticker") return;
      const pt = getCanvasCoords(e);
      const hit = hitTestSticker(pt.x, pt.y);
      if (hit) {
        state.stickers = state.stickers.filter((s) => s.id !== hit.id);
        state.selectedStickerId = null;
        redraw();
        showToast("已移除贴纸");
      }
    });
  }

  // ==================== 发布与记忆墙渲染 ====================
  function publishToWall() {
    const cleanText = state.text.trim();
    if (!cleanText) { showToast("请先写下一句墓志铭"); inputEpitaph.focus(); return; }
    redraw(false);
    const imageData = canvas.toDataURL("image/png");
    redraw(true);
    const fMeta = ArtEngine.FONTS[state.font] || ArtEngine.FONTS.serif;
    const newCard = {
      id: `user-${Date.now()}`,
      text: cleanText,
      author: state.author.trim() || "一位路过的生者",
      tag: state.tag || "观众共创",
      isUserCreated: true,
      date: `${ArtEngine.formatToday()} · 观众共创`,
      flowers: 1,
      note: `使用「${fMeta.name}」与 AIGC 意象配图创作，含现场手作拼贴与涂鸦。`,
      imageData,
      isNew: true,
    };
    state.wallCards.unshift(newCard);
    saveWallCards();
    // 同步一份到 3D 展厅共享存储键，切到 3D 展厅立刻可见！
    try { localStorage.setItem("fangcao_memory_wall_v1", JSON.stringify(state.wallCards)); } catch (_) {}
    state.wallFilter = "all";
    document.querySelectorAll(".filter-pill").forEach((p) => p.classList.toggle("active", p.dataset.filter === "all"));
    switchView("wall");
    showToast("🌼 你的芳草已种下，点亮在记忆墙最前方（并同步至 3D 展厅）");
  }

  function renderWall() {
    const list = state.wallCards.filter((card) => {
      if (state.wallFilter === "all") return true;
      if (state.wallFilter === "观众共创") return card.isUserCreated || (card.date && card.date.includes("观众共创"));
      return card.tag === state.wallFilter;
    });
    wallGrid.innerHTML = "";
    list.forEach((card) => {
      const el = document.createElement("article");
      el.className = `wall-card${card.isNew ? " is-new" : ""}`;
      el.innerHTML = `
        <img class="wall-card-thumb" src="${card.imageData}" alt="墓志铭卡片" loading="lazy" />
        <div class="wall-card-foot">
          <span class="wall-card-author">${escapeHtml(card.author)}</span>
          <span class="wall-card-tag">${escapeHtml(card.tag)}</span>
          <span class="wall-card-flowers">🌼 ${card.flowers || 0}</span>
        </div>
      `;
      el.addEventListener("click", () => openCardModal(card.id));
      wallGrid.appendChild(el);
      if (card.isNew) delete card.isNew;
    });
  }

  function openCardModal(cardId) {
    const card = state.wallCards.find((c) => c.id === cardId);
    if (!card) return;
    state.activeModalCardId = cardId;
    document.getElementById("modal-card-img").src = card.imageData;
    document.getElementById("modal-card-tag").textContent = card.tag;
    document.getElementById("modal-card-text").textContent = `“${card.text}”`;
    document.getElementById("modal-card-author").textContent = `—— ${card.author}`;
    document.getElementById("modal-card-date").textContent = card.date || "";
    document.getElementById("modal-card-note").textContent = card.note || "";
    document.getElementById("modal-flower-count").textContent = String(card.flowers || 0);
    document.getElementById("card-modal").classList.remove("hidden");
  }

  function closeCardModal() { document.getElementById("card-modal").classList.add("hidden"); }

  // ==================== 外部文生图 API（预留接口） ====================
  function getAIConfig() { try { return JSON.parse(localStorage.getItem(AI_CONFIG_KEY) || "null"); } catch { return null; } }
  function updateAIStatusBadge() {
    const cfg = getAIConfig();
    document.getElementById("ai-status-label").textContent = cfg && cfg.apiKey ? "API 已接入" : "API 接口";
  }
  function openAIModal() {
    const cfg = getAIConfig() || {};
    document.getElementById("ai-endpoint").value = cfg.endpoint || "https://api.openai.com/v1/images/generations";
    document.getElementById("ai-model").value = cfg.model || "dall-e-3";
    document.getElementById("ai-key").value = cfg.apiKey || "";
    document.getElementById("ai-modal").classList.remove("hidden");
  }
  function closeAIModal() { document.getElementById("ai-modal").classList.add("hidden"); }
  function saveAIConfig() {
    const endpoint = document.getElementById("ai-endpoint").value.trim();
    const model = document.getElementById("ai-model").value.trim();
    const apiKey = document.getElementById("ai-key").value.trim();
    if (!endpoint || !apiKey) { showToast("请填写完整接口地址与 API Key"); return; }
    localStorage.setItem(AI_CONFIG_KEY, JSON.stringify({ endpoint, model: model || "dall-e-3", apiKey }));
    updateAIStatusBadge();
    closeAIModal();
    showToast("外部文生图 API 已保存");
  }

  async function runAIGeneration() {
    const cfg = getAIConfig();
    if (!cfg || !cfg.apiKey) {
      openAIModal();
      showToast("未配置外部 API Key，当前已默认使用内置零费用高清 AIGC 画库");
      return;
    }
    const prompt = promptOut.value.trim() || ArtEngine.analyzeEpitaph(state.text).prompt;
    aiLoading.classList.remove("hidden");
    try {
      const resp = await fetch(cfg.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${cfg.apiKey}` },
        body: JSON.stringify({ model: cfg.model || "dall-e-3", prompt, n: 1, size: "1024x1024", response_format: "b64_json" }),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const first = data.data && data.data[0];
      const src = first && first.b64_json ? `data:image/png;base64,${first.b64_json}` : first && first.url;
      if (!src) throw new Error("未返回图像");
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        state.aiImage = img;
        state.blankArtBoard = false;
        redraw();
        aiLoading.classList.add("hidden");
        showToast("✦ 外部 API 实时生图成功");
      };
      img.onerror = () => { aiLoading.classList.add("hidden"); showToast("图像加载受限，保留内置 AIGC 画作"); };
      img.src = src;
    } catch (err) {
      aiLoading.classList.add("hidden");
      showToast(`API 调用失败（${err.message}），已保留内置 AIGC 画库`);
    }
  }

  // ==================== p5.js 飘落万寿菊背景 ====================
  function initAmbientPetals() {
    const container = document.getElementById("ambient-bg");
    if (typeof window.p5 === "function") {
      new window.p5((p) => {
        const petals = [];
        p.setup = () => {
          p.createCanvas(p.windowWidth, p.windowHeight);
          for (let i = 0; i < 22; i++) petals.push(mkPetal(p, true));
        };
        p.windowResized = () => p.resizeCanvas(p.windowWidth, p.windowHeight);
        p.draw = () => {
          p.clear();
          const isWall = document.body.classList.contains("mode-wall");
          petals.forEach((pt) => {
            pt.y += pt.vy;
            pt.x += pt.vx + Math.sin(p.frameCount * 0.015 + pt.phase) * 0.45;
            pt.rot += pt.vrot;
            if (pt.y > p.height + 30) Object.assign(pt, mkPetal(p, false));
            p.push(); p.translate(pt.x, pt.y); p.rotate(pt.rot); p.noStroke();
            p.fill(isWall ? 244 : 224, isWall ? 178 : 123, isWall ? 71 : 34, isWall ? pt.alpha * 1.4 : pt.alpha);
            p.ellipse(0, 0, pt.size, pt.size * 0.52);
            p.pop();
          });
        };
      }, container);
    }
  }

  function mkPetal(p, randomY) {
    return { x: p.random(p.windowWidth), y: randomY ? p.random(p.windowHeight) : -20, size: p.random(6, 12), vx: p.random(-0.25, 0.35), vy: p.random(0.35, 0.85), rot: p.random(p.TWO_PI), vrot: p.random(-0.02, 0.02), phase: p.random(p.TWO_PI), alpha: p.random(28, 66) };
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2800);
  }
  function triggerDownload(url, name) { const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  function escapeHtml(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
