import * as T from 'three';
import {readingGroups,collectionParts,readingFrameTop} from './data/collection.js';
import {sheetGeometry,readingTones} from './wall-prints.js';
import {illustrate} from './visual.js';

const brush='MoonBrush,"Kaiti SC",KaiTi,serif';
const ready=globalThis.document?.fonts?.load('64px MoonBrush','家').catch(()=>null);
const inkColour='#342d27';
const name=part=>collectionParts.find(p=>p.id===part).title;

// Repaint only this layer once the local calligraphy subset has loaded.
function letter(map,paint){
  const draw=()=>{
    const canvas=map.image,c=canvas.getContext('2d');
    c.clearRect(0,0,canvas.width,canvas.height);
    c.save();c.textBaseline='middle';paint(c,canvas.width,canvas.height);c.restore();
    map.needsUpdate=true;
  };
  draw();
  if(ready)ready.then(draw);
}

export function moonPrologue(print,{serif,sans}){
  const c=print.image.getContext('2d');
  c.save();c.fillStyle='#efd6a6';c.font='45px '+serif;
  c.fillText('落月满屋梁，犹疑照颜色。',76,465);
  c.font='24px '+sans;c.fillText('杜甫　《梦李白二首》其一',78,523);
  c.fillStyle='#fff2da';c.font='30px '+serif;
  c.fillText('一封信写完，留在收信人手里。',76,650);
  c.fillText('许多年后，读信的人也提起了笔。',76,705);
  c.fillStyle='#e5c397';c.fillRect(76,779,96,2);
  c.font='28px '+sans;
  c.fillText('右侧　逝者的自述',76,851);
  c.fillText('左侧　生者的追忆',76,910);
  c.restore();print.needsUpdate=true;
  illustrate(print,'moon',582,689,325,.84);
}

export function addMoonRoom(scene,{canvasMap,serif,sans}){
  function ink(id,wall,side,along,y,width,height,paint,flat=false){
    const map=canvasMap(Math.round(width*650),Math.round(height*650),()=>{});
    letter(map,paint);
    const sheet=new T.Mesh(sheetGeometry({wall,side,along,y,width,height,flat}),
      new T.MeshBasicMaterial({transparent:true,depthWrite:false,map,toneMapped:false}));
    sheet.name='moon-'+id;scene.add(sheet);
    return map;
  }

  // The narrow pier is visible from either approach to the first gallery.
  ink('fork','portal-pier',-1,.5,1.65,.83,1.68,(c,w,h)=>{
    c.textAlign='center';
    for(const part of [2,1]){
      const x=w*(part===2 ? .27 : .73);
      c.fillStyle=inkColour;c.font='96px '+brush;
      [...name(part)].forEach((ch,i)=>c.fillText(ch,x,248+120*i));
      const direction=part===2?-1:1;
      c.strokeStyle='#856334';c.lineWidth=6;c.lineJoin='round';c.lineCap='round';
      c.beginPath();c.moveTo(x-direction*43,916);c.lineTo(x+direction*43,916);
      c.moveTo(x+direction*15,894);c.lineTo(x+direction*43,916);c.lineTo(x+direction*15,938);c.stroke();
    }
    c.fillStyle='#ab875a';c.fillRect(w/2,126,2,h-236);
  });

  // Reserve the same band between frame tops and the red trim on each wall.
  function heading(key,wall,side,along,width,flat=false){
    const {part,title}=readingGroups.find(g=>g.items[0].number===key);
    ink(key,wall,side,along,readingFrameTop+.23,width,.365,(c,w,h)=>{
      const colour=readingTones[part].label;
      c.textAlign='center';c.fillStyle=colour;c.font='40px '+sans;
      const mid=w/2,tag=name(part);
      c.fillText(tag,mid,44);
      const line=Math.min(142,w/2-142);
      c.fillRect(mid-128-line,44,line,2);c.fillRect(mid+128,44,line,2);
      c.fillStyle=inkColour;c.font='100px '+brush;
      c.fillText(title,mid,h*.67,w-38);
    },flat);
  }
  heading('1-01','lower-first',-1,.38,2.2);
  heading('1-03','lower-first',-1,.672,2.05);
  heading('1-12','lower-first',-1,.911,1.72,true);
  heading('1-07','lower-arc',-1,.51,2.08);
  heading('1-05','lower-second',-1,.498,2.36);
  heading('2-03','upper-west',-1,.79,1.59);
  heading('2-24','upper-west',-1,.292,2.16);
  heading('2-08','upper-arc-a',1,.505,1.93);
  // The two arcs meet between the parents. Keep both lines on a single plane.
  heading('2-20','upper-arc-b',1,.396,1.36,true);
  heading('2-18','upper-arc-b',1,.781,1.98);
  heading('2-11','upper-arc-b',-1,.766,1.95);
  heading('2-14','north',1,(566-5)/1037,2.12);

  function prelude(id,wall,side,along,width,part,title,lines){
    ink(id,wall,side,along,1.60,width,1.78,(c,w,h)=>{
      const shade=c.createLinearGradient(0,0,w,h);
      shade.addColorStop(0,readingTones[part].mat);shade.addColorStop(1,readingTones[part].shadow);
      c.fillStyle=shade;c.fillRect(0,0,w,h);
      c.fillStyle='#e1c294';c.fillRect(0,0,10,h);
      c.font='47px '+sans;c.fillText(name(part),86,142);
      c.fillRect(86,218,100,3);
      c.font='118px '+brush;c.fillStyle='#fff6df';c.fillText(title,76,372,w-135);
      c.fillStyle='#d6bc8c';c.fillRect(87,519,w-174,2);
      c.fillStyle='#fff2dc';c.font='54px '+serif;
      lines.forEach((line,i)=>c.fillText(line,86,656+104*i,w-159));
    });
  }
  prelude('letters','lower-first',-1,.1,1.97,1,'这封信，写给谁？',[
    '林觉民写给妻子，想起一个月夜。',
    '赵云霄写信时，女儿才出生不久。',
    '一封信写起两个人的从前，',
    '一封信等着一个孩子长大。'
  ]);
  prelude('voice','lower-second',1,.16,1.95,1,'信里听不见的声音',[
    '把一段留言抄在纸上，',
    '一句话里的停顿，该写在哪里？',
    '转过这面墙，读一遍文字，',
    '再听一听她是怎样说的。'
  ]);
  prelude('annie','upper-arc-b',1,.114,1.69,2,'同一个孩子',[
    '父亲和母亲各自写下了安妮。',
    '读到第二篇时，',
    '你会认出第一篇里的她吗？'
  ]);
}
