import * as T from 'three';
import {layout} from './data/layout.js';
import {asset} from './spatial.js';
import {button,el} from './dom.js';
import {units,exhibition} from './data/exhibition.js';
import {box,ribbon} from './architecture.js';
import {sheetGeometry} from './wall-prints.js';
import {chapterTitle,illustrate} from './visual.js';
import {floorPlan} from './minimap.js';

// The home page and the brochure share the copy, but have separate layouts.
// Questions and replies are visitor dialogue, not quotations from the exhibits.
export const chapters=[
  {id:'remembrance',question:'他在诀别信里写了什么？',
    reply:['写了一个月夜。他和妻子并肩坐在窗前，','说着只有两个人听得见的话。'],
    copy:[
      '从序厅进来，右手边是「逝者的自述」。从两封家书读起，沿着展墙走到存有电话留言的展柜。左手边是「生者的追忆」，可以读到亲友写的祭文、诗词和回忆。',
      '临别时，一个人最想向谁交代什么？在亲友的回忆里，又有哪些共同生活的细节反复出现？'
    ]},
  {id:'unit3',question:'奥菲莉娅落水时，谁在说话？',
    reply:['王后在讲她的故事。再看黛玉，她自己问','「他年葬侬知是谁？」'],
    copy:[
      '第二单元从两段落花的文字读起。王后转述奥菲莉娅的死，黛玉亲口吟出自己的担忧。把目光从花瓣移回书页，她们各自有多少机会讲述自己的人生？',
      '看过玛丽的肖像，翻到小说人物的病中手记。再从蒙克的笔迹读到归有光的枇杷树。走出展厅前，请在一间空屋前停一会儿，读完方括号里的几句话。'
    ]},
  {id:'unit4',question:'你的墓志铭，想好怎么写了吗？',
    reply:['就写我给人煮面吧。谁多加醋，谁不吃葱，','我从来没记错过。'],
    copy:[
      '第三单元把讲述的权利交给观众。读过不同年代的墓志铭后，观众可以从一段经历、一种习惯或一个愿望入手，为自己写下希望被人记住的一句话。',
      '在创作台上，观众可以用 AI 生成配图，也可以自己绘制，再选择字体、调整画面，做成一张墓志铭海报，保存下来或贴到留言墙上。'
    ]}
];
const ink='#342a24',red='#8e3024',paper='#f3e8d4';
const decal={transparent:true,depthWrite:false};

function projectFolds(){
  const folds=el('div','brochure-folds');
  chapters.forEach(({id,copy},i)=>{
    const page=el('section','brochure-leaf');
    const header=el('h3'),name=el('img'),motif=el('img');
    name.src=asset('assets/visual/'+id+'.png');name.alt=units[id].title;
    motif.src=asset('assets/visual/'+units[id].motif+'.webp');motif.alt='';
    header.append(el('span','','0'+(i+1)),name,motif);
    page.append(header,el('h4','',units[id].cue),...copy.map(p=>el('p','',p)));
    folds.append(page);
  });
  return folds;
}

function openBrochure(catalogue,plan){
  const panel=catalogue.open('展览折页',exhibition.title);
  const intro=el('header','brochure-intro');
  const title=el('img');
  title.src=asset('assets/visual/title.png');title.alt=exhibition.title;
  const copy=el('div');
  copy.append(el('h3','',exhibition.projectQuestion),...exhibition.projectIntro.map(p=>el('p','',p)));
  intro.append(title,copy);
  const footer=el('footer','brochure-footer');
  footer.append(el('span','',exhibition.institution+'课程展览'),
    button('查看展厅导览 →','quiet',()=>openGuide(catalogue,plan)));
  panel.append(intro,projectFolds(),footer);
}

export function openGuide(catalogue,plan,brochure=false){
  if(brochure)return openBrochure(catalogue,plan);
  const panel=catalogue.open(exhibition.title,'展厅导览');
  plan.className='guide-plan';
  plan.setAttribute('role','img');
  plan.setAttribute('aria-label','从入口向右依次参观空梁落月、落红如雨、芳草年年');
  const actions=el('div','guide-actions');
  actions.append(el('span','guide-location','●  导览台'),
    button('展开参观折页 →','quiet',()=>openBrochure(catalogue,plan)));
  panel.append(plan,actions);
  chapters.forEach(({id,question,reply})=>{
    const row=el('section','guide-chapter');
    const heading=el('h3'),title=el('img');
    title.src=asset('assets/visual/'+id+'.png');title.alt=units[id].title;
    heading.append(title,el('span','',units[id].cue));
    row.append(heading,el('p','','— '+question+'\n— '+reply.join('')));
    panel.append(row);
  });
}

