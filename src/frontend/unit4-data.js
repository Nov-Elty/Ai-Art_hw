import { asset } from './spatial.js';

export const UNIT4_FONTS = {
  serif: { label: '思源宋体 · 典雅', family: '"Noto Serif SC", "Noto Serif CJK SC", "Songti SC", STSong, SimSun, serif', mood: '沉静 / 诗意 / 文学' },
  xiaowei: { label: '站酷小薇 · 清丽', family: '"ZCOOL XiaoWei", "Noto Serif SC", STSong, serif', mood: '克制 / 现代 / 温暖' },
  mashan: { label: '马善政楷 · 书卷', family: '"Ma Shan Zheng", KaiTi, "Kaiti SC", serif', mood: '古雅 / 归土 / 抒情' },
  longcang: { label: '龙藏行草 · 洒脱', family: '"Long Cang", KaiTi, "Kaiti SC", cursive', mood: '自由 / 孤傲 / 风雨' },
  kuaile: { label: '站酷快乐 · 烟火', family: '"ZCOOL KuaiLe", "Microsoft YaHei", sans-serif', mood: '幽默 / 轻松 / 烟火气' },
  maocao: { label: '流江毛草 · 写意', family: '"Liu Jian Mao Cao", KaiTi, cursive', mood: '飘逸 / 苍茫 / 远行' },
  sans: { label: '清雅黑体 · 理性', family: '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif', mood: '理性 / 简洁 / 公式' },
  script: { label: '典藏楷体 · 手迹', family: 'KaiTi, "Kaiti SC", "Noto Serif SC", serif', mood: '手写 / 亲切' }
};

export const PAPER_THEMES = {
  ivory: { label: '米白宣纸', bg: '#eee5d2', frame: '#d8ccb4', ink: '#2c3027', accent: '#6d5e45' },
  straw: { label: '暖黄麦纸', bg: '#ead9a8', frame: '#d5be82', ink: '#332d1f', accent: '#8b6930' },
  sage:  { label: '芳草浅绿', bg: '#cfd8c4', frame: '#b4c2a6', ink: '#273125', accent: '#4c6348' },
  mist:  { label: '水墨灰蓝', bg: '#ced9df', frame: '#b2c2cb', ink: '#252e34', accent: '#48606d' },
  rose:  { label: '晚霞淡粉', bg: '#e4cecb', frame: '#ceb0ac', ink: '#362726', accent: '#7c5350' }
};

