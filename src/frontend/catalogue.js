import {asset} from './spatial.js';
import {el,button,formField} from './dom.js';
import {exhibition,units} from './data/exhibition.js';
import {collection,collectionParts} from './data/collection.js';
import {blankNote,colors,fonts,ornaments} from './services.js';
import {noteFont} from './note-wall.js';

import {
  AIGC_LIBRARY,
  INSPIRATION_PROMPTS,
  recommendFont,
  translateToPrompt,
  renderPosterCanvas
} from './unit4-data.js';

export function createCatalogue(dialog, onClose) {
  const inner=dialog.querySelector('.dialog-content');

  function pauseMedia() {
    inner.querySelectorAll('audio,video').forEach(player => player.pause());
  }
  function close() {
    if (!dialog.open) return;
    pauseMedia();
    dialog.close();
    onClose();
  }
  dialog.addEventListener('cancel', e => {
    e.preventDefault();
    close();
  });
  function open(kicker, title) {
    pauseMedia();
    dialog.classList.remove('image-view');
    const heading=el('h2','dialog-title',title);
    heading.id='dialog-title';
    inner.replaceChildren(el('p','kicker',kicker),heading);inner.scrollTop=0;
    if(!dialog.open) dialog.showModal();
    dialog.querySelector('.close').focus();
    return inner;
  }
  function text(container, value, cls = 'reading-copy') {
    if (value) container.append(el('p', cls, value));
  }
  function restorePage(trigger) {
    const nodes=[...inner.childNodes],scroll=inner.scrollTop;
    return ()=>{
      pauseMedia();
      dialog.classList.remove('image-view');
      inner.replaceChildren(...nodes);inner.scrollTop=scroll;
      trigger.focus({preventScroll:true});
    };
  }
  function zoom(media,trigger) {
    const restore=restorePage(trigger);
    pauseMedia();
    dialog.classList.add('image-view');
    const back=button('返回图录','quiet',restore);
    const viewport=el('div','zoom-viewport');
    viewport.tabIndex=0;
    viewport.setAttribute('aria-label','放大图版，可滚动查看细节');
    const size=button('放大细节','quiet',()=>{
      const enlarged=viewport.classList.toggle('enlarged');
      size.textContent=enlarged?'适合窗口':'放大细节';
      if(!enlarged){viewport.scrollLeft=0;viewport.scrollTop=0;}
    });
    const tools=el('div','zoom-tools');
    tools.append(back,size);
    const img=el('img','zoom-image');img.src=asset(media.url);img.alt=media.label || '展品图片';
    const caption=el('p','caption',media.label||'展品图片');
    caption.id='dialog-title';
    viewport.append(img);
    inner.replaceChildren(tools,viewport,caption);inner.scrollTop=0;back.focus();
  }
  function mediaBlock(item,media) {
    const gallery=el('div','media-grid');
    for(const m of media){
      const figure=el('figure','media-item');
      const cap=[m.label,m.category].filter(Boolean).join(' / ');
      if(m.kind==='image'){
        const img=el('img');img.src=asset(m.url);img.alt=m.label || item.title;
        img.loading='lazy';
        const control=button('','image-button',()=>zoom(m,control));
        control.setAttribute('aria-label','放大查看 '+img.alt);
        img.addEventListener('error',()=>{control.replaceWith(el('p','notice','图片暂不可用'));});
        control.append(img);figure.append(control);
      }
      if (m.kind === 'audio' || m.kind === 'video') {
        const player = el(m.kind);
        player.controls = true;
        player.preload = 'none';
        player.src = asset(m.url);
        player.addEventListener('play', () =>
          gallery.querySelectorAll('audio,video').forEach(other => {
            if (other !== player) other.pause();
          })
        );
        player.addEventListener('error', () => figure.append(el('p', 'notice', '媒体暂不可用。')));
        if (m.kind === 'video' && m.poster) player.poster = asset(m.poster);
        if (m.captions) {
          const track = el('track');
          track.src = asset(m.captions);
          track.kind = 'captions';
          track.srclang = 'zh';
          track.label = '中文';
          track.default = true;
          player.append(track);
        }
        figure.append(player);
        if (m.transcript) {
          const details = el('details');
          details.append(el('summary', '', '文字记录'), el('p', 'reading-copy', m.transcript));
          figure.append(details);
        }
      }
      if(cap)figure.append(el('figcaption','caption',cap));
      gallery.append(figure);
    }
    return gallery;
  }
  function sourceLinks(links) {
    const list=el('ul','source-links');
    for(const m of links) {
      const link=el('a','',m.label || '查看资料来源');
      const url=new URL(m.url,location.href);
      if(!['http:','https:'].includes(url.protocol))continue;
      link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';
      const row=el('li');row.append(link);list.append(row);
    }
    return list;
  }
  function drillDown(item,trigger,label) {
    const restore=restorePage(trigger);
    exhibit(item);
    const back=button(label,'quiet collection-back',restore);
    inner.prepend(back);back.focus({preventScroll:true});
  }
  function exhibit(item) {
    const container=open([units[item.unit].title,item.part && item.id].filter(Boolean).join(' / '),item.title);
    text(container,[item.year,item.author].filter(Boolean).join(' / '),'byline');
    text(container,item.description,'standfirst');
    const media=(item.media ?? []).filter(m=>['image','audio','video'].includes(m.kind));
    const links=(item.media ?? []).filter(m=>m.kind==='link');
    const mediaSlot=el('div'),linkSlot=el('div');
    function showMaterial(){
      if(media.length)mediaSlot.replaceChildren(mediaBlock(item,media));
      if(links.length)linkSlot.replaceChildren(sourceLinks(links));
    }
    if(item.warning && (media.length || links.length)){
      const notice=el('section','notice');
      notice.append(el('strong','','内容提示'),el('p','',item.warning),button('继续查看','primary',()=>{
        notice.remove();showMaterial();
        (mediaSlot.querySelector('button,audio,video') || linkSlot.querySelector('a'))?.focus();
      }));
      mediaSlot.append(notice);
    } else showMaterial();
    if(media.length || item.warning)container.append(mediaSlot);
    if(item.inscription){
      const inscription=el('blockquote','inscription',item.inscription);
      if(item.id==='part-4-01')inscription.lang='en';
      container.append(inscription);
    }
    for(const [label,value] of Object.entries(item.archive ?? {})){
      text(container,label+'　'+value,'archive-field');
    }
    text(container,item.text);
    text(container,item.interpretation);
    if(item.relatedExhibits){
      const row=el('div','dialog-actions');
      for(const related of item.relatedExhibits){
        const entry=button(related.title,'quiet',()=>drillDown(related,entry,'返回展签'));
        row.append(entry);
      }
      container.append(row);
    }
    const sources=el('section','exhibit-sources');
    sources.append(el('h3','','来源与许可'));
    const meta=el('dl','metadata');
    const state={candidate:'候选',original:'项目原创',placeholder:'展陈样件',confirmed:'已确认',listed:'原表未标注'};
    for(const [label,value] of [
      ['展出状态',item.statusLabel || state[item.status]],['材料性质',item.category],
      ['形式与尺寸',item.format],['数量',item.quantity],['来源',item.source],
      ['图像资料',item.photoNote],['关联资料',item.related],['关联展览',item.reference],
      ['版权／许可',item.license || (item.part ? '展出许可待核对' : '')],
    ]) {
      if(value)meta.append(el('dt','',label),el('dd','',value));
    }
    sources.append(meta,linkSlot);
    for(const m of media){
      if(m.source || m.credit || m.license){
        text(sources,[m.label,m.source,m.credit,m.license].filter(Boolean).join(' / '),'caption');
      }
    }
    container.append(sources);
  }
  function index(initialPart) {
    const container=open(exhibition.title,'展品图录');
    for (const part of collectionParts) {
      const items=collection.filter(item=>item.part===part.id);
      const section=el('details','collection-part');
      section.open=initialPart ? part.id===initialPart : part.id===collectionParts[0].id;
      const summary=el('summary','',part.title);
      summary.append(el('span','caption',[part.room,`${items.length} 件`].filter(Boolean).join(' · ')));
      const list=el('ul','collection-list');
      for (const item of items) {
        const row=el('li');
        const entry=button(item.title,'collection-entry',()=>drillDown(item,entry,'返回展品图录'));
        entry.prepend(el('span','collection-number',item.id.replace('part-','')));
        row.append(entry,el('span','caption',item.year));list.append(row);
      }
      section.append(summary,list);container.append(section);
    }
  }
  function preface() {
    const content = open('展览前言', exhibition.title);
    text(content, exhibition.subtitle, 'standfirst');
    text(content, exhibition.preface);
    text(
      content,
      '从入口向右进入「空梁落月」。沿通道两侧阅读逝者的自述与生者的追忆，穿过斜墙间的开口进入「落红如雨」，在最右侧的「芳草年年」穿梭花海、点亮星穹、凝视唤醒记忆，并亲手生成一张属于自己的墓志铭海报。'
    );
  }
  return {open,exhibit,index,preface,close,get isOpen(){return dialog.open;}};
}