function guideWall(scene,{mounted,canvasMap,printPlane,serif}){
  const wall=mounted({wall:'west',side:-1,y:2.31,offset:-.009});
  wall.name='entrance-guide-wall';
  chapters.forEach(({id,question,reply},i)=>{
    const unit=units[id];
    const map=canvasMap(1280,1000,c=>{
      c.fillStyle=red;c.font='italic 62px Georgia,serif';
      c.fillText('0'+(i+1),44,119);
      c.fillStyle='#956f54';c.fillRect(142,99,536,2);
      c.fillStyle=red;c.font='52px '+serif;c.letterSpacing='8px';
      c.fillText(unit.cue,48,516);
      c.letterSpacing='1px';c.fillStyle=ink;c.font='54px '+serif;
      c.fillText(question,116,692);
      c.font='50px '+serif;
      reply.forEach((line,j)=>c.fillText(line,116,803+j*83));
      c.fillStyle=red;c.fillRect(47,668,43,4);
      c.fillStyle='#91755d';c.fillRect(47,782,43,4);
    });
    chapterTitle(map,id,30,175,763);
    const [x,y,size]=[[829,43,361],[768,65,501],[800,49,421]][i];
    illustrate(map,unit.motif,x,y,size,.87);
    const sheet=printPlane(2.56,2,map,decal);
    sheet.position.x=(i-1)*2.71;
    wall.add(sheet);
  });
  scene.add(wall);
}

function deskMap(base,{canvasMap,printPlane,serif,sans}){
  const plan=floorPlan([base.position.x+.62,base.position.z]);
  const map=canvasMap(1400,550,c=>{
    c.fillStyle=paper;c.fillRect(0,0,1400,550);
    c.fillStyle=red;c.fillRect(0,0,18,550);
    c.fillStyle=ink;c.font='54px '+serif;c.fillText('展厅平面图',74,86);
    c.fillStyle=red;c.font='26px Georgia,serif';c.fillText('F L O O R   P L A N',387,82);
    c.textAlign='right';c.font='28px '+sans;c.fillText('●  导览台',1326,80);
    c.drawImage(plan,70,112,1260,359);
    c.fillStyle=ink;c.font='29px '+serif;
    chapters.forEach(({id},i)=>{
      c.textAlign='center';c.fillText('0'+(i+1)+'    '+units[id].title,304+i*398,508);
    });
  });
  const frame=new T.Group();
  frame.name='guide-floor-plan';
  frame.rotation.x=-Math.PI/2+.48;
  frame.position.y=.156;
  const bronze=new T.MeshStandardMaterial({color:'#564031',roughness:.55});
  frame.add(box(1.44,.59,.026,bronze));
  const face=printPlane(1.4,.55,map);
  face.position.z=.0135;frame.add(face);
  for(const x of [-.54,.54])base.add(box(.026,.207,.04,bronze,x,.1035,-.146));
  base.add(frame);
  return plan;
}