export const CELEBRITY_EPITAPHS = [
  {
    id: 'celeb-keats',
    author: '约翰·济慈（John Keats）',
    year: '1821 · 罗马',
    quote: '此地长眠者，声名水上书。',
    original: 'Here lies One Whose Name was writ in Water.',
    story: '25 岁因肺结核病逝于罗马。他生前嘱托墓碑不刻姓名，只留这一行关于水与消逝的句子——然而两个世纪过去，水波并未抹去他的名字。',
    imagery: '暮色中的罗马静水与微澜，一片金棕色秋叶浮于水面，涟漪向远方散开。',
    prompt: 'Moonlit Roman twilight water surface with gentle concentric ripples and a single drifting golden laurel leaf, poetic fine-art ink and oil wash, serene, no text',
    image: 'assets/unit4/aigc/keats_water.jpg',
    font: 'serif',
    color: 'mist',
    ornament: 'sprig'
  },
  {
    id: 'celeb-dickinson',
    author: '艾米莉·狄金森（Emily Dickinson）',
    year: '1886 · 阿默斯特',
    quote: '被召回。',
    original: 'Called Back.',
    story: '生前深居简出，写下近 1800 首诗。临终前她给表妹的最后一封信只有两个词：“Little Cousins, Called Back. Emily.” 家人便将这两个词刻在白色大理石墓碑上。',
    imagery: '新英格兰午后半掩的白木窗，亚麻窗纱轻扬，窗台上一朵压干的小白花与折好的信笺，金光洒向窗外草地。',
    prompt: 'Sunlit 19th-century New England white wooden window slightly ajar, sheer ivory linen curtain billowing, pressed white wildflower and folded letter on sill, golden meadow light, fine-art painting, no text',
    image: 'assets/unit4/aigc/dickinson_called_back.jpg',
    font: 'serif',
    color: 'ivory',
    ornament: 'circle'
  },
  {
    id: 'celeb-boltzmann',
    author: '路德维希·玻尔兹曼（Ludwig Boltzmann）',
    year: '1906 · 维也纳',
    quote: 'S = k log W',
    original: 'S = k log W（玻尔兹曼熵公式）',
    story: '奥地利统计物理学奠基人，生前因原子论饱受质疑。逝世后学界将他最核心的熵公式刻在维也纳中央公墓碑顶——秩序终将归于热寂，而公式留在了时间里。',
    imagery: '温润石台上的透明晶格缓缓散作无数金色微尘，升腾融入深蓝暮色与维也纳星穹。',
    prompt: 'Delicate crystalline geometric prism on a warm stone ledge gently dispersing into luminous golden dust motes rising into a twilight indigo starry sky, poetic fine-art painting, no text',
    image: 'assets/unit4/aigc/boltzmann_entropy.jpg',
    font: 'sans',
    color: 'mist',
    ornament: 'star'
  },
  {
    id: 'celeb-wilde',
    author: '奥斯卡·王尔德（Oscar Wilde）',
    year: '1900 · 巴黎',
    quote: '异乡人的泪水将注满怜悯那久已破碎的瓮；为他哀悼的皆是放逐者，而放逐者永远哀悼。',
    original: "And alien tears will fill for him / Pity's long-broken urn, / For his mourners will be outcast men, / And outcasts always mourn.",
    story: '碑文节选自其狱中长诗《瑞丁监狱之歌》。晚年流亡巴黎，却以最华丽而孤傲的诗行写下对被放逐者的深沉同情。',
    imagery: '巴黎雨后银蓝暮色中的石板路，一只裂纹雪花石膏古瓮静置其间，一朵鲜明绿康乃馨与晶莹雨露依偎在旁。',
    prompt: 'Antique cracked alabaster urn resting on rain-dampened Parisian cobblestones in silver-blue twilight mist, a single vivid green carnation and glistening dewdrops beside it, painterly fine-art still life, no text',
    image: 'assets/unit4/aigc/wilde_broken_urn.jpg',
    font: 'longcang',
    color: 'rose',
    ornament: 'sprig'
  },
  {
    id: 'celeb-frost',
    author: '罗伯特·弗罗斯特（Robert Frost）',
    year: '1963 · 佛蒙特',
    quote: '我与世界有过一场情人的争吵。',
    original: "I had a lover's quarrel with the world.",
    story: '节选自其 1941 年诗作《今夜的课》。既不粉饰世间的粗粝，也始终带着亲密与眷恋回望人间。',
    imagery: '佛蒙特金秋黄昏的乡间小路，银白桦树与琥珀色枫叶掠过青苔石墙，暖光带着微涩的温柔洒满大地。',
    prompt: 'Golden-hour autumn Vermont country path beside a low mossy dry-stone wall, slender white birch trees and amber maple leaves glowing in warm dusk sunlight, fine-art landscape painting, no text',
    image: 'assets/unit4/aigc/frost_lovers_quarrel.jpg',
    font: 'xiaowei',
    color: 'straw',
    ornament: 'sprig'
  },
  {
    id: 'celeb-borges',
    author: '豪尔赫·路易斯·博尔赫斯（Jorge Luis Borges）',
    year: '1986 · 日内瓦',
    quote: '切莫畏惧。',
    original: 'And ne forhtedon na（古英语《莫尔登战役》诗句）',
    story: '石碑正面刻古英语“切莫畏惧”与七位战士，背面刻古诺斯语诗句与一艘维京长船——这位失明的图书馆馆长，把死亡视作一场奔赴未知海域的安静远航。',
    imagery: '古典木质拱廊图书馆的尽头无缝敞开向月色银白峡湾，一叶维京长船在静谧星夜下从容滑行。',
    prompt: 'Classical warm-wood arched library corridor opening seamlessly onto a calm moonlit silver northern fjord, solitary wooden Viking longship gliding peacefully under starry sky, literary fine-art illustration, no text',
    image: 'assets/unit4/aigc/borges_fjord_library.jpg',
    font: 'maocao',
    color: 'mist',
    ornament: 'star'
  },
  {
    id: 'celeb-shen',
    author: '沈从文',
    year: '1988 · 湖南凤凰',
    quote: '照我思索，能理解“我”；照我思索，可认识“人”。',
    original: '正面手迹：“照我思索，能理解‘我’；照我思索，可认识‘人’。” 背面：“一个士兵要不战死沙场，便是回到故乡。”',
    story: '骨灰安葬于凤凰古城听涛山，一块天然五彩巨石立于野草与沱江水雾之间，与他一生书写的湘西土地融为一体。',
    imagery: '湘西清晨薄雾中的碧绿沱江畔，五彩天然石碑静卧青草与野花间，远山与吊脚楼在晨曦里若隐若现。',
    prompt: 'Poetic West Hunan Fenghuang riverside morning, weathered five-toned natural boulder nestled in lush green grass and wildflowers beside misty emerald Tuojiang river, faint stilt houses in warm dawn fog, contemporary ink and mineral painting, no text',
    image: 'assets/unit4/aigc/shen_xiangxi_stone.jpg',
    font: 'mashan',
    color: 'sage',
    ornament: 'circle'
  }
];