function noteThumbCard(note) {
  const preview = el('div', 'note-paper');
  preview.style.background = colors[note.color] || colors.ivory;
  preview.style.fontFamily = noteFont[note.font] || noteFont.serif;
  if (note.image?.url) {
    const img = el('img', 'note-thumb-img');
    img.src = asset(note.image.url);
    img.alt = note.image.label || '意象配图';
    preview.append(img);
  }
  const body = el('p', 'note-text', note.text || '');
  const sig = note.author || (note.demo ? '芳草年年 · 典藏' : (!note.anonymous && note.name) || '匿名');
  preview.append(body, el('small', '', sig));
  return preview;
}

export function noteUI(catalogue, service, per, onPage) {
  let page = 0,
    notes = [],
    request = 0;
  async function load(newId) {
    const revision = ++request;
    const next = await service.list();
    if (revision !== request) return false;
    notes = next;
    page = newId ? 0 : Math.min(page, Math.max(0, Math.ceil(notes.length / per) - 1));
    onPage(notes, page, newId);
    return true;
  }
  service.subscribe(() => {
    load().catch(console.error);
  });
  const ready = load();

  /**
   * Opens the Three-Tab «文字 → Prompt → 意象海报» Interactive Workshop
   */
  function editor(nickname, onSubmit) {
    const draft = {
      ...blankNote(),
      name: nickname,
      image: { url: AIGC_LIBRARY[7].url, label: AIGC_LIBRARY[7].title },
      imagery: AIGC_LIBRARY[7].imagery,
      prompt: AIGC_LIBRARY[7].prompt
    };

    const content = catalogue.open('芳草年年 / 文字 → Prompt → 意象海报工坊', '生成你的墓志铭海报');
    const form = el('form', 'note-editor workshop-grid');
    const controls = el('div', 'editor-form');
    const previewAside = el('aside', 'editor-preview');

    // Live vertical museum poster preview canvas
    const posterCanvas = el('canvas', 'poster-preview-canvas');
    posterCanvas.width = 600;
    posterCanvas.height = 800;
    const previewMeta = el('p', 'caption', '贴上墙后，将在 3D 记忆墙呈现，并在花海绽放一朵对应新花。');
    previewAside.append(el('p', 'field-label', '实时海报预览'), posterCanvas, previewMeta);

    let renderSeq = 0;
    function refreshPreview() {
      const seq = ++renderSeq;
      renderPosterCanvas(posterCanvas, draft).then(() => {
        if (seq !== renderSeq) return;
      });
    }

    // 1. Text Input + Inspiration chips
    const input = el('textarea');
    input.rows = 3;
    input.maxLength = 220;
    input.required = true;
    input.placeholder = '写下一句你想被记住的话（例如：我曾认真爱过人间的一草一木、一蔬一饭）…';
    const counter = el('small', 'caption', '0 / 220');

    const chips = el('div', 'inspiration-row');
    INSPIRATION_PROMPTS.forEach(line => {
      const chip = button(line.slice(0, 12) + '…', 'chip-btn', () => {
        input.value = line;
        applyAutoTranslate();
      });
      chip.type = 'button';
      chips.append(chip);
    });

    // 2. Three clean Tabs: [纸张与字体] [文字→Prompt→AIGC] [自由手绘涂鸦]
    const tabBar = el('div', 'workshop-tabs');
    const panelStyle = el('div', 'tab-panel');
    const panelAigc = el('div', 'tab-panel');
    const panelDoodle = el('div', 'tab-panel');
    panelAigc.hidden = true;
    panelDoodle.hidden = true;

    const tabs = [
      { label: '① 纸张与开源字体', panel: panelStyle },
      { label: '② 文字 → Prompt → 配图', panel: panelAigc },
      { label: '③ 自由手绘涂鸦', panel: panelDoodle }
    ];
    tabs.forEach((t, idx) => {
      const btn = button(t.label, idx === 0 ? 'tab-btn active' : 'tab-btn', () => {
        tabBar.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        tabs.forEach(item => (item.panel.hidden = item.panel !== t.panel));
      });
      btn.type = 'button';
      tabBar.append(btn);
    });

    // --- TAB 1: Paper Color + 6 Open-Source Fonts + Ornament + Signature ---
    const row = el('div', 'swatches');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', '纸张颜色');
    const colorNames = ['米白', '暖黄', '芳草绿', '水墨蓝', '晚霞粉'];
    Object.keys(colors).forEach((color, i) => {
      const control = button('', 'swatch', () => {
        draft.color = color;
        for (const each of row.children) each.setAttribute('aria-pressed', String(each === control));
        refreshPreview();
      });
      control.type = 'button';
      control.style.background = colors[color];
      control.title = colorNames[i];
      control.setAttribute('aria-label', colorNames[i]);
      control.setAttribute('aria-pressed', String(color === draft.color));
      row.append(control);
    });

    const fontSelect = el('select');
    Object.entries(fonts).forEach(([id, label]) => {
      const option = el('option', '', label);
      option.value = id;
      fontSelect.append(option);
    });
    const autoFontBtn = button('按语句推荐字体', 'quiet small-btn', () => {
      const rec = recommendFont(input.value);
      fontSelect.value = rec;
      draft.font = rec;
      refreshPreview();
    });
    autoFontBtn.type = 'button';

    const ornament = el('select');
    Object.entries({ plain: '无装饰', sprig: '叶枝 ❧', star: '微光 ✦', circle: '圆印 ◌' }).forEach(([id, label]) => {
      const option = el('option', '', label);
      option.value = id;
      ornament.append(option);
    });
    ornament.value = draft.ornament;

    const settings = el('div', 'editor-options');
    settings.append(formField('开源中文字体', fontSelect), formField('角标装饰', ornament));

    const anon = el('input');
    anon.type = 'checkbox';
    anon.checked = true;
    const anonLabel = el('label', 'check');
    anonLabel.append(anon, el('span', '', '匿名展示'));
    const nameInput = el('input');
    nameInput.maxLength = 18;
    nameInput.value = nickname;
    nameInput.disabled = true;
    nameInput.autocomplete = 'off';

    panelStyle.append(
      el('p', 'field-label', '海报纸基色'),
      row,
      settings,
      autoFontBtn,
      anonLabel,
      formField('署名（取消匿名后可填）', nameInput)
    );

    // --- TAB 2: Text -> Vernacular Imagery -> Editable Prompt -> Bespoke AIGC Library (+ API hook) ---
    const imageryBox = el('p', 'imagery-box', draft.imagery);
    const promptInput = el('textarea');
    promptInput.rows = 2;
    promptInput.value = draft.prompt;

    const genBtn = button('✦ 从文字转译意象与匹配插画', 'quiet', () => applyAutoTranslate());
    genBtn.type = 'button';

    const aigcGrid = el('div', 'aigc-grid');
    function rebuildAigcSelection() {
      aigcGrid.querySelectorAll('.aigc-thumb').forEach(btn => {
        btn.classList.toggle('selected', btn.dataset.url === (draft.image?.url || ''));
      });
    }

    // Pure-text option
    const noneBtn = button('纯文字版', 'aigc-thumb text-only', () => {
      draft.image = null;
      rebuildAigcSelection();
      refreshPreview();
    });
    noneBtn.type = 'button';
    noneBtn.dataset.url = '';
    aigcGrid.append(noneBtn);

    AIGC_LIBRARY.forEach(art => {
      const btn = el('button', 'aigc-thumb');
      btn.type = 'button';
      btn.dataset.url = art.url;
      btn.title = art.title;
      const img = el('img');
      img.src = asset(art.url);
      img.alt = art.title;
      btn.append(img, el('span', '', art.title.split(' · ')[0]));
      btn.addEventListener('click', () => {
        draft.image = { url: art.url, label: art.title };
        draft.imagery = art.imagery;
        draft.prompt = art.prompt;
        imageryBox.textContent = art.imagery;
        promptInput.value = art.prompt;
        rebuildAigcSelection();
        refreshPreview();
      });
      aigcGrid.append(btn);
    });
    rebuildAigcSelection();

    // Collapsible optional custom Image-Gen API hook (zero cost by default!)
    const apiDetails = el('details', 'api-hook');
    const apiUrl = el('input');
    apiUrl.placeholder = 'https://api.openai.com/v1/images/generations';
    const apiKey = el('input');
    apiKey.type = 'password';
    apiKey.placeholder = 'sk-...（留空则免费使用展厅本地 AIGC 画库）';
    const apiStatus = el('small', 'caption', '');
    const apiCallBtn = button('调用自定义 API 生图', 'quiet small-btn', async () => {
      if (!apiUrl.value.trim() || !apiKey.value.trim()) {
        apiStatus.textContent = '未填写 API 地址或 Key，当前继续使用免费的本地精选 AIGC 插画库。';
        return;
      }
      apiStatus.textContent = '正在请求外部生图接口…';
      try {
        const res = await fetch(apiUrl.value.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey.value.trim() },
          body: JSON.stringify({ model: 'dall-e-3', prompt: promptInput.value.trim(), size: '1024x1024', response_format: 'b64_json' })
        });
        const data = await res.json();
        const b64 = data?.data?.[0]?.b64_json;
        const url = b64 ? 'data:image/png;base64,' + b64 : data?.data?.[0]?.url;
        if (!url) throw new Error(data?.error?.message || '未返回图像');
        draft.image = { url, label: '外部 API 实时生成' };
        apiStatus.textContent = '生成成功，已应用到海报！';
        refreshPreview();
      } catch (err) {
        apiStatus.textContent = '接口调用失败：' + err.message;
      }
    });
    apiCallBtn.type = 'button';
    apiDetails.append(
      el('summary', '', '高级：接入外部文生图 API（可选，默认零费用本地画库）'),
      formField('API Endpoint', apiUrl),
      formField('API Key', apiKey),
      apiCallBtn,
      apiStatus
    );

    panelAigc.append(
      genBtn,
      el('p', 'field-label', '视觉意象转译'),
      imageryBox,
      formField('可编辑生图 Prompt', promptInput),
      el('p', 'field-label', '展厅精选无字 AIGC 插画库（点击切换）'),
      aigcGrid,
      apiDetails
    );

    // --- TAB 3: Freehand Doodle Canvas (Museum Morandi Palette) ---
    const doodleCanvas = el('canvas', 'doodle-canvas');
    doodleCanvas.width = 480;
    doodleCanvas.height = 360;
    const dctx = doodleCanvas.getContext('2d');
    dctx.lineCap = 'round';
    dctx.lineJoin = 'round';

    const doodleColors = ['#2e342b', '#8b4a3a', '#c48b3b', '#4f6b50', '#4d6575', '#9e6b6b'];
    let brushColor = doodleColors[0];
    let brushSize = 4;
    let brushMode = 'pen'; // pen | watercolor | eraser
    let drawing = false;
    const undoStack = [];

    function pushUndo() {
      if (undoStack.length > 18) undoStack.shift();
      undoStack.push(dctx.getImageData(0, 0, doodleCanvas.width, doodleCanvas.height));
    }
    function syncDoodleToDraft() {
      // Check if canvas has any non-transparent pixels
      const data = dctx.getImageData(0, 0, doodleCanvas.width, doodleCanvas.height).data;
      let hasStroke = false;
      for (let i = 3; i < data.length; i += 16) {
        if (data[i] > 5) { hasStroke = true; break; }
      }
      draft.doodle = hasStroke ? doodleCanvas.toDataURL('image/png') : null;
      refreshPreview();
    }

    function getCanvasPt(e) {
      const r = doodleCanvas.getBoundingClientRect();
      return [
        ((e.clientX - r.left) / r.width) * doodleCanvas.width,
        ((e.clientY - r.top) / r.height) * doodleCanvas.height
      ];
    }

    doodleCanvas.addEventListener('pointerdown', e => {
      drawing = true;
      pushUndo();
      doodleCanvas.setPointerCapture(e.pointerId);
      const [x, y] = getCanvasPt(e);
      dctx.beginPath();
      dctx.moveTo(x, y);
    });
    doodleCanvas.addEventListener('pointermove', e => {
      if (!drawing) return;
      const [x, y] = getCanvasPt(e);
      if (brushMode === 'eraser') {
        dctx.globalCompositeOperation = 'destination-out';
        dctx.globalAlpha = 1;
        dctx.lineWidth = brushSize * 3;
      } else if (brushMode === 'watercolor') {
        dctx.globalCompositeOperation = 'source-over';
        dctx.strokeStyle = brushColor;
        dctx.globalAlpha = 0.22;
        dctx.lineWidth = brushSize * 2.6;
      } else {
        dctx.globalCompositeOperation = 'source-over';
        dctx.strokeStyle = brushColor;
        dctx.globalAlpha = 0.92;
        dctx.lineWidth = brushSize;
      }
      dctx.lineTo(x, y);
      dctx.stroke();
      dctx.beginPath();
      dctx.moveTo(x, y);
    });
    const endDraw = () => {
      if (!drawing) return;
      drawing = false;
      dctx.globalAlpha = 1;
      dctx.globalCompositeOperation = 'source-over';
      syncDoodleToDraft();
    };
    doodleCanvas.addEventListener('pointerup', endDraw);
    doodleCanvas.addEventListener('pointercancel', endDraw);

    const doodleTools = el('div', 'doodle-toolbar');
    const modeBtns = [
      ['pen', '钢笔'],
      ['watercolor', '水彩'],
      ['eraser', '橡皮']
    ].map(([m, lbl]) => {
      const b = button(lbl, m === 'pen' ? 'quiet small-btn active' : 'quiet small-btn', () => {
        brushMode = m;
        modeBtns.forEach(x => x.classList.remove('active'));
        b.classList.add('active');
      });
      b.type = 'button';
      return b;
    });
    const sizeRange = el('input');
    sizeRange.type = 'range';
    sizeRange.min = '2';
    sizeRange.max = '16';
    sizeRange.value = '4';
    sizeRange.title = '画笔粗细';
    sizeRange.addEventListener('input', () => (brushSize = Number(sizeRange.value)));

    const undoBtn = button('撤销', 'quiet small-btn', () => {
      if (!undoStack.length) return;
      dctx.putImageData(undoStack.pop(), 0, 0);
      syncDoodleToDraft();
    });
    undoBtn.type = 'button';
    const clearBtn = button('清空', 'quiet small-btn', () => {
      pushUndo();
      dctx.clearRect(0, 0, doodleCanvas.width, doodleCanvas.height);
      syncDoodleToDraft();
    });
    clearBtn.type = 'button';

    const colorRow = el('div', 'doodle-colors');
    doodleColors.forEach((c, idx) => {
      const sw = button('', idx === 0 ? 'doodle-swatch active' : 'doodle-swatch', () => {
        brushColor = c;
        if (brushMode === 'eraser') modeBtns[0].click();
        colorRow.querySelectorAll('.doodle-swatch').forEach(x => x.classList.remove('active'));
        sw.classList.add('active');
      });
      sw.type = 'button';
      sw.style.background = c;
      colorRow.append(sw);
    });

    doodleTools.append(...modeBtns, sizeRange, undoBtn, clearBtn);
    panelDoodle.append(
      el('p', 'caption', '在画板上自由手绘（可叠加在 AIGC 配图上，或在 Tab ② 选“纯文字版”作纯手绘海报）：'),
      doodleTools,
      colorRow,
      doodleCanvas
    );

    function applyAutoTranslate() {
      const res = translateToPrompt(input.value);
      draft.text = input.value;
      draft.image = { url: res.art.url, label: res.art.title };
      draft.imagery = res.imagery;
      draft.prompt = res.prompt;
      draft.font = res.font;
      fontSelect.value = res.font;
      imageryBox.textContent = res.imagery;
      promptInput.value = res.prompt;
      counter.textContent = input.value.length + ' / 220';
      rebuildAigcSelection();
      refreshPreview();
    }

    const status = el('p', 'caption');
    status.setAttribute('role', 'status');
    const submitRow = el('div', 'dialog-actions');
    const submit = el('button', 'primary', '生成海报 · 贴上记忆墙并绽放花朵');
    submit.type = 'submit';
    const dlPreview = button('下载海报 PNG', 'quiet', () => {
      const a = document.createElement('a');
      a.download = '芳草年年-墓志铭海报.png';
      a.href = posterCanvas.toDataURL('image/png');
      a.click();
    });
    dlPreview.type = 'button';
    submitRow.append(submit, dlPreview);

    controls.append(
      formField('写下一句墓志铭或想被记住的瞬间', input),
      counter,
      chips,
      tabBar,
      panelStyle,
      panelAigc,
      panelDoodle,
      status,
      submitRow
    );
    form.append(controls, previewAside);
    content.append(form);

    function syncForm() {
      Object.assign(draft, {
        text: input.value,
        font: fontSelect.value,
        ornament: ornament.value,
        anonymous: anon.checked,
        name: nameInput.value,
        prompt: promptInput.value
      });
      nameInput.disabled = anon.checked;
      counter.textContent = input.value.length + ' / 220';
      refreshPreview();
    }

    input.addEventListener('input', () => {
      syncForm();
    });
    fontSelect.addEventListener('change', syncForm);
    ornament.addEventListener('change', syncForm);
    anon.addEventListener('change', syncForm);
    nameInput.addEventListener('input', syncForm);
    promptInput.addEventListener('input', syncForm);

    form.addEventListener('submit', async e => {
      e.preventDefault();
      submit.disabled = true;
      try {
        const note = await service.submit(draft);
        await load(note.id);
        if (form.isConnected) {
          catalogue.close();
          onSubmit?.(note);
        }
      } catch (error) {
        status.textContent = error.message;
        submit.disabled = false;
      }
    });

    refreshPreview();
    input.focus();
  }

  function wall(nickname, onSubmit) {
    const content = catalogue.open('芳草年年 / 凝视即留存记忆墙', exhibition.question);
    content.append(
      el('p', 'standfirst', '无人注视的便签会在时间里缓缓褪色；当你凝视或点开它，记忆便重新清晰。'),
      el('p', 'caption', '点击任意卡片可欣赏高清艺术海报；或点击下方按钮开启「文字 → Prompt → 海报」创作工坊。')
    );
    const controls = el('div', 'wall-controls');
    const grid = el('div', 'note-index');
    const write = button('✦ 创作我的墓志铭海报', 'primary', () => editor(nickname, onSubmit));
    const back = button('上一页', 'quiet', () => turn(-1));
    const next = button('下一页', 'quiet', () => turn(1));
    const count = el('span', 'caption');
    count.setAttribute('role', 'status');
    controls.append(write, back, count, next);
    content.append(controls, grid);
    function turn(delta) {
      page += delta;
      onPage(notes, page);
      draw();
    }
    function draw() {
      const pages = Math.max(1, Math.ceil(notes.length / per));
      count.textContent = '第 ' + (page + 1) + ' / ' + pages + ' 页';
      back.disabled = page === 0;
      next.disabled = page >= pages - 1;
      grid.replaceChildren();
      for (const note of notes.slice(page * per, (page + 1) * per)) {
        const b = button('', 'note-index-item', () => read(note, () => wall(nickname, onSubmit)));
        b.setAttribute('aria-label', '查看海报 ' + note.text.slice(0, 25));
        b.append(noteThumbCard(note));
        grid.append(b);
      }
    }
    draw();
  }

  /**
   * Opens any note / flower / celebrity card as an exquisite full-size Museum Poster Modal!
   */
  function read(note, back) {
    const kicker = note.author
      ? `芳草年年 · 典藏海报 / ${note.year || '跨时空铭文'}`
      : '芳草年年 · ' + (note.demo ? '展厅典藏海报' : '观众共创海报');
    const content = catalogue.open(kicker, note.author ? note.author : '一张被记住的海报');

    const wrap = el('div', 'poster-modal-layout');
    const posterCanvas = el('canvas', 'poster-full-canvas');
    posterCanvas.width = 780;
    posterCanvas.height = 1040;
    renderPosterCanvas(posterCanvas, note);

    const side = el('div', 'poster-modal-info');
    if (note.story) {
      side.append(el('p', 'field-label', '背后的生命故事'), el('p', 'reading-copy', note.story));
    }
    if (note.imagery) {
      side.append(el('p', 'field-label', '文字 → 意象转译'), el('p', 'reading-copy', note.imagery));
    }
    if (note.prompt) {
      const det = el('details', 'api-hook');
      det.append(el('summary', '', '查看生图 Prompt'), el('p', 'caption', note.prompt));
      side.append(det);
    }

    const actions = el('div', 'dialog-actions');
    const dl = button('保存高清海报 PNG', 'primary', () => {
      const a = document.createElement('a');
      a.download = `芳草年年海报-${(note.author || note.name || '记忆').slice(0, 10)}.png`;
      a.href = posterCanvas.toDataURL('image/png');
      a.click();
    });
    actions.append(dl);
    if (back) actions.append(button('返回留言墙', 'quiet', back));
    side.append(actions);

    wrap.append(posterCanvas, side);
    content.append(wrap);
  }

  return { ready, wall, read, editor, getNotes: () => notes };
}
