import records from './collection.json';
import originalDisplays from './exhibits.json';

export const collectionParts = [
  { id: 1, title: '逝者的自述', room: '空梁落月' },
  { id: 2, title: '生者的追忆', room: '空梁落月' },
  { id: 3, title: '落红如雨' },
  { id: 4, title: '芳草年年' },
];

const scanMediaById = {
  'part-4-08': { kind: 'image', url: 'assets/unit4/scans/scan_01_jiamei.jpg', label: 'U4-S01 · 假寐，盖以诱敌', category: '手写便签高清扫描件' },
  'part-4-09': { kind: 'image', url: 'assets/unit4/scans/scan_02_chaofan.jpg', label: 'U4-S02 · 我爱吃炒饭！I ♥ CF', category: '手写便签高清扫描件' },
  'part-4-10': { kind: 'image', url: 'assets/unit4/scans/scan_03_xinsheng.jpg', label: 'U4-S03 · 死亡从不是终点，而是下一场新生', category: '手写便签高清扫描件' },
  'part-4-11': { kind: 'image', url: 'assets/unit4/scans/scan_04_xixia.jpg', label: 'U4-S04 · 为这人间留白的夕霞', category: '手写便签高清扫描件' },
  'part-4-12': { kind: 'image', url: 'assets/unit4/scans/scan_05_hongliu.jpg', label: 'U4-S05 · 我好怕天边洪流', category: '手写便签高清扫描件' },
  'part-4-13': { kind: 'image', url: 'assets/unit4/scans/scan_06_withlove.jpg', label: 'U4-S06 · WITH LOVE 手绘野花环', category: '手写便签高清扫描件' },
};

const interpretations = {
  'part-1-01': ['farewell-dawn','破晓前的信','通过白帕、封缄与晨光，想象写信人与收信人之间的距离。'],
  'part-2-24': ['remembered-chair','空椅和杯子','用空椅、茶杯与窗光呈现悼文反复拾起的日常细节。'],
  'part-3-10': ['language-shadow','字句的阴影','用叠覆的纸与阴影，引出医学描述和比喻之间的差异。'],
};

const review = import.meta.env.DEV && new URLSearchParams(location.search).has('review');
export const collection = records.map(({ reviewMedia, ...record }) => {
  const scanMedia = scanMediaById[record.id];
  const media = [...record.media];
  if (scanMedia && !media.some(m => m.url === scanMedia.url)) media.push(scanMedia);
  else if (review && reviewMedia) media.push(reviewMedia);
  if(Object.hasOwn(interpretations,record.id)){
    const [file,label,description]=interpretations[record.id];
    const art={kind:'image',url:`assets/collection/${file}.webp`,label,category:'AIGC 策展意象',
      source:'课程项目使用 GPT Image 生成',credit:'策展团队',license:'项目生成图像'};
    return {...record,media:[art,...media],wallMedia:[art],interpretation:description};
  }
  return { ...record, media };
});

const byId = new Map(collection.map(item => [item.id, item]));
const replacements = new Map([
  ['first-panel', 'part-1-01'],
  ['memory-writing', 'part-2-24'],
  ['sontag', 'part-3-10'],
]);
const noteArchives = {
  'modern-scans-a': ['part-4-08','part-4-09','part-4-10'],
  'modern-scans-b': ['part-4-11','part-4-12','part-4-13'],
};

export const displays = originalDisplays.map(original => {
  const id = replacements.get(original.id);
  if(id)return {...byId.get(id),display:original.display};
  if(original.id==='farewell-reading'){
    return {...original, relatedExhibits:['part-1-01','part-1-02','part-2-01'].map(key=>byId.get(key))};
  }
  if(original.id==='salome'){
    const relatedExhibits=['part-3-03','part-3-04'].map(key=>byId.get(key));
    return {
      ...original, author:'奥布里·比亚兹莱',
      category:'并读展签', statusLabel:'并读导览',
      description:'从《孔雀裙》读到《高潮》，看比亚兹莱怎样用同样的黑白线条，引导我们观看两种截然不同的场面。',
      text:'先沿《孔雀裙》的长裙轮廓向下看。羽眼纹逐渐占据画面，人物的视线仍悬在上方。再移向《高潮》：大片空白隔开两张脸，飘起的发丝把目光带回即将发生的接触。\n\n两幅插画都取自王尔德的《莎乐美》。在戏剧中，场面随对白和动作推进。纸页上的画面停在一个瞬间，观看的时间由读者决定。你在哪一幅前停得更久？',
      source:'课程项目策展撰写；原作版本见下列图版条目',
      license:'并读文字为项目原创，图版为公有领域',
      relatedExhibits,
      media:relatedExhibits.flatMap(item=>item.media.filter(m=>m.kind==='image' && m.license)),
    };
  }
  if(original.id==='wall-guide'){
    const shen=byId.get('part-4-07');
    return {...original, inscription:shen.inscription, relatedExhibits:[shen]};
  }
  if(Object.hasOwn(noteArchives,original.id)){
    return {...original, statusLabel:'高清扫描件',
      relatedExhibits:noteArchives[original.id].map(key=>byId.get(key))};
  }
  return original;
});

const scroll=byId.get('part-2-01');
displays.push({
  ...scroll,
  wallMedia:scroll.media.filter(media=>media.kind==='image'),
  display:{wall:'north',along:.326,y:1.68,width:2.14,height:.54},
});

displays.push({
  id: 'east-epitaphs-overview',
  unit: 'unit4',
  title: '跨越时空的告别 · 七则名人墓志铭',
  type: 'text',
  author: '单元四策展 · 牛奕为',
  status: 'original',
  category: '东墙导览',
  description: '七位跨越不同时代与地域的写作者与科学家，在生命终点前留下的只言片语。',
  text: '从济慈的水上之名、狄金森的“被召回”、玻尔兹曼的熵公式，到王尔德的破碎之瓮、弗罗斯特与世界的争吵、博尔赫斯的“切莫畏惧”与沈从文的故乡思索——东墙的七幅画面，将他们留给世间的告别文字转译为可以凝视的风景。',
  inscriptionHeader: '芳草年年　/　跨越时空的告别',
  inscription: '七则墓志铭，七种回望世界的方式',
  inscriptionFooter: '当告别化作文字与意象',
  source: '《在生命有限的地方》单元四策展撰文',
  license: '项目原创文字',
  relatedExhibits: ['part-4-01','part-4-02','part-4-03','part-4-04','part-4-05','part-4-06','part-4-07'].map(key=>byId.get(key)),
  display: {wall: 'east', along: .45, y: 2.86, width: 2.9, height: .88},
});