function literature(at,{canvasMap,printPlane,serif,sans},plan){
  const action={kind:'guide',title:'展开参观折页',plan,brochure:true};
  const stock=new T.MeshStandardMaterial({color:'#e5d6ba',roughness:.9});
  const covers=chapters.map(({id},i)=>{
    const dark=i===0;
    const map=canvasMap(420,720,c=>{
      c.fillStyle=[ink,paper,'#963d30'][i];c.fillRect(0,0,420,720);
      c.fillStyle=i===1?ink:paper;
      c.font='32px '+serif;c.fillText(exhibition.title,37,76);
      c.fillRect(38,105,344,2);
      c.font='26px '+sans;c.fillText(i===1?'展览折页':'参观手册',38,657);
      c.font='italic 33px Georgia';c.fillText('0'+(i+1),330,656);
    });
    illustrate(map,units[id].motif,dark?78:19,211,dark?264:382);
    return map;
  });
  // Separate stacks with exposed page edges and a loose copy on top.
  for(const [along,index,count,turn] of [[.81,0,6,-.09],[.735,1,4,.12],[.315,2,5,-.08]]){
    const pile=at(along,.26,.44);pile.rotation.y+=turn;
    pile.userData.action=action;
    for(let j=0;j<count;j++){
      const book=box(.191,.0105,.328,stock,0,j*.012+.00525,0);
      book.rotation.y=j===count-1?.085:Math.sin(j)*.018;
      const cover=printPlane(.192,.329,covers[index]);
      cover.rotation.x=-Math.PI/2;cover.position.y=.0056;
      book.add(cover);pile.add(book);
    }
  }
  // An open accordion fold shares its creases between successive leaves.
  const fold=at(.204,.55,.14);
  fold.userData.action=action;
  let x=-.235,z=.018;
  chapters.forEach(({id,copy},i)=>{
    const angle=i%2?-.48:.48,dx=.18*Math.cos(angle),dz=-.18*Math.sin(angle);
    const panel=box(.18,.322,.003,stock,x+dx/2,.161,z+dz/2);
    panel.rotation.y=angle;
    const map=canvasMap(360,644,c=>{
      c.fillStyle=i===1?'#e5d5ba':paper;c.fillRect(0,0,360,644);
      c.fillStyle=red;c.font='italic 40px Georgia';c.fillText('0'+(i+1),32,66);
      c.font='24px '+serif;c.fillText(units[id].cue,32,330);
      c.fillStyle=ink;c.font='19px '+serif;
      copy[0].match(/.{1,15}/gu).forEach((line,j)=>c.fillText(line,32,389+j*31));
    });
    illustrate(map,units[id].motif,110,35,146);
    chapterTitle(map,id,26,192,290);
    const print=printPlane(.18,.322,map);print.position.z=.0017;
    panel.add(print);fold.add(panel);x+=dx;z+=dz;
  });
}

export function addVisitorGuide(world,tools){
  const {mounted,canvasMap,serif}=tools;
  guideWall(world.scene,tools);
  const desk=new T.Group();
  desk.name='entrance-guide-desk';
  const wall=layout.walls.find(w=>w.id==='west-display');
  // Reuse the collision wall's spline for the continuous lacquered edge and top.
  const surface=wall.height+.064;
  for(const [height,depth,y,color] of [
    [.022,.57,wall.height,'#4e382b'],[.042,.66,wall.height+.022,'#87382a'],
    [.009,.663,surface,'#614638'],[.013,.548,.106,'#a78256']
  ]){
    const mat=new T.MeshStandardMaterial({color,roughness:.64});
    const strip=ribbon({...wall,thickness:depth,height},mat,mat);
    strip.position.y=y;desk.add(strip);
  }
  const label=canvasMap(1024,252,c=>{
    c.textAlign='center';c.fillStyle=ink;c.font='106px '+serif;
    c.fillText('导  览  台',512,121);
    c.fillStyle=red;c.font='36px Georgia';c.fillText('V I S I T O R    G U I D E',512,205);
    c.fillRect(90,82,158,3);c.fillRect(776,82,158,3);
  });
  const geometry=sheetGeometry({wall:wall.id,side:-1,along:.524,y:.54,width:1.5,height:.37,offset:-.018});
  desk.add(new T.Mesh(geometry,new T.MeshBasicMaterial({map:label,...decal,toneMapped:false})));
  const shadow=canvasMap(256,256,c=>{
    c.fillStyle='rgba(34,17,9,.34)';c.filter='blur(13px)';
    c.fillRect(25,25,206,206);
  });
  const at=(along,w,d)=>{
    const base=mounted({wall:wall.id,along,y:surface+.009,side:-1,offset:-wall.thickness/2-.014});
    const contact=tools.printPlane(w,d,shadow,decal);
    contact.rotation.x=-Math.PI/2;contact.position.y=.001;
    base.add(contact);
    desk.add(base);return base;
  };
  const plan=deskMap(at(.524,1.65,.61),tools);
  literature(at,tools,plan);
  desk.userData.action={kind:'guide',title:'查看展厅导览',plan};
  world.targets.push(desk);
  world.scene.add(desk);
}