export const AIGC_LIBRARY = [
  ...CELEBRITY_EPITAPHS.map(c => ({
    id: c.id,
    title: c.author.split('（')[0] + ' · 意象',
    url: c.image,
    imagery: c.imagery,
    prompt: c.prompt,
    keywords: [c.author, c.quote, c.original]
  })),
  {
    id: 'aigc-marigold',
    title: '芳草与万寿菊小径',
    url: 'assets/unit4/aigc/marigold_spring.jpg',
    imagery: '春风拂过开满万寿菊与野草的暖阳小径，花瓣沿着远方微微发光。',
    prompt: 'Sunlit spring meadow path lined with warm glowing marigold petals and fresh green grass at golden hour, gentle breeze, museum fine-art oil painting, no text',
    keywords: ['花', '草', '春', '夏', '阳光', '太阳', '路', '开心', '笑', '吃饭', '炒饭', '温柔', '新生', '芳草']
  },
  {
    id: 'aigc-ditan',
    title: '地坛古柏与暖阳红墙',
    url: 'assets/unit4/aigc/ditan_tree.jpg',
    imagery: '斑驳红墙旁一棵历经风雨的古柏，午后阳光穿过树影落在安静石阶上。',
    prompt: 'Ancient cypress tree beside a weathered warm red courtyard wall at Ditan Park in soft afternoon sunlight, dappled shadows on stone flagstones, contemplative museum painting, no text',
    keywords: ['树', '墙', '时间', '岁月', '老', '家', '归', '安', '静', '节日', '地坛', '人间', '红墙']
  }
];

