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

// Keep the original accession numbers. These groups drive both the wall titles
// and the catalogue, even where the walking order differs from the worksheet.
export const readingGroups=[
  {title:'两封家书',keys:['1-01','1-02']},
  {title:'最后的托付',keys:['1-03','1-04']},
  {title:'身后的安排',keys:['1-12','1-13']},
  {title:'身体的记录',keys:['1-07','1-11']},
  {title:'从书信到声音',keys:['1-05','1-06','1-08']},
  {title:'写给亲人的祭文',keys:['2-03','2-01']},
  {title:'家人与同事眼中的他',keys:['2-24','2-25']},
  {title:'她留下的日常',keys:['2-08','2-10']},
  {title:'父母笔下的安妮',keys:['2-20','2-21']},
  {title:'十年一梦',keys:['2-18','2-19']},
  {title:'写给亡妻',keys:['2-11','2-05']},
  {title:'两家的信',keys:['2-14','2-15']}
].map(({title,keys})=>({title,part:exhibit(keys[0]).part,items:related(keys)}));

// Some works also have a companion in the next room.
for(const group of [
  ...readingGroups.map(g=>g.items),
  ...[['2-10','3-19'],['2-18','2-19','3-20'],
    ['3-01','3-02','3-08','3-09'],['3-07','3-05','3-06'],
    ['3-11','3-17','3-18'],['3-21','3-22']].map(related)
]){
  for(const item of group){
    item.relatedExhibits=[...new Set([...(item.relatedExhibits??[]),...group.filter(other=>other!==item)])];
  }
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

const north=x=>(x-5)/1037;
const scroll=exhibit('2-01');
displays.push({...scroll,display:{wall:'north',along:(307.5-5)/1037,y:1.8,width:5.56,height:3.46}});

// In 空梁落月 the frames share a top edge, including across adjoining walls.
export const readingFrameTop=2.32;
const annieAndSuHeight=1.66;

// A print follows its host wall. Width is measured along the wall in metres.
function hang(key,wall,side,along,width,height,printTitle,{offset=0,y,...options}={}){
  const item=exhibit(key);
  y??=item.part<=2 ? readingFrameTop-height/2 : 1.61;
  displays.push({...item,printTitle,...options,
    display:{wall,side,along,width,height,offset,y}});
}

// On entering from the west, read from right to left along the desk.
hang('1-01','lower-first',-1,.310,1.94,1.57,'林觉民《与妻书》',{pair:['林觉民','致妻子陈意映']});
hang('1-02','lower-first',-1,.461,1.56,1.57,'赵云霄致女儿启明',
  {printCaption:'她写下这封信时，女儿还不识字。'});
hang('1-03','lower-first',-1,.608,1.37,1.57,'斯科特在埃文斯角',
  {printCaption:'他在南极写信，托付妻儿。'});
hang('1-04','lower-first',-1,.734,1.42,1.57,'河口博次的机上遗书',
  {printCaption:'手帐里，留给家人的几行字。'});
hang('1-12','lower-first',-1,.911,1.36,1.62,'诺贝尔的遗嘱',{printCaption:'他把遗产留给了未来的陌生人。'});
hang('1-13','lower-return',1,.61,1.63,1.44,'路桂军的生前告别',{printCaption:'他在生前，听人们向自己道别。'});
hang('1-07','lower-arc',-1,.285,1.86,1.50,'汉娜·威尔克《Intra-Venus》图录',
  {printCaption:'一双手，四个瞬间。'});
hang('1-11','lower-arc',-1,.727,1.86,1.50,'张沐辰《呼吸》',
  {printCaption:'靠近时，留意自己的下一次呼吸。'});
hang('1-05','lower-second',-1,.498,2.45,1.41,'机上留言');
hang('1-06','lower-second',-1,.17,1.87,1.44,'求救通话',{sidePortrait:true});
hang('1-08','lower-second',-1,.83,1.87,1.44,'临终访谈',{sidePortrait:true});

// Portraits, books and paired literary landscapes along the curved aisle.
hang('2-24','upper-west',-1,.17,1.45,1.50,'陈朗《请君重作醉歌行》',
  {printCaption:'徐晓宏在耶鲁，2009 年暮春　陈朗摄'});
hang('2-25','upper-west',-1,.44,1.04,1.50,'密歇根大学《纪念徐晓宏》');
hang('2-03','upper-west',-1,.79,1.06,1.66,'袁枚《祭妹文》',
  {darkMat:true,printCaption:'余捉蟋蟀，汝奋臂出其间。'});
hang('2-08','upper-arc-a',1,.285,1.19,1.65,'元稹《遣悲怀》其二　硬笔抄本');
hang('2-10','upper-arc-a',1,.765,1.36,1.72,'归有光《项脊轩志》',
  {printCaption:'庭有枇杷树，吾妻死之年所手植也，今已亭亭如盖矣。'});
hang('2-20','upper-arc-b',1,.338,2.24,annieAndSuHeight,'查尔斯·达尔文《追忆安妮》',
  {pair:['查尔斯·达尔文','安妮，1849年']});
hang('2-21','upper-arc-b',1,.526,1.36,annieAndSuHeight,'艾玛·达尔文《追忆安妮》');
hang('2-18','upper-arc-b',1,.716,1.28,annieAndSuHeight,'苏轼《亡妻王氏墓志铭》');
hang('2-19','upper-arc-b',1,.853,1.20,annieAndSuHeight,'《江城子》　胡维平书');
// Keep the captions above the 95 cm cabinet on the reverse of the arc.
hang('2-11','upper-arc-b',-1,.695,1.46,1.34,'李梦阳《封宜人亡妻左氏墓志铭》',
  {printCaption:'妻亡，而予然后知吾妻也。'});
hang('2-05','upper-arc-b',-1,.835,1.23,1.34,'朱自清《给亡妇》',{darkMat:true});

hang('2-14','north',1,north(545),1.57,1.54,'巴金《怀念萧珊》',
  {printCaption:'萧珊写给女儿的信，巴金在上面补了几行。'});
hang('2-15','north',1,north(588),1.57,1.54,'杨绛《我们仨》',
  {printCaption:'杨绛代女儿钱瑗写给钱锺书的信。'});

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
