import records from './collection.json';
import {calibration} from './layout.js';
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

const review = import.meta.env.DEV && new URLSearchParams(location.search).has('review');
export const collection = records.map(({reviewMedia,...record}) => {
  const media=[...record.media];
  const scan=scanMediaById[record.id];
  if(scan)media.push(scan);
  if(review && reviewMedia && !scan)media.push(reviewMedia);
  return {...record,media};
});

const byId=new Map(collection.map(item=>[item.id,item]));
const exhibit=key=>byId.get('part-'+key);
const related=keys=>keys.map(exhibit);

// Link the works across rooms without changing their catalogue numbers.
for(const group of [
  ['1-01','1-02'],['1-05','1-06','1-08'],
  ['2-01','2-03','2-05'],['2-10','3-19'],
  ['2-18','2-19','3-20'],['2-20','2-21'],['2-24','2-25'],
  ['3-01','3-02','3-08','3-09'],['3-07','3-05','3-06'],
  ['3-11','3-17','3-18'],['3-21','3-22']
]){
  for(const key of group)exhibit(key).relatedExhibits=related(group.filter(id=>id!==key));
}

export const displays=originalDisplays.map(original=>{
  if(original.record){
    const {record,id,...mount}=original;
    return {...byId.get(record),...mount};
  }
  if(original.id==='wall-guide'){
    return {...original,inscription:exhibit('4-07').inscription,relatedExhibits:related(['4-07'])};
  }
  if(original.related){
    return {...original,relatedExhibits:related(original.related),
      panels:original.panels?.map(exhibit)};
  }
  return original;
});

const scroll=exhibit('2-01');
displays.push({...scroll,display:{wall:'north',along:(307.5-5)/1037,y:1.8,width:5.56,height:3.46}});

// A print follows its host wall. Width is measured along the wall in metres.
function hang(key,wall,side,along,width,height,printTitle,{offset=0,y=1.61,...options}={}){
  displays.push({...exhibit(key),printTitle,...options,
    display:{wall,side,along,width,height,offset,y}});
}

// Letters and the people who wrote them, around the two reading alcoves.
hang('1-01','lower-first',-1,.105,1.38,1.69,'林觉民',{plate:1});
hang('1-03','lower-first',-1,.318,1.83,1.57,'斯科特在埃文斯角');
hang('1-12','lower-first',-1,.717,1.28,1.65,'诺贝尔的遗嘱');
hang('1-13','lower-first',-1,.912,1.65,1.23,'路桂军的生前告别',
  {offset:.06});
hang('1-07','lower-return',1,.61,1.58,1.51,'汉娜·威尔克《Intra-Venus》图录');
hang('1-04','lower-arc',-1,.755,1.66,1.48,'河口博次的机上遗书');
hang('1-06','lower-second',-1,.17,1.87,1.44,'求救通话',{sidePortrait:true});
hang('1-08','lower-second',-1,.83,1.87,1.44,'临终访谈',{sidePortrait:true});
hang('1-11','lower-second',1,.162,1.82,1.54,'张沐辰《呼吸》');

// Portraits, books and paired literary landscapes along the curved aisle.
hang('2-24','upper-west',-1,.17,1.45,1.50,'陈朗《请君重作醉歌行》',
  {printCaption:'徐晓宏在耶鲁，2009 年暮春　陈朗摄'});
hang('2-25','upper-west',-1,.44,1.04,1.50,'密歇根大学《纪念徐晓宏》');
hang('2-03','upper-west',-1,.79,1.06,1.66,'袁枚《祭妹文》',
  {darkMat:true,printCaption:'余捉蟋蟀，汝奋臂出其间。'});
hang('2-08','upper-arc-a',1,.285,1.19,1.65,'元稹《遣悲怀》其二　硬笔抄本');
hang('2-10','upper-arc-a',1,.765,1.36,1.72,'归有光《项脊轩志》',
  {printCaption:'庭有枇杷树，吾妻死之年所手植也，今已亭亭如盖矣。'});
hang('2-20','upper-arc-b',1,.14,1.36,1.72,'查尔斯·达尔文',{plate:1});
hang('2-20','upper-arc-b',1,.351,1.55,1.86,'安妮，1849年',{offset:.115});
hang('2-21','upper-arc-b',1,.54,1.37,1.72,'艾玛·达尔文');
hang('2-18','upper-arc-b',1,.706,1.28,1.68,'苏轼《亡妻王氏墓志铭》');
hang('2-19','upper-arc-b',1,.89,1.18,1.68,'《江城子》　胡维平书');
hang('2-11','upper-arc-b',-1,.702,1.46,1.54,'李梦阳《封宜人亡妻左氏墓志铭》',
  {printCaption:'妻亡，而予然后知吾妻也。'});
hang('2-05','upper-arc-b',-1,.57,1.04,1.57,'朱自清《给亡妇》',{darkMat:true});

// Pair each literary source with its image. Extra mounts share a catalogue entry.
hang('3-01','third-diagonal-north',1,.5,.96,1.48,'《玫瑰之魂》');
hang('3-02','third-diagonal-south',1,.55,3.18,1.96,'王后的讲述',{arrangement:'hamlet'});
hang('3-02','third-south-return',-1,.30,2.33,1.59,'《奥菲莉娅》');
hang('3-07','third-south-return',-1,.878,.88,1.05,'玛丽·杜普莱西');
hang('3-07','utility',-1,.235,1.39,1.01,'《茶花女遗事》',{arrangement:'camellia'});

// Both leaves meet on the same binding. Facing this wall, left is east.
const utilityLength=37/calibration.pixelsPerZ+45/calibration.pixelsPerX;
const spreadCentre=1-22.5/calibration.pixelsPerX/utilityLength;
hang('3-05','utility',-1,spreadCentre+.39/utilityLength,.78,1.17,'《恶之花》初版',{arrangement:'left'});
hang('3-06','utility',-1,spreadCentre-.39/utilityLength,.78,1.17,'《腐尸》法文书页',{arrangement:'right'});
hang('3-11','restrooms',-1,.448,1.38,1.55,'《病孩》　1885—1886');
hang('3-17','restrooms',-1,.349,1.48,1.55,'《病孩》　1896');
hang('3-18','restrooms',-1,.25,1.38,1.55,'《病孩》　1927');
displays.push({...exhibit('3-11'),display:{fixture:'munch-case'},arrangement:'manuscript'});

// The low blossom table sits below the novel. Preserve sightlines above it.
const north=x=>(x-5)/1037;
hang('3-08','north',1,north(663),1.7,1.99,'《葬花吟》',{arrangement:'honglou'});
hang('3-08','north',1,north(694),.65,.89,'葬花',{y:2.18});
hang('3-09','north',1,north(694),.65,.86,'焚稿',{y:1.10});
hang('3-19','north',1,north(720.5),1.13,2.18,'庭院与枇杷树',{arrangement:'scroll'});
hang('3-20','north',1,north(752.5),1.13,2.18,'明月与松冈',{arrangement:'scroll'});
hang('3-21','north',1,north(784),1.16,2.04,'《到灯塔去》',{arrangement:'brackets'});
hang('3-22','north',1,north(814.5),1.10,1.29,'阳光下飞舞的尘埃');

displays.push({
  ...exhibit('4-01'),
  inscriptionHeader:'约翰·济慈　/　临终拟定的碑文',
  inscription:'Here lies One Whose Name was writ in Water.',
  inscriptionFooter:'此地长眠者，声名水上书',
  display:{wall:'east',along:.45,y:2.86,width:3.8,height:.88}
});
