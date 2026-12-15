import records from './collection.json';
import originalDisplays from './exhibits.json';

export const collectionParts = [
  { id: 1, title: '逝者的自述', room: '空梁落月' },
  { id: 2, title: '生者的追忆', room: '空梁落月' },
  { id: 3, title: '落红如雨' },
  { id: 4, title: '芳草年年' },
];

const scanMediaById = {
  'part-4-08': { kind: 'image', url: 'assets/unit4/scans/scan_01_jiamei.jpg', label: '假寐，盖以诱敌', category: '手写便签高清扫描件' },
  'part-4-09': { kind: 'image', url: 'assets/unit4/scans/scan_02_chaofan.jpg', label: '我爱吃炒饭！I ♥ CF', category: '手写便签高清扫描件' },
  'part-4-10': { kind: 'image', url: 'assets/unit4/scans/scan_03_xinsheng.jpg', label: '死亡从不是终点，而是下一场新生', category: '手写便签高清扫描件' },
  'part-4-11': { kind: 'image', url: 'assets/unit4/scans/scan_04_xixia.jpg', label: '为这人间留白的夕霞', category: '手写便签高清扫描件' },
  'part-4-12': { kind: 'image', url: 'assets/unit4/scans/scan_05_hongliu.jpg', label: '我好怕天边洪流', category: '手写便签高清扫描件' },
  'part-4-13': { kind: 'image', url: 'assets/unit4/scans/scan_06_withlove.jpg', label: 'WITH LOVE 手绘野花环', category: '手写便签高清扫描件' },
};

const interpretations = {
  'part-1-01': ['farewell-dawn','破晓前的信'],
  'part-2-24': ['remembered-chair','空椅和杯子'],
  'part-2-17': ['ditan_tree','地坛的树'],
  'part-3-10': ['language-shadow','字句的阴影'],
};

const review = import.meta.env.DEV && new URLSearchParams(location.search).has('review');
export const collection = records.map(({reviewMedia,...record}) => {
  const media=[...record.media];
  const scan=scanMediaById[record.id];
  if(scan)media.push(scan);
  if(interpretations[record.id]){
    const [file,label]=interpretations[record.id];
    const url=file==='ditan_tree'?'assets/unit4/aigc/ditan_tree.jpg':`assets/collection/${file}.webp`;
    media.push({kind:'image',url,label,category:'AI 意象画'});
  }
  if(review && reviewMedia && !scan)media.push(reviewMedia);
  return {...record,media};
});

const byId=new Map(collection.map(item=>[item.id,item]));
const exhibit=key=>byId.get('part-'+key);
const related=keys=>keys.map(exhibit);

// Link the works across rooms without changing their catalogue numbers.
for(const group of [
  ['1-01','1-02'],['1-05','1-06','1-08'],['1-09','1-10'],
  ['2-01','2-02','2-03'],['2-08','2-16'],['2-10','3-19'],
  ['2-18','2-19','3-20'],['2-20','2-21'],['2-24','2-25'],
  ['3-01','3-02'],['3-05','3-06'],['3-08','3-09'],['3-11','3-17','3-18'],['3-21','3-22']
]){
  for(const key of group)exhibit(key).relatedExhibits=related(group.filter(id=>id!==key));
}

export const displays=originalDisplays.map(original=>{
  if(original.record){
    const {record,id,...mount}=original;
    return {...byId.get(record),...mount};
  }
  if(original.related)return {...original,relatedExhibits:related(original.related)};
  if(original.id==='salome'){
    const relatedExhibits=related(['3-03','3-04']);
    return {...original,author:'奥布里·比亚兹莱',year:'1893—1894年',
      text:'《孔雀裙》的长裙轮廓从上方一路垂下，羽眼纹逐渐占据画面，人物的视线仍悬在上方。《高潮》里，大片空白隔开两张脸，飘起的发丝把目光带回即将发生的接触。\n\n两幅插画都取自王尔德的《莎乐美》。在舞台上，场面随对白和动作推进。在纸页上，时间停在了一个瞬间。你在哪一幅前停得更久？',
      relatedExhibits,media:relatedExhibits.map(item=>item.media.find(m=>m.kind==='image'))};
  }
  if(original.id==='wall-guide'){
    return {...original,inscription:exhibit('4-07').inscription,relatedExhibits:related(['4-07','4-14'])};
  }
  if(original.id==='modern-scans-a')return {...original,relatedExhibits:related(['4-08','4-09','4-10'])};
  if(original.id==='modern-scans-b')return {...original,relatedExhibits:related(['4-11','4-12','4-13'])};
  return original;
});

const scroll=exhibit('2-01');
displays.push({...scroll,wallMedia:scroll.media.filter(m=>m.kind==='image'),
  display:{wall:'north',along:.326,y:1.68,width:2.14,height:.54}});

// A print follows its host wall. Width is measured along the wall in metres.
function hang(key,wall,side,along,width,height,printTitle,{offset=0,...options}={}){
  displays.push({...exhibit(key),printTitle,...options,
    display:{wall,side,along,width,height,offset,y:1.61}});
}