export const CONTEMPORARY_SCANS = [
  {
    id: 'scan-01',
    code: 'U4-S01',
    title: '「假寐，盖以诱敌」',
    quote: '假寐，盖以诱敌。',
    url: '01_展品清单与数据台账/照片素材/便签扫描档案/scan_01_jiamei.jpg',
    desc: '以举重若轻的古文冷幽默消解死亡的沉重，是当代年轻人面对生命有限时的机智自嘲。'
  },
  {
    id: 'scan-02',
    code: 'U4-S02',
    title: '「我爱吃炒饭！I ♥ CF」',
    quote: '我爱吃炒饭！I ♥ CF',
    url: '01_展品清单与数据台账/照片素材/便签扫描档案/scan_02_chaofan.jpg',
    desc: '在空白纸上认真写下对炒饭的热爱，并手绘小花与边框——最平凡的日常烟火，往往最接近一个人的真实生命。'
  },
  {
    id: 'scan-03',
    code: 'U4-S03',
    title: '「死亡从不是终点，而是下一场新生」',
    quote: '死亡从不是终点，而是下一场新生。',
    url: '01_展品清单与数据台账/照片素材/便签扫描档案/scan_03_xinsheng.jpg',
    desc: '温柔笃定的当代生命观，直接呼应本单元“野火烧不尽，春风吹又生”的策展主题。'
  },
  {
    id: 'scan-04',
    code: 'U4-S04',
    title: '「为这人间留白的夕霞」',
    quote: '为这人间留白的夕霞。',
    url: '01_展品清单与数据台账/照片素材/便签扫描档案/scan_04_xixia.jpg',
    desc: '工整竖排手写，把离别比作傍晚天空里一片留白的晚霞，充满东方诗意。'
  },
  {
    id: 'scan-05',
    code: 'U4-S05',
    title: '「我好怕天边洪流」',
    quote: '我好怕天边洪流，却仍向远方走去。',
    url: '01_展品清单与数据台账/照片素材/便签扫描档案/scan_05_hongliu.jpg',
    desc: '坦诚写下对未知的脆弱与敬畏，展现普通人最真实细腻的内心独白。'
  },
  {
    id: 'scan-06',
    code: 'U4-S06',
    title: '「WITH LOVE · 手绘野花环」',
    quote: 'WITH LOVE',
    url: '01_展品清单与数据台账/照片素材/便签扫描档案/scan_06_withlove.jpg',
    desc: '仅用几笔轻盈的野花环绕两个英文词，直接启发了本单元互动工坊的“自由涂鸦画板”功能。'
  }
];

export const INSPIRATION_PROMPTS = [
  '如果有一天我不在了，请记得我很喜欢傍晚的微风与一碗热腾腾的蛋炒饭。',
  '此生如夏花般来过，也如秋叶般从容告别。',
  '别为我流太多泪，去晒晒太阳、听听雨声吧。',
  '我曾认真爱过人间的一草一木、一蔬一饭。',
  '假寐片刻，醒来仍是春风吹又生。'
];

export function recommendFont(text = '') {
  if (/[a-zA-Z0-9=+]/.test(text) && text.length < 30) return 'sans';
  if (/炒饭|吃|哈哈|诱敌|开心|猫|狗|睡|玩/.test(text)) return 'kuaile';
  if (/水|雨|海|船|风|星|夜|月|雾/.test(text)) return 'longcang';
  if (/石|山|树|草|故乡|人间|归|茶|书/.test(text)) return 'mashan';
  if (/窗|花|晚霞|阳光|温柔|小事|记得/.test(text)) return 'xiaowei';
  return 'serif';
}

export function translateToPrompt(text = '') {
  const t = text.trim();
  if (!t) {
    const def = AIGC_LIBRARY.find(a => a.id === 'aigc-marigold');
    return { art: def, imagery: def.imagery, prompt: def.prompt, font: 'serif' };
  }
  const rules = [
    { re: /水|雨|海|江|河|泪|浪|滴/, id: 'celeb-keats' },
    { re: /窗|信|召回|白花|午后|房间|光/, id: 'celeb-dickinson' },
    { re: /星|宇宙|公式|物理|熵|微尘|逻辑|数字|科学/, id: 'celeb-boltzmann' },
    { re: /夜|巴黎|泪|放逐|玫瑰|康乃馨|破碎|孤独/, id: 'celeb-wilde' },
    { re: /秋|枫|路|世界|争吵|林|山谷|黄昏|晚霞/, id: 'celeb-frost' },
    { re: /书|图书馆|船|远航|迷宫|畏惧|梦|月/, id: 'celeb-borges' },
    { re: /故乡|石头|思索|湘西|青草|雾|晨|认识/, id: 'celeb-shen' },
    { re: /树|墙|岁月|时间|地坛|红墙|安静|老/, id: 'aigc-ditan' },
    { re: /花|草|春|夏|阳光|太阳|炒饭|吃|笑|新生|暖/, id: 'aigc-marigold' }
  ];
  let matched = null;
  for (const r of rules) {
    if (r.re.test(t)) { matched = AIGC_LIBRARY.find(a => a.id === r.id); break; }
  }
  if (!matched) {
    // deterministic poetic selection based on char sum
    let sum = 0;
    for (let i = 0; i < t.length; i++) sum += t.charCodeAt(i);
    matched = AIGC_LIBRARY[sum % AIGC_LIBRARY.length];
  }
  const imagery = `由「${t.slice(0, 22)}${t.length > 22 ? '…' : ''}」转译：${matched.imagery}`;
  const prompt = `${matched.prompt}, inspired by poetic epitaph mood, warm museum fine-art poster`;
  return { art: matched, imagery, prompt, font: recommendFont(t) };
}

