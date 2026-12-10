/**
 * 《芳草年年 · 我的墓志铭》交互主控制器
 */
(function () {
  const STORAGE_KEY = "fangcao_memory_wall_v1";
  const AI_CONFIG_KEY = "fangcao_ai_config_v1";

  const INSPIRATION_PROMPTS = [
    "如果只能用一道你最爱的食物来总结你的一生，你会怎么写？",
    "如果 50 年后的朋友路过你的墓碑，你想对他们开一个什么玩笑？",
    "在生命有限的旅程里，哪一个普通的瞬间让你觉得“不虚此行”？",
    "如果可以把你最喜欢的一个季节永远留在碑文里，它会是什么模样？",
    "用一句话告诉未来的陌生人，你曾经如何热烈地爱过这个世界。",
    "假如死亡只是一场漫长的午睡，你会在门牌上挂什么留言？",
    "抛开所有宏大的成就，你最希望被亲友记住的性格小细节是什么？",
    "如果此刻正有一阵春风吹过，你想对今天的自己说些什么？",
  ];

  // 预置记忆墙示范卡片（涵盖单元四策展精选：文学经典 + 附件二真实网友手写案例）
  const SEED_CARDS = [
    {
      id: "seed-1",
      text: "死是一件不必急于求成的事，死是一个必然会降临的节日。",
      author: "史铁生《我与地坛》",
      tag: "诗意哲思",
      theme: "mountain",
      paper: "rice",
      layout: "monument",
      seed: 199101,
      date: "1991 · 文学选段",
      flowers: 28,
      note: "单元四第二幕文学参考展品：以豁达平静的中国式哲思，把死亡转化为从容面对当下的力量。",
      stickers: [
        { id: "s1", type: "sprout", x: 760, y: 1030, scale: 1.1, rotation: -0.15 },
        { id: "s2", type: "seal", x: 145, y: 1045, scale: 0.9, rotation: 0 },
      ],
    },
    {
      id: "seed-2",
      text: "假寐，盖以诱敌。",
      author: "展厅匿名观众",
      tag: "幽默烟火",
      theme: "collage",
      paper: "kraft",
      layout: "monument",
      seed: 202602,
      date: "参考案例 · 网友手迹",
      flowers: 41,
      note: "源自小红书与线下死亡主题展观众真实创作：用一句经典的文言幽默消解死亡的沉重感。",
      stickers: [
        { id: "s3", type: "tape", x: 170, y: 92, scale: 1, rotation: -0.32 },
        { id: "s4", type: "seal", x: 750, y: 1050, scale: 0.95, rotation: 0.06 },
      ],
    },
    {
      id: "seed-3",
      text: "我爱吃炒饭！I ♥ CF",
      author: "爱吃炒饭的理想主义者",
      tag: "幽默烟火",
      theme: "collage",
      paper: "rice",
      layout: "postcard",
      seed: 202603,
      date: "参考案例 · 网友手迹",
      flowers: 53,
      note: "源自调研收集的真实手写墓志铭：在面对终极问题时，对一碗热腾腾炒饭的热爱同样真挚动人。",
      stickers: [
        { id: "s5", type: "marigold", x: 760, y: 650, scale: 1.0, rotation: 0.2 },
        { id: "s6", type: "star", x: 140, y: 660, scale: 0.85, rotation: 0.1 },
      ],
    },
    {
      id: "seed-4",
      text: "此地长眠者，声名水上书。",
      author: "约翰·济慈 (John Keats)",
      tag: "诗意哲思",
      theme: "ink",
      paper: "moss",
      layout: "vertical",
      seed: 182102,
      date: "1821 · 罗马新教公墓",
      flowers: 34,
      note: "英国浪漫主义诗人济慈临终前亲自拟定的墓志铭，原句为“Here lies One Whose Name was writ in Water”。",
      stickers: [
        { id: "s7", type: "petal", x: 175, y: 740, scale: 1.0, rotation: 0.4 },
      ],
    },
    {
      id: "seed-5",
      text: "死亡从不是终点，同样也蕴含着新生的希望。冰冷的严寒孕育着生命，雪白的冬天画满着希望。",
      author: "展厅匿名观众",
      tag: "温柔告别",
      theme: "marigold",
      paper: "rice",
      layout: "postcard",
      seed: 202605,
      date: "参考案例 · 网友手迹",
      flowers: 24,
      note: "呼应单元四《芳草年年》与亡灵节的循环生命观——在终结处看见新生。",
      stickers: [
        { id: "s8", type: "marigold", x: 775, y: 120, scale: 0.95, rotation: 0 },
        { id: "s9", type: "sprout", x: 760, y: 970, scale: 1.0, rotation: 0.15 },
      ],
    },
    {
      id: "seed-6",
      text: "我就知道，如果我活得够久，这种事迟早会发生。",
      author: "乔治·萧伯纳",
      tag: "幽默烟火",
      theme: "collage",
      paper: "kraft",
      layout: "postcard",
      seed: 195011,
      date: "1950 · 名人墓志铭",
      flowers: 37,
      note: "爱尔兰剧作家萧伯纳的经典自嘲式墓志铭，以机智坦然接纳生命的必然终点。",
      stickers: [
        { id: "s10", type: "stamp", x: 760, y: 140, scale: 0.95, rotation: 0.12 },
      ],
    },
    {
      id: "seed-7",
      text: "在隆冬，我终于知道，我身上有一个不可战胜的夏天。",
      author: "阿尔贝·加缪",
      tag: "热烈当下",
      theme: "marigold",
      paper: "night",
      layout: "monument",
      seed: 195407,
      date: "1954 ·《重返蒂帕萨》",
      flowers: 46,
      note: "文学对有限生命的回应：正因为冬天与终点存在，内心的夏天才愈发珍贵。",
      stickers: [
        { id: "s11", type: "candle", x: 140, y: 1030, scale: 1.0, rotation: 0 },
        { id: "s12", type: "star", x: 760, y: 740, scale: 0.9, rotation: 0 },
      ],
    },
    {
      id: "seed-8",
      text: "我与春风皆过客，你携秋水揽星河。祝你此后每一天，都自在如风。",
      author: "林间拾花人",
      tag: "温柔告别",
      theme: "cosmos",
      paper: "night",
      layout: "postcard",
      seed: 202608,
      date: "2026.12 · 观众共创",
      flowers: 19,
      note: "留给生者的温柔祝福，让怀念化作星光。",
      stickers: [
        { id: "s13", type: "star", x: 760, y: 130, scale: 1.0, rotation: 0.2 },
        { id: "s14", type: "petal", x: 740, y: 980, scale: 0.95, rotation: -0.4 },
      ],
    },
  ];

  // ==================== 状态管理 ====================
  const state = {
    text: "野火烧不尽，春风吹又生。\n我曾认真爱过这有限的人间。",
    author: "",
    tag: "诗意哲思",
    theme: "marigold",
    manualTheme: false,
    paper: "rice",
    layout: "postcard",
    seed: 20261210,
    aiImage: null,
    stickers: [
      { id: "init-1", type: "marigold", x: 765, y: 655, scale: 0.95, rotation: 0.12 },
      { id: "init-2", type: "seal", x: 775, y: 1055, scale: 0.85, rotation: 0 },
    ],
    selectedStickerId: null,
    dragging: false,
    dragOffset: { x: 0, y: 0 },
    wallFilter: "all",
    wallCards: [],
    activeModalCardId: null,
  };

  // ==================== DOM 引用 ====================
  const canvas = document.getElementById("epitaph-canvas");
  const inputEpitaph = document.getElementById("input-epitaph");
  const inputAuthor = document.getElementById("input-author");
  const inputTag = document.getElementById("input-tag");
  const charCurrent = document.getElementById("char-current");
  const autoThemeBadge = document.getElementById("auto-theme-badge");
  const promptBanner = document.getElementById("prompt-banner");
  const promptText = document.getElementById("prompt-text");
  const activeStickerControls = document.getElementById("active-sticker-controls");
  const aiLoading = document.getElementById("ai-loading");
  const wallGrid = document.getElementById("memory-wall-grid");
  const navWallCount = document.getElementById("nav-wall-count");
  const toastEl = document.getElementById("toast");

  // ==================== 初始化 ====================
  function init() {
    inputEpitaph.value = state.text;
    charCurrent.textContent = String(state.text.length);
    loadWallCards();
    updateAIStatusBadge();
    bindEvents();
    redraw();
    renderWall();
    initAmbientPetals();
  }

  function redraw(showSelection = true) {
    ArtEngine.renderCard(canvas, state, { showSelection });
    activeStickerControls.classList.toggle("hidden", !state.selectedStickerId);
  }

  // ==================== 本地记忆墙数据 ====================
  function loadWallCards() {
    let saved = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (e) {
      saved = [];
    }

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

  function saveWallCards() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.wallCards));
    } catch (e) {
      // 若超出 localStorage 体积，保留最近 20 张
      if (state.wallCards.length > 12) {
        state.wallCards = state.wallCards.slice(0, 12);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state.wallCards));
        } catch (_) {}
      }
    }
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
    if (viewName === "wall") {
      renderWall();
    }
  }

  // ==================== 事件绑定 ====================
  function bindEvents() {
    // 顶部视图切换
    document.querySelectorAll(".nav-pill").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    document.getElementById("btn-go-create").addEventListener("click", () => switchView("studio"));
    document.getElementById("btn-guide-start").addEventListener("click", () => switchView("studio"));

    // 文本输入与智能意象匹配
    inputEpitaph.addEventListener("input", () => {
      state.text = inputEpitaph.value;
      charCurrent.textContent = String(state.text.length);
      state.seed = ArtEngine.hashText(state.text || "fangcao");
      state.aiImage = null;

      if (!state.manualTheme) {
        const detected = ArtEngine.detectThemeFromText(state.text);
        state.theme = detected.theme;
        autoThemeBadge.textContent = `已智能匹配：${detected.label}`;
        syncThemeButtons();
      }
      redraw();
    });

    inputAuthor.addEventListener("input", () => {
      state.author = inputAuthor.value;
      redraw();
    });

    inputTag.addEventListener("change", () => {
      state.tag = inputTag.value;
    });

    // 示例快捷填入
    document.querySelectorAll(".chip-btn").forEach((chip) => {
      chip.addEventListener("click", () => {
        state.manualTheme = false;
        inputEpitaph.value = chip.dataset.sample;
        inputEpitaph.dispatchEvent(new Event("input"));
      });
    });

    // 灵感抽签
    let lastPromptIdx = -1;
    document.getElementById("btn-draw-prompt").addEventListener("click", () => {
      let idx = Math.floor(Math.random() * INSPIRATION_PROMPTS.length);
      if (idx === lastPromptIdx) idx = (idx + 1) % INSPIRATION_PROMPTS.length;
      lastPromptIdx = idx;
      promptText.textContent = INSPIRATION_PROMPTS[idx];
      promptBanner.classList.remove("hidden");
    });

    // 意象主题手动切换
    document.querySelectorAll(".theme-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.theme = btn.dataset.theme;
        state.manualTheme = true;
        state.aiImage = null;
        autoThemeBadge.textContent = "已手动选定意象";
        syncThemeButtons();
        redraw();
      });
    });

    // 重新生成构图
    document.getElementById("btn-regenerate").addEventListener("click", () => {
      state.seed = (state.seed + Math.floor(Math.random() * 99991) + 7) >>> 0;
      state.aiImage = null;
      redraw();
      showToast("已重新生成意象构图");
    });

    // 纸张肌理
    document.querySelectorAll("#paper-selector .mini-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.paper = btn.dataset.paper;
        document.querySelectorAll("#paper-selector .mini-pill").forEach((b) =>
          b.classList.toggle("active", b === btn)
        );
        redraw();
      });
    });

    // 排版样式
    document.querySelectorAll("#layout-selector .mini-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.layout = btn.dataset.layout;
        document.querySelectorAll("#layout-selector .mini-pill").forEach((b) =>
          b.classList.toggle("active", b === btn)
        );
        redraw();
      });
    });

    // 添加贴纸
    document.querySelectorAll(".sticker-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = `st-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const newSt = {
          id,
          type: btn.dataset.sticker,
          x: 240 + Math.random() * 420,
          y: 260 + Math.random() * 520,
          scale: 1,
          rotation: (Math.random() - 0.5) * 0.35,
        };
        state.stickers.push(newSt);
        state.selectedStickerId = id;
        redraw();
      });
    });

    document.getElementById("btn-clear-stickers").addEventListener("click", () => {
      state.stickers = [];
      state.selectedStickerId = null;
      redraw();
    });

    // 选中贴纸微调工具
    document.getElementById("btn-sticker-smaller").addEventListener("click", () => modifySelectedSticker({ scaleDelta: -0.15 }));
    document.getElementById("btn-sticker-larger").addEventListener("click", () => modifySelectedSticker({ scaleDelta: 0.15 }));
    document.getElementById("btn-sticker-rotate").addEventListener("click", () => modifySelectedSticker({ rotDelta: 0.25 }));
    document.getElementById("btn-sticker-delete").addEventListener("click", () => {
      state.stickers = state.stickers.filter((s) => s.id !== state.selectedStickerId);
      state.selectedStickerId = null;
      redraw();
    });

    // Canvas 拖拽与双击删除贴纸
    bindCanvasDragEvents();

    // 发布上墙
    document.getElementById("btn-publish").addEventListener("click", publishToWall);

    // 下载 PNG
    document.getElementById("btn-download").addEventListener("click", () => {
      redraw(false);
      const url = canvas.toDataURL("image/png");
      redraw(true);
      triggerDownload(url, `芳草年年_我的墓志铭_${Date.now()}.png`);
      showToast("高清纪念卡已保存");
    });

    // 记忆墙筛选
    document.querySelectorAll(".filter-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        state.wallFilter = pill.dataset.filter;
        document.querySelectorAll(".filter-pill").forEach((p) => p.classList.toggle("active", p === pill));
        renderWall();
      });
    });

    // 沉浸投影模式
    const exitBtn = document.getElementById("btn-exit-projection");
    document.getElementById("btn-fullscreen-wall").addEventListener("click", () => {
      document.body.classList.add("projection-fullscreen");
      exitBtn.classList.remove("hidden");
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    });
    const exitProjection = () => {
      document.body.classList.remove("projection-fullscreen");
      exitBtn.classList.add("hidden");
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };
    exitBtn.addEventListener("click", exitProjection);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        exitProjection();
        closeCardModal();
        closeAIModal();
      }
    });

    // 卡片详情弹窗
    document.getElementById("btn-close-card-modal").addEventListener("click", closeCardModal);
    document.getElementById("card-modal").addEventListener("click", (e) => {
      if (e.target.id === "card-modal") closeCardModal();
    });
    document.getElementById("btn-give-flower").addEventListener("click", () => {
      const card = state.wallCards.find((c) => c.id === state.activeModalCardId);
      if (!card) return;
      card.flowers = (card.flowers || 0) + 1;
      document.getElementById("modal-flower-count").textContent = String(card.flowers);
      saveWallCards();
      renderWall();
      showToast("🌼 已献上一朵万寿菊，愿记忆长青");
    });
    document.getElementById("btn-modal-download").addEventListener("click", () => {
      const card = state.wallCards.find((c) => c.id === state.activeModalCardId);
      if (card && card.imageData) {
        triggerDownload(card.imageData, `芳草年年_${card.author || "纪念卡"}.png`);
      }
    });

    // AI 文生图配置与调用
    document.getElementById("btn-ai-config").addEventListener("click", openAIModal);
    document.getElementById("btn-close-ai-modal").addEventListener("click", closeAIModal);
    document.getElementById("ai-modal").addEventListener("click", (e) => {
      if (e.target.id === "ai-modal") closeAIModal();
    });
    document.getElementById("btn-save-ai").addEventListener("click", saveAIConfig);
    document.getElementById("btn-clear-ai").addEventListener("click", () => {
      localStorage.removeItem(AI_CONFIG_KEY);
      updateAIStatusBadge();
      closeAIModal();
      showToast("已切换回内置 p5.js 算法引擎");
    });
    document.getElementById("btn-ai-generate").addEventListener("click", runAIGeneration);
  }

  function syncThemeButtons() {
    document.querySelectorAll(".theme-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.theme === state.theme);
    });
  }

  function modifySelectedSticker({ scaleDelta = 0, rotDelta = 0 }) {
    const st = state.stickers.find((s) => s.id === state.selectedStickerId);
    if (!st) return;
    st.scale = Math.max(0.45, Math.min(2.2, (st.scale || 1) + scaleDelta));
    st.rotation = (st.rotation || 0) + rotDelta;
    redraw();
  }

  // ==================== Canvas 指针拖拽 ====================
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
      const hitR = 56 * (st.scale || 1);
      if (Math.hypot(x - st.x, y - st.y) <= hitR) {
        return st;
      }
    }
    return null;
  }

  function bindCanvasDragEvents() {
    canvas.addEventListener("pointerdown", (e) => {
      const pt = getCanvasCoords(e);
      const hit = hitTestSticker(pt.x, pt.y);
      if (hit) {
        state.selectedStickerId = hit.id;
        state.dragging = true;
        state.dragOffset = { x: pt.x - hit.x, y: pt.y - hit.y };
        // 将选中贴纸置顶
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
      if (state.dragging && state.selectedStickerId) {
        const st = state.stickers.find((s) => s.id === state.selectedStickerId);
        if (st) {
          st.x = Math.max(40, Math.min(ArtEngine.CARD_W - 40, pt.x - state.dragOffset.x));
          st.y = Math.max(40, Math.min(ArtEngine.CARD_H - 40, pt.y - state.dragOffset.y));
          redraw();
        }
      } else {
        const hit = hitTestSticker(pt.x, pt.y);
        canvas.style.cursor = hit ? "grab" : "default";
      }
    });

    const endDrag = () => {
      state.dragging = false;
      canvas.style.cursor = "default";
    };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    canvas.addEventListener("dblclick", (e) => {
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

  // ==================== 发布上墙 ====================
  function publishToWall() {
    const cleanText = state.text.trim();
    if (!cleanText) {
      showToast("请先写下一句属于你的墓志铭");
      inputEpitaph.focus();
      return;
    }

    redraw(false);
    const imageData = canvas.toDataURL("image/png");
    redraw(true);

    const newCard = {
      id: `user-${Date.now()}`,
      text: cleanText,
      author: state.author.trim() || "一位路过的生者",
      tag: state.tag || "观众共创",
      isUserCreated: true,
      date: `${ArtEngine.formatToday()} · 观众共创`,
      flowers: 1,
      note: "现场观众在《芳草年年》互动装置亲手创作并拼贴的墓志铭。",
      imageData,
      isNew: true,
    };

    state.wallCards.unshift(newCard);
    saveWallCards();
    state.wallFilter = "all";
    document.querySelectorAll(".filter-pill").forEach((p) => p.classList.toggle("active", p.dataset.filter === "all"));

    switchView("wall");
    showToast("🌼 你的芳草已种下，点亮在记忆墙最前方");
  }

  // ==================== 渲染记忆墙 ====================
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

  function closeCardModal() {
    document.getElementById("card-modal").classList.add("hidden");
  }

  // ==================== AI 文生图可选接入 ====================
  function getAIConfig() {
    try {
      return JSON.parse(localStorage.getItem(AI_CONFIG_KEY) || "null");
    } catch {
      return null;
    }
  }

  function updateAIStatusBadge() {
    const cfg = getAIConfig();
    const label = document.getElementById("ai-status-label");
    label.textContent = cfg && cfg.apiKey ? "AI 文生图 · 已接入" : "AI 文生图";
  }

  function openAIModal() {
    const cfg = getAIConfig() || {};
    document.getElementById("ai-endpoint").value = cfg.endpoint || "https://api.openai.com/v1/images/generations";
    document.getElementById("ai-model").value = cfg.model || "dall-e-3";
    document.getElementById("ai-key").value = cfg.apiKey || "";
    document.getElementById("ai-modal").classList.remove("hidden");
  }

  function closeAIModal() {
    document.getElementById("ai-modal").classList.add("hidden");
  }

  function saveAIConfig() {
    const endpoint = document.getElementById("ai-endpoint").value.trim();
    const model = document.getElementById("ai-model").value.trim();
    const apiKey = document.getElementById("ai-key").value.trim();
    if (!endpoint || !apiKey) {
      showToast("请填写完整的接口地址与 API Key");
      return;
    }
    localStorage.setItem(AI_CONFIG_KEY, JSON.stringify({ endpoint, model: model || "dall-e-3", apiKey }));
    updateAIStatusBadge();
    closeAIModal();
    showToast("AI 文生图接口已保存，点击「AI 文生图生成」即可调用");
  }

  async function runAIGeneration() {
    const cfg = getAIConfig();
    if (!cfg || !cfg.apiKey) {
      openAIModal();
      showToast("未配置外部 API Key，已打开配置窗口（也可直接使用内置算法引擎）");
      return;
    }

    const prompt = `Poetic museum art print illustration inspired by this epitaph: "${state.text}". Warm marigold flowers, gentle light, textured fine art paper aesthetic, serene and hopeful atmosphere, no text or letters in the image.`;
    aiLoading.classList.remove("hidden");

    try {
      const resp = await fetch(cfg.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify({
          model: cfg.model || "dall-e-3",
          prompt,
          n: 1,
          size: "1024x1024",
          response_format: "b64_json",
        }),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const first = data.data && data.data[0];
      const src = first && first.b64_json ? `data:image/png;base64,${first.b64_json}` : first && first.url;
      if (!src) throw new Error("返回中未包含图像数据");

      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        state.aiImage = img;
        redraw();
        aiLoading.classList.add("hidden");
        showToast("✦ AI 专属配图生成成功");
      };
      img.onerror = () => {
        aiLoading.classList.add("hidden");
        showToast("图像加载受跨域限制，已保留内置生成画作");
      };
      img.src = src;
    } catch (err) {
      aiLoading.classList.add("hidden");
      showToast(`AI 接口调用失败（${err.message}），已继续使用内置算法引擎`);
    }
  }

  // ==================== p5.js 飘落万寿菊氛围背景 ====================
  function initAmbientPetals() {
    const container = document.getElementById("ambient-bg");
    if (typeof window.p5 === "function") {
      new window.p5((p) => {
        const petals = [];
        p.setup = () => {
          p.createCanvas(p.windowWidth, p.windowHeight);
          for (let i = 0; i < 24; i++) {
            petals.push(createPetal(p, true));
          }
        };
        p.windowResized = () => p.resizeCanvas(p.windowWidth, p.windowHeight);
        p.draw = () => {
          p.clear();
          const isWall = document.body.classList.contains("mode-wall");
          petals.forEach((pt) => {
            pt.y += pt.vy;
            pt.x += pt.vx + Math.sin(p.frameCount * 0.015 + pt.phase) * 0.45;
            pt.rot += pt.vrot;
            if (pt.y > p.height + 30) {
              Object.assign(pt, createPetal(p, false));
            }
            p.push();
            p.translate(pt.x, pt.y);
            p.rotate(pt.rot);
            p.noStroke();
            p.fill(isWall ? 244 : 224, isWall ? 178 : 123, isWall ? 71 : 34, isWall ? pt.alpha * 1.4 : pt.alpha);
            p.ellipse(0, 0, pt.size, pt.size * 0.52);
            p.pop();
          });
        };
      }, container);
    }
  }

  function createPetal(p, randomY) {
    return {
      x: p.random(p.windowWidth),
      y: randomY ? p.random(p.windowHeight) : -20,
      size: p.random(6, 13),
      vx: p.random(-0.25, 0.35),
      vy: p.random(0.35, 0.9),
      rot: p.random(p.TWO_PI),
      vrot: p.random(-0.02, 0.02),
      phase: p.random(p.TWO_PI),
      alpha: p.random(28, 70),
    };
  }

  // ==================== 工具函数 ====================
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2800);
  }

  function triggerDownload(dataUrl, filename) {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