// Letters and the people who wrote them, around the two reading alcoves.
hang('1-01','lower-first',-1,.105,1.38,1.69,'林觉民',{plate:1});
hang('1-03','lower-first',-1,.318,1.83,1.57,'斯科特在埃文斯角');
hang('1-12','lower-first',-1,.717,1.28,1.65,'诺贝尔的遗嘱');
hang('1-01','lower-first',-1,.912,1.55,1.52,'破晓前的信',{plate:2,offset:.06});
hang('1-09','lower-return',1,.61,1.58,1.42,'广志爷爷的临终遗笔',
  {lines:['信封和老黄历','留下最后的笔迹'],credit:'广志爷爷的临终遗笔'});
hang('1-04','lower-arc',-1,.755,1.66,1.46,'河口博次的机上遗书',
  {lines:['一九八五年八月十二日','手帐上的家书'],credit:'河口博次　日本航空123号航班'});
hang('1-06','lower-second',-1,.158,1.85,1.48,'Melissa Doi 的求救通话',
  {lines:['电话那头','有人在听'],credit:'Melissa Doi　纽约，2001年9月11日'});
hang('1-08','lower-second',-1,.884,1.35,1.48,'唐纳德·洛的临终访谈',
  {lines:['生命的最后八天','还能决定什么？'],credit:'唐纳德·洛的临终访谈'});
hang('1-11','lower-second',1,.162,1.82,1.45,'张沐辰《呼吸》',
  {lines:['呼吸','靠近时，节律会改变'],credit:'张沐辰　互动装置'});

// Portraits, books and paired literary landscapes along the curved aisle.
hang('2-17','upper-west',-1,.315,1.7,1.62,'史铁生《我与地坛》');
hang('2-03','upper-west',-1,.79,1.46,1.52,'袁枚《祭妹文》',
  {lines:['余捉蟋蟀，','汝奋臂出其间。'],credit:'袁枚　《祭妹文》'});
hang('2-08','upper-arc-a',1,.285,1.48,1.56,'元稹《遣悲怀》',
  {lines:['衣裳已施行看尽，','针线犹存未忍开。'],credit:'元稹　《遣悲怀三首》其二'});
hang('3-19','upper-arc-a',1,.765,1.36,1.52,'庭有枇杷树');
hang('2-20','upper-arc-b',1,.14,1.36,1.72,'查尔斯·达尔文',{plate:1});
hang('2-20','upper-arc-b',1,.351,1.55,1.86,'安妮，1849年',{offset:.115});
hang('2-21','upper-arc-b',1,.54,1.37,1.72,'艾玛·达尔文');
hang('2-18','upper-arc-b',1,.706,1.28,1.68,'苏轼《亡妻王氏墓志铭》');
hang('3-20','upper-arc-b',1,.89,1.58,1.52,'明月夜，短松冈');
hang('2-02','upper-arc-b',-1,.702,1.46,1.48,'韩愈《祭十二郎文》',
  {lines:['吾少孤，','及长，不省所怙。'],credit:'韩愈　《祭十二郎文》'});
hang('2-05','upper-arc-b',-1,.57,1.1,1.45,'朱自清《给亡妇》',
  {lines:['一只金镯，','几箱书。'],credit:'读朱自清《给亡妇》'});

// The paintings face the diagonal entry. The three Munch prints share one sightline.
hang('3-01','third-diagonal-north',1,.5,1.12,1.7,'《玫瑰之魂》');
hang('3-02','third-south-return',-1,.41,2.33,1.81,'《奥菲莉娅》');
hang('3-07','third-south-return',-1,.878,.94,1.32,'玛丽·杜普莱西');
hang('3-05','utility',-1,.744,1.02,1.61,'《恶之花》初版');
hang('3-11','restrooms',-1,.448,1.38,1.55,'《病孩》　1885—1886');
hang('3-17','restrooms',-1,.349,1.48,1.55,'《病孩》　1896');
hang('3-18','restrooms',-1,.25,1.38,1.55,'《病孩》　1927');
hang('3-21','north',1,.577,1.04,1.6,'《到灯塔去》');
hang('3-22','north',1,.487,1.24,1.57,'阳光下飞舞的尘埃');

displays.push({
  id: 'east-epitaphs-overview',
  unit: 'unit4',
  title: '跨越时空的告别 · 七则名人墓志铭',
  type: 'text',
  author: '牛奕为',
  status: 'original',
  category: '东墙导览',
  description: '七座墓碑上，有人留下一个公式，有人留下一句诗，也有人没有留下自己的名字。',
  text: '从济慈的水上之名、狄金森的“被召回”、玻尔兹曼的熵公式，到王尔德的破碎之瓮、弗罗斯特与世界的争吵、博尔赫斯的“切莫畏惧”与沈从文的故乡思索——东墙的七幅画面，将他们留给世间的告别文字转译为可以凝视的风景。',
  inscriptionHeader: '芳草年年　/　跨越时空的告别',
  inscription: '七则墓志铭，七种回望世界的方式',
  inscriptionFooter: '当告别化作文字与意象',
  source: '《在生命有限的地方》单元四策展撰文',
  license: '项目原创文字',
  relatedExhibits: ['part-4-01','part-4-02','part-4-03','part-4-04','part-4-05','part-4-06','part-4-07'].map(key=>byId.get(key)),
  display: {wall: 'east', along: .45, y: 2.86, width: 2.9, height: .88},
});