const imageCache = new Map();
export function loadImage(url) {
  if (!url) return Promise.resolve(null);
  const resolved = asset(url);
  if (imageCache.has(resolved)) return imageCache.get(resolved);
  const p = new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = resolved;
  });
  imageCache.set(resolved, p);
  return p;
}

function wrapLines(ctx, text, maxWidth) {
  const lines = [];
  for (const para of String(text || '').split('\n')) {
    let line = '';
    for (const ch of para) {
      if (line && ctx.measureText(line + ch).width > maxWidth) {
        lines.push(line);
        line = ch;
      } else {
        line += ch;
      }
    }
    if (line || !para) lines.push(line);
  }
  return lines;
}

/**
 * Renders an exquisite museum-grade vertical art poster onto a canvas (default 780x1040).
 * Supports AIGC illustration, freehand doodle overlay, open-source Chinese fonts, paper grain, and editorial footer.
 */
export async function renderPosterCanvas(canvas, note) {
  const w = canvas.width || 780;
  const h = canvas.height || 1040;
  const ctx = canvas.getContext('2d');
  const theme = PAPER_THEMES[note.color] || PAPER_THEMES.ivory;
  const fontObj = UNIT4_FONTS[note.font] || UNIT4_FONTS.serif;

  // 1. Warm museum paper base + subtle fiber grain
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 3600; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.09)' : 'rgba(72,62,46,0.06)';
    ctx.fillRect((i * 29771) % w, (i * 9967) % h, 1 + (i % 3), 1);
  }

  // 2. Refined double editorial border
  const pad = Math.round(w * 0.055);
  ctx.strokeStyle = theme.frame;
  ctx.lineWidth = Math.max(1.5, w * 0.0025);
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  ctx.strokeStyle = 'rgba(70,66,54,0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(pad + 8, pad + 8, w - (pad + 8) * 2, h - (pad + 8) * 2);

  // 3. Top editorial header
  const innerX = pad + Math.round(w * 0.045);
  const innerW = w - innerX * 2;
  ctx.fillStyle = theme.accent;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.font = `${Math.round(w * 0.022)}px "Microsoft YaHei", sans-serif`;
  ctx.fillText('WHERE LIFE IS FINITE  /  芳草年年', innerX, pad + Math.round(h * 0.026));
  ctx.textAlign = 'right';
  const mark = { plain: '◦', sprig: '❧', star: '✦', circle: '◌' }[note.ornament] || '❧';
  ctx.font = `${Math.round(w * 0.036)}px Georgia, serif`;
  ctx.fillText(mark, w - innerX, pad + Math.round(h * 0.02));
  ctx.textAlign = 'left';

  // 4. Framed AIGC Artwork / Doodle area
  const artY = pad + Math.round(h * 0.072);
  const artH = Math.round(h * 0.51);
  const hasArt = Boolean(note.image?.url || note.doodle);

  if (hasArt) {
    // Subtle mat shadow
    ctx.fillStyle = 'rgba(42,38,30,0.12)';
    ctx.fillRect(innerX + 5, artY + 6, innerW, artH);
    ctx.fillStyle = '#faf7f0';
    ctx.fillRect(innerX, artY, innerW, artH);

    const mat = Math.round(w * 0.018);
    const ix = innerX + mat, iy = artY + mat, iw = innerW - mat * 2, ih = artH - mat * 2;

    if (note.image?.url) {
      const img = await loadImage(note.image.url);
      if (img) {
        const scale = Math.max(iw / img.width, ih / img.height);
        const dw = img.width * scale, dh = img.height * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(ix, iy, iw, ih);
        ctx.clip();
        ctx.drawImage(img, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
        ctx.restore();
      }
    } else {
      ctx.fillStyle = '#f5f1e7';
      ctx.fillRect(ix, iy, iw, ih);
    }

    if (note.doodle) {
      const dImg = await loadImage(note.doodle);
      if (dImg) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(ix, iy, iw, ih);
        ctx.clip();
        ctx.drawImage(dImg, ix, iy, iw, ih);
        ctx.restore();
      }
    }

    ctx.strokeStyle = 'rgba(65,58,48,0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ix, iy, iw, ih);
  }

  // 5. Epitaph Typography
  const textStartY = hasArt ? artY + artH + Math.round(h * 0.042) : pad + Math.round(h * 0.22);
  const quoteText = note.text || '把你想被记住的一件小事写在这里。';
  const baseSize = quoteText.length <= 16 ? Math.round(w * 0.062) : quoteText.length <= 42 ? Math.round(w * 0.046) : Math.round(w * 0.036);
  ctx.fillStyle = theme.ink;
  ctx.font = `${baseSize}px ${fontObj.family}`;
  ctx.textAlign = 'left';
  const lineH = Math.round(baseSize * 1.52);
  const lines = wrapLines(ctx, quoteText, innerW);
  const maxLines = hasArt ? 4 : 8;
  lines.slice(0, maxLines).forEach((ln, idx) => {
    const out = idx === maxLines - 1 && lines.length > maxLines ? ln.slice(0, -1) + '…' : ln;
    ctx.fillText(out, innerX, textStartY + idx * lineH);
  });

  // Optional original foreign quote for celebrity posters
  if (note.original) {
    const origY = textStartY + Math.min(lines.length, maxLines) * lineH + Math.round(h * 0.012);
    ctx.fillStyle = theme.accent;
    ctx.font = `italic ${Math.round(w * 0.023)}px Georgia, "Noto Serif SC", serif`;
    const oLines = wrapLines(ctx, note.original, innerW);
    oLines.slice(0, 2).forEach((ln, idx) => {
      ctx.fillText(ln, innerX, origY + idx * Math.round(w * 0.034));
    });
  }

  // 6. Footer rule, signature & gallery seal
  const footY = h - pad - Math.round(h * 0.075);
  ctx.strokeStyle = theme.frame;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(innerX, footY - 12);
  ctx.lineTo(w - innerX, footY - 12);
  ctx.stroke();

  const sig = note.author || (note.demo ? '芳草年年 · 展厅典藏' : (!note.anonymous && note.name) || '匿名访客');
  ctx.fillStyle = theme.ink;
  ctx.font = `${Math.round(w * 0.026)}px "Noto Serif SC", serif`;
  ctx.fillText('— ' + sig, innerX, footY);

  ctx.fillStyle = theme.accent;
  ctx.font = `${Math.round(w * 0.019)}px "Microsoft YaHei", sans-serif`;
  const subMeta = note.year || (note.image?.label ? `意象配图 · ${note.image.label}` : '在生命有限的地方 · 纪念海报');
  ctx.fillText(subMeta, innerX, footY + Math.round(h * 0.032));

  // Minimalist olive-vermilion seal on bottom right
  const sealSize = Math.round(w * 0.056);
  const sx = w - innerX - sealSize;
  const sy = footY - 2;
  ctx.strokeStyle = '#8b4a3a';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(sx, sy, sealSize, sealSize);
  ctx.fillStyle = '#8b4a3a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${Math.round(sealSize * 0.38)}px "Noto Serif SC", serif`;
  ctx.fillText('芳草', sx + sealSize / 2, sy + sealSize * 0.34);
  ctx.fillText('年年', sx + sealSize / 2, sy + sealSize * 0.70);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
}
