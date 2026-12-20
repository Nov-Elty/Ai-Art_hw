import {mountYanReader} from './yan-reader.js';
import {asset} from './spatial.js';
import {el,button,formField} from './dom.js';
import {exhibition,units} from './data/exhibition.js';
import {collection,collectionParts,readingGroups} from './data/collection.js';
import {blankNote,colors,fonts,ornaments} from './services.js';
import {noteFont} from './note-wall.js';

import {
  AIGC_LIBRARY,
  recommendFont,
  translateToPrompt,
  renderPosterCanvas
} from './unit4-data.js';

export function createCatalogue(dialog, mountSlides, onClose) {
  const inner=dialog.querySelector('.dialog-content');

  let disposeReader;
  function pauseMedia() {
    if(disposeReader){
      disposeReader();
      disposeReader=null;
      dialog.classList.remove('yan-open','slides-open');
    }
    inner.querySelectorAll('audio,video').forEach(player => player.pause());
    inner.querySelectorAll('.promo-film video').forEach(player=>{
      player.removeAttribute('src');
      player.load();
      player.remove();
    });
  }
  function close(resumeWalk=true) {
    if (!dialog.open) return;
    pauseMedia();
    dialog.close();
    onClose(resumeWalk);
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
    inner.replaceChildren(heading);
    if(kicker)inner.prepend(el('p','kicker',kicker));
    inner.scrollTop=0;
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
      const cap=[m.label,m.credit || m.category].filter(Boolean).join('　·　');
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
        if (m.kind === 'video') {
          player.playsInline = true;
          player.setAttribute('aria-label', item.title);
          if (m.poster) player.poster = asset(m.poster);
        }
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
      if(cap){
        const caption=el('figcaption','caption',cap);
        if(m.attribution){
          const credit=el('a','','图源');
          credit.href=m.attribution;credit.target='_blank';credit.rel='noopener noreferrer';
          caption.append('　',credit);
        }
        figure.append(caption);
      }
      gallery.append(figure);
    }
    return gallery;
  }
  function voicePanel(item,media,links) {
    const panel=el('section','voice-panel');
    const {excerpt,original,medium}=item.voice;
    text(panel,'从书信到声音　/　'+medium,'voice-heading');
    panel.append(el('blockquote','',excerpt.join('')));
    const english=el('p','voice-original',original);
    english.lang='en';panel.append(english);
    const audio=media.filter(m=>m.kind==='audio');
    if(audio.length){
      panel.append(mediaBlock(item,audio));
    }else{
      const film=links.find(m=>m.film);
      if(!film)return panel;
      const link=el('a','primary','观看访谈原片 ↗');
      link.href=film.url;link.target='_blank';link.rel='noopener noreferrer';
      panel.append(link);
    }
    return panel;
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
  function epilogue(item) {
    const content=open(null,'结语');
    const passage=el('section','epilogue');
    const inscription=el('blockquote','epilogue-quote',item.inscription);
    inscription.append(el('cite','','沈从文　／　听涛山墓碑'));
    passage.append(inscription,
      el('p','','今天我们站在这里谈论死亡，不是为了恐惧，更不是为了悲伤。不论死，焉知生？'),
      el('p','','谈论死亡，是为了更好的珍视生命。'),
      el('p','epilogue-pair','回顾、思考我们的今天\n期待、爱护我们的明天'),
      el('p','epilogue-ending','知死而珍惜，知生而热烈'));
    content.append(passage);
  }
  function exhibit(item) {
    if(item.id==='wall-guide')return epilogue(item);
    const group=readingGroups.find(g=>g.items.some(record=>record.id===item.id));
    const container=open([units[item.unit].title,group?.title,item.number].filter(Boolean).join(' / '),item.title);
    if(item.id==='part-2-01'){
      dialog.classList.add('yan-open');
      disposeReader=mountYanReader(container,item);
      return;
    }
    text(container,[item.year,item.author].filter(Boolean).join(' / '),'byline');
    if(item.reading){
      const {excerpt,source,note}=item.reading;
      const passage=el('blockquote','literary-passage');
      passage.append(el('p','',excerpt),el('cite','',source));
      container.append(passage);
      if(note)text(container,note,'reading-note');
    }
    text(container,item.description,'standfirst');
    const media=(item.media ?? []).filter(m=>['image','audio','video'].includes(m.kind));
    const links=(item.media ?? []).filter(m=>m.kind==='link');
    const mediaSlot=el('div'),linkSlot=el('div');
    function showMaterial(){
      if(item.voice){
        mediaSlot.replaceChildren(voicePanel(item,media,links),mediaBlock(item,media.filter(m=>m.kind==='image')));
      }else if(media.length)mediaSlot.replaceChildren(mediaBlock(item,media));
      const sources=links.filter(m=>!m.film);
      if(sources.length)linkSlot.replaceChildren(el('h3','','延伸阅读'),sourceLinks(sources));
    }
    if(item.warning && (media.length || links.length)){
      const notice=el('section','notice');
      notice.append(el('strong','','内容提示'),el('p','',item.warning),button(item.voice?'查看原声与译文':'继续查看','primary',()=>{
        notice.remove();showMaterial();
        (mediaSlot.querySelector('button,audio,video,a') || linkSlot.querySelector('a'))?.focus();
      }));
      mediaSlot.append(notice);
    } else showMaterial();
    if(media.length || item.warning)container.append(mediaSlot);
    if(item.inscription){
      const inscription=el('blockquote','inscription',item.inscription);
      if(/^part-4-0[1-6]$/.test(item.id))inscription.lang='en';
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
    if(links.length){
      const sources=el('section','exhibit-sources');
      sources.append(linkSlot);
      container.append(sources);
    }
  }
  function index(initialPart) {
    const container=open(exhibition.title,'展品图录');
    for (const part of collectionParts) {
      const items=collection.filter(item=>item.part===part.id);
      const section=el('details','collection-part');
      section.open=initialPart ? part.id===initialPart : part.id===collectionParts[0].id;
      const summary=el('summary','',part.title);
      summary.append(el('span','caption',[part.room,`${items.length} 件`].filter(Boolean).join(' · ')));
      section.append(summary);
      const groups=readingGroups.filter(g=>g.part===part.id);
      if(!groups.length)groups.push({items});
      for(const group of groups){
        if(group.title)section.append(el('h3','reading-section part-'+part.id,group.title));
        const list=el('ul','collection-list');
        for (const item of group.items) {
          const row=el('li');
          const entry=button(item.title,'collection-entry',()=>drillDown(item,entry,'返回展品图录'));
          entry.prepend(el('span','collection-number',item.number));
          row.append(entry,el('span','caption',item.year));list.append(row);
        }
        section.append(list);
      }
      container.append(section);
    }
  }
  function intro() {
    const content=open(null,'展厅介绍');
    dialog.classList.add('slides-open');
    disposeReader=mountSlides(content);
  }
  function preface() {
    const content=open(null,'展览前言');
    for(const copy of exhibition.preface)text(content,copy,'preface-copy');
    content.append(button('打开介绍用的 PPT →','primary preface-slides',intro));
  }
  function promo() {
    const content=open(null,'《'+exhibition.title+'》展览宣传片');
    const film=mediaBlock(exhibition,[exhibition.film]);
    film.classList.add('promo-film');
    content.append(film);
  }
  return {open,exhibit,index,intro,preface,promo,close,get isOpen(){return dialog.open;}};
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

    const content = catalogue.open('芳草年年　　留言簿', '留下一句话');
    const form = el('form', 'note-editor workshop-grid');
    const controls = el('div', 'editor-form');
    const previewAside = el('aside', 'editor-preview');

    // Live vertical museum poster preview canvas
    const posterCanvas = el('canvas', 'poster-preview-canvas');
    posterCanvas.width = 1200;
    posterCanvas.height = 1600;
    const previewMeta = el('p', 'caption', '留言只保存在这台设备的当前浏览器里。');
    previewAside.append(posterCanvas, previewMeta);

    let renderSeq = 0;
    let rendered;
    function refreshPreview() {
      const seq = ++renderSeq;
      const frame = el('canvas');
      frame.width = posterCanvas.width;
      frame.height = posterCanvas.height;
      rendered = renderPosterCanvas(frame, { ...draft }).then(() => {
        if (seq !== renderSeq) return;
        posterCanvas.getContext('2d').drawImage(frame, 0, 0);
      });
    }

    // 1. Text Input + Inspiration chips
    const input = el('textarea');
    input.rows = 3;
    input.maxLength = 220;
    input.required = true;
    input.setAttribute('aria-label', '留言');
    input.placeholder = '我走以后，请记得我总在窗边留一盏灯。';
    const echo = el('small', 'memory-echo');
    const counter = el('small', 'caption', '0 / 220');
    const chips = el('div', 'inspiration-row');
    const question = el('p', 'memory-question', '你希望别人记得你生活里的哪件小事？');
    for (const [label, hint] of [
      ['一顿饭', '谁会记得你做的那道菜？是什么味道？'],
      ['一段路', '哪一段路，你愿意陪谁再走一次？'],
      ['一个习惯', '你不在时，谁会接着做那件小事？']
    ]) {
      const chip = button(label, 'chip-btn', () => {
        question.textContent = hint;
        for (const item of chips.children) item.setAttribute('aria-pressed', String(item === chip));
        input.focus();
      });
      chips.append(chip);
    }
    let manualArt = false;
    let manualFont = false;

    // 2. Three clean Tabs: [纸张与字体] [文字→Prompt→AIGC] [自由手绘涂鸦]
    const tabBar = el('div', 'workshop-tabs');
    const panelStyle = el('div', 'tab-panel');
    const panelAigc = el('div', 'tab-panel');
    const panelDoodle = el('div', 'tab-panel');
    panelAigc.hidden = true;
    panelDoodle.hidden = true;

    const tabs = [
      { label: '纸张与字体', panel: panelStyle },
      { label: '意象与 Prompt', panel: panelAigc },
      { label: '手绘', panel: panelDoodle }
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
    const colorNames = ['米白', '暖黄', '浅绿', '水墨蓝', '晚霞粉'];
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
    settings.append(formField('字体', fontSelect), formField('装饰', ornament));

    const anon = el('input');
    anon.type = 'checkbox';
    anon.checked = true;
    const anonLabel = el('label', 'check');
    anonLabel.append(anon, el('span', '', '匿名'));
    const nameInput = el('input');
    nameInput.maxLength = 18;
    nameInput.value = nickname;
    nameInput.disabled = true;
    nameInput.autocomplete = 'off';

    panelStyle.append(
      el('p', 'field-label', '纸色'),
      row,
      settings,
      autoFontBtn,
      anonLabel,
      formField('昵称', nameInput)
    );

    // --- TAB 2: Text -> Vernacular Imagery -> Editable Prompt -> Bespoke AIGC Library (+ API hook) ---
    const imageryBox = el('p', 'imagery-box', draft.imagery);
    const promptInput = el('textarea');
    promptInput.rows = 2;
    promptInput.value = draft.prompt;

    const genBtn = button('按留言重新匹配本地画作', 'quiet', () => applyAutoTranslate());
    genBtn.type = 'button';

    const aigcGrid = el('div', 'aigc-grid');
    function rebuildAigcSelection() {
      aigcGrid.querySelectorAll('.aigc-thumb').forEach(btn => {
        btn.classList.toggle('selected', btn.dataset.url === (draft.image?.url || ''));
      });
    }

    // Pure-text option
    const noneBtn = button('纯文字版', 'aigc-thumb text-only', () => {
      manualArt = true; echo.textContent = '';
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
        manualArt = true; echo.textContent = '';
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

    // The key stays in this tab until the visitor explicitly requests generation.
    const apiUrl = el('input');
    apiUrl.value = 'https://api.siliconflow.cn/v1/images/generations';
    apiUrl.placeholder = 'https://api.siliconflow.cn/v1/images/generations';
    const llmModel = el('input');
    llmModel.value = 'Qwen/Qwen2.5-7B-Instruct';
    llmModel.placeholder = 'Qwen/Qwen2.5-7B-Instruct（免费写 Prompt）';
    const model = el('input');
    model.value = 'Kwai-Kolors/Kolors';
    const apiKey = el('input');
    apiKey.type = 'password';
    apiKey.placeholder = 'sk-...（留空则免费使用展厅本地 AIGC 画库）';
    try { apiKey.value = sessionStorage.getItem('unit4.apiKey') || ''; } catch {}
    apiKey.addEventListener('input', () => {
      try { sessionStorage.setItem('unit4.apiKey', apiKey.value.trim()); } catch {}
    });
    const apiStatus = el('small', 'caption', '');

    async function runLlmPrompt(endpoint, keyVal) {
      const text = input.value.trim();
      if (!text) throw new Error('请先在上方写下一句墓志铭。');
      const chatUrl = endpoint.replace(/\/images\/generations\/?$/i, '/chat/completions');
      apiStatus.textContent = '① 正在调用 LLM 将墓志铭转译为专属意象与 Prompt…';
      const res = await fetch(chatUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + keyVal },
        body: JSON.stringify({
          model: llmModel.value.trim() || 'Qwen/Qwen2.5-7B-Instruct',
          temperature: 0.75,
          messages: [
            {
              role: 'system',
              content: '你是美术馆策展人与视觉总监。请根据观众写下的一句墓志铭，提炼具体而温柔的生活画面意象，并写一段用于文生图的英文 Prompt。要求：1) 只输出合法 JSON，格式为 {"imagery":"20到38字的诗意中文画面描述","prompt":"60到110词的英文绘画提示词，暖调当代美术馆油画与水粉插画质感，静谧克制，3:4竖构图，结尾必须包含 no text, no letters, no watermark"}；2) 不要输出任何 Markdown 代码块或多余解释。'
            },
            { role: 'user', content: `观众的墓志铭：「${text}」` }
          ]
        })
      });
      const data = await res.json();
      const raw = data?.choices?.[0]?.message?.content?.trim();
      if (!raw) throw new Error(data?.message || data?.error?.message || `LLM 接口返回异常 (HTTP ${res.status})`);
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
      let parsed;
      try {
        parsed = JSON.parse(cleaned);
      } catch {
        const match = cleaned.match(/\{[\s\S]*\}/);
        if (!match) throw new Error('LLM 未返回标准 JSON，请重试');
        parsed = JSON.parse(match[0]);
      }
      if (!parsed?.prompt) throw new Error('LLM 返回中缺少 prompt 字段');
      draft.imagery = parsed.imagery || draft.imagery;
      draft.prompt = parsed.prompt;
      imageryBox.textContent = draft.imagery;
      promptInput.value = draft.prompt;
      return parsed;
    }

    async function runImageGen(endpoint, keyVal, requestedPrompt, previousImage, labelPrefix) {
      apiStatus.textContent = labelPrefix + '正在调用文生图模型绘制专属插画…（约 3–8 秒）';
      const isSF = /siliconflow/i.test(endpoint);
      const payload = isSF
        ? {
            model: model.value.trim() || 'Kwai-Kolors/Kolors',
            prompt: promptInput.value.trim(),
            negative_prompt: 'text, watermark, letters, signature, typography, blurry, low quality',
            image_size: '768x1024',
            batch_size: 1
          }
        : {
            model: model.value.trim() || 'gpt-image-1',
            prompt: promptInput.value.trim(),
            size: '1024x1024',
            response_format: 'b64_json'
          };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + keyVal },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      const b64 = data?.data?.[0]?.b64_json;
      const rawUrl = b64 ? 'data:image/png;base64,' + b64 : (data?.images?.[0]?.url || data?.data?.[0]?.url);
      if (!rawUrl) throw new Error(data?.message || data?.error?.message || `HTTP ${res.status} 未返回图像`);

      const loadForCanvas = async src => {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.src = src;
        await im.decode();
        const local = el('canvas');
        const scale = Math.min(1, 1200 / Math.max(im.width, im.height));
        local.width = Math.round(im.width * scale);
        local.height = Math.round(im.height * scale);
        local.getContext('2d').drawImage(im, 0, 0, local.width, local.height);
        return local.toDataURL('image/jpeg', 0.9);
      };

      let finalUrl = rawUrl;
      try {
        finalUrl = await loadForCanvas(rawUrl);
      } catch {
        if (import.meta.env.DEV && /^https?:/i.test(rawUrl)) {
          finalUrl = await loadForCanvas('/api/img-proxy?url=' + encodeURIComponent(rawUrl));
        }
      }
      if (requestedPrompt !== promptInput.value || previousImage !== draft.image) throw new Error('内容已修改，保留当前画面');
      manualArt = true; echo.textContent = '';
      draft.image = { url: finalUrl, label: isSF ? '硅基流动实时生成' : '外部 API 实时生成' };
      rebuildAigcSelection();
      refreshPreview();
    }

    const fullPipelineBtn = button('✦ 全链路生成（LLM 写 Prompt → 绘图）', 'primary small-btn', async () => {
      const endpoint = apiUrl.value.trim();
      const keyVal = apiKey.value.trim();
      if (!endpoint || !keyVal) {
        apiStatus.textContent = '请先粘贴硅基流动 API Key（留空则继续免费使用本地画库）。';
        return;
      }
      fullPipelineBtn.disabled = true;
      apiCallBtn.disabled = true;
      const previousImage = draft.image;
      try {
        await runLlmPrompt(endpoint, keyVal);
        await runImageGen(endpoint, keyVal, promptInput.value, previousImage, '② 意象与 Prompt 已生成，');
        apiStatus.textContent = '✓ 全链路生成完成（LLM 定制 Prompt → 实时绘图）！';
      } catch (err) {
        apiStatus.textContent = '全链路调用失败：' + err.message;
      } finally {
        fullPipelineBtn.disabled = false;
        apiCallBtn.disabled = false;
      }
    });
    fullPipelineBtn.type = 'button';

    const apiCallBtn = button('仅按当前 Prompt 绘图', 'quiet small-btn', async () => {
      const endpoint = apiUrl.value.trim();
      const keyVal = apiKey.value.trim();
      if (!endpoint || !keyVal) {
        apiStatus.textContent = '未填写 API 地址或 Key，当前继续使用免费的本地精选 AIGC 插画库。';
        return;
      }
      fullPipelineBtn.disabled = true;
      apiCallBtn.disabled = true;
      const requestedPrompt = promptInput.value;
      const previousImage = draft.image;
      try {
        await runImageGen(endpoint, keyVal, requestedPrompt, previousImage, '');
        apiStatus.textContent = '✓ 绘图完成，已应用到海报！';
      } catch (err) {
        apiStatus.textContent = '接口调用失败：' + err.message;
      } finally {
        fullPipelineBtn.disabled = false;
        apiCallBtn.disabled = false;
      }
    });
    apiCallBtn.type = 'button';
    const apiActions = el('div', 'dialog-actions');
    apiActions.style.marginTop = '4px';
    apiActions.append(fullPipelineBtn, apiCallBtn);

    const apiConfigDetails = el('details', 'api-hook');
    apiConfigDetails.append(
      el('summary', '', '接口与模型配置（默认硅基流动免费 Qwen2.5 + Kolors）'),
      formField('API Endpoint', apiUrl),
      formField('LLM 模型（转译 Prompt）', llmModel),
      formField('文生图模型', model)
    );

    const fallbackDetails = el('details', 'api-hook');
    fallbackDetails.append(
      el('summary', '', '备用：免 Key 本地精选插画库（9 幅预制原画 / 纯文字版）'),
      genBtn,
      aigcGrid
    );

    panelAigc.append(
      formField('硅基流动 API Key（仅保存在当前标签页）', apiKey),
      el('small', 'caption', '点击生成时，密钥与留言或提示词会发送至所选接口，可能产生费用。使用本地画库无需密钥。'),
      apiActions,
      apiStatus,
      apiConfigDetails,
      el('p', 'field-label', '画中意象（AI 实时转译）'),
      imageryBox,
      formField('可编辑生图 Prompt', promptInput),
      fallbackDetails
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
      manualArt = false;
      const res = translateToPrompt(input.value);
      draft.text = input.value;
      draft.image = { url: res.art.url, label: res.art.title };
      draft.imagery = res.imagery;
      draft.prompt = res.prompt;
      if (!manualFont) draft.font = fontSelect.value = res.font;
      echo.textContent = input.value.trim() ? res.imagery.split(' · ')[0] + '　/　' + res.art.title.split(' · ')[0] : '';
      imageryBox.textContent = res.imagery;
      promptInput.value = res.prompt;
      counter.textContent = input.value.length + ' / 220';
      rebuildAigcSelection();
      refreshPreview();
    }

    const status = el('p', 'caption');
    status.setAttribute('role', 'status');
    const submitRow = el('div', 'dialog-actions');
    const submit = el('button', 'primary', '贴到墙上');
    submit.type = 'submit';
    const dlPreview = button('只保存图片', 'quiet', async () => {
      await rendered;
      const a = document.createElement('a');
      a.download = '芳草年年-墓志铭海报.png';
      a.href = posterCanvas.toDataURL('image/png');
      a.click();
    });
    dlPreview.type = 'button';
    submitRow.append(submit, dlPreview);

    const elCounter = el('div', 'memory-count');
    elCounter.append(echo, counter);
    controls.append(
      question, chips,
      formField('给自己写一句墓志铭', input),
      elCounter,
      tabBar,
      panelStyle,
      panelAigc,
      panelDoodle,
      status
    );
    previewAside.insertBefore(submitRow, previewMeta);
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
      if (manualArt) syncForm();
      else applyAutoTranslate();
    });
    fontSelect.addEventListener('change', () => { manualFont = true; syncForm(); });
    ornament.addEventListener('change', syncForm);
    anon.addEventListener('change', syncForm);
    nameInput.addEventListener('input', syncForm);
    promptInput.addEventListener('input', () => { manualArt = true; echo.textContent = ''; syncForm(); });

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
    const content = catalogue.open('芳草年年　　留言簿', exhibition.question);
    content.append(
      el('p', 'standfirst', '在一张纸前多停一会儿，褪去的颜色就会慢慢回来。'),
      el('p', 'caption', '点开一张读，或写下自己的那一句。')
    );
    const controls = el('div', 'wall-controls');
    const grid = el('div', 'note-index');
    const write = button('留下一句话', 'primary', () => editor(nickname, onSubmit));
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
      ? `芳草年年　　${note.year || '跨时空铭文'}`
      : '芳草年年 · ' + (note.demo ? '展厅典藏海报' : '留言簿');
    const content = catalogue.open(kicker, note.author ? note.author : '墙上的一句话');

    const wrap = el('div', 'poster-modal-layout');
    const posterCanvas = el('canvas', 'poster-full-canvas');
    posterCanvas.width = 1200;
    posterCanvas.height = 1600;
    const rendered = renderPosterCanvas(posterCanvas, note);

    const side = el('div', 'poster-modal-info');
    if (!note.demo) {
      const invitation = el('details', 'tomorrow');
      const prompt = /饭|菜|吃|茶/.test(note.text) ? '下一顿饭，你想和谁一起吃？'
        : /路|走|山|海/.test(note.text) ? '趁天还亮，想约谁再走一段路？'
        : /灯|家|窗/.test(note.text) ? '今晚，你想为谁留一盏灯？'
        : '这句话里，有哪件小事，明天还想再做一次？';
      invitation.append(el('summary', '', '把这句话翻到明天'), el('p', 'memory-question', prompt));
      side.append(invitation);
    }
    if (!note.author) side.append(el('p', 'reading-copy', note.text), el('p', 'caption', note.anonymous ? '匿名访客' : note.name));
    if (note.story) {
      side.append(el('p', 'field-label', '关于这句话'), el('p', 'reading-copy', note.story));
    }
    if (note.imagery) {
      const caption = el('details','api-hook');
      caption.append(el('summary','','画中'), el('p','caption',note.imagery));
      side.append(caption);
    }
    if (note.prompt) {
      const det = el('details', 'api-hook');
      det.append(el('summary', '', '查看生图 Prompt'), el('p', 'caption', note.prompt));
      side.append(det);
    }

    const actions = el('div', 'dialog-actions');
    const dl = button('保存图片', 'primary', async () => {
      await rendered;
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
