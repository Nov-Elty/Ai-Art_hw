import * as T from 'three';
import {layout} from './data/layout.js';
import {exhibition,units} from './data/exhibition.js';
import {displays} from './data/collection.js';
import {asset,wallMount} from './spatial.js';
import {box} from './architecture.js';

export const serif='"Noto Serif CJK SC","Songti SC",STSong,SimSun,serif';
export const sans='"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';
const ink='#30312e';
const sage='#526258';
const rust='#8a493e';

export function textLines(ctx, text, width) {
  const result=[];
  for(const part of text.split('\n')) {
    let row='';
    for(const char of part) {
      if(row && ctx.measureText(row+char).width>width){result.push(row);row='';}
      row+=char;
    }
    result.push(row);
  }
  return result;
}

export function paragraph(ctx,text,x,y,width,line,max=Infinity) {
  const rows=textLines(ctx,text,width);
  rows.slice(0,max).forEach((row,i)=>{
    if(i===max-1 && rows.length>max) row=row.slice(0,-1)+'…';
    ctx.fillText(row,x,y+i*line);
  });
}

export function canvasMap(width,height,draw) {
  const c=document.createElement('canvas');c.width=width;c.height=height;
  const ctx=c.getContext('2d');
  draw(ctx,width,height);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return map;
}

export function printPlane(w,h,map,material={}) {
  return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map, toneMapped:false,...material}));
}

function mounted(data) {
  const {position,yaw}=data.wall?wallMount(data):data;
  const group=new T.Group();
  group.position.fromArray(position);group.rotation.y=yaw ?? 0;
  return group;
}

const frame=new T.MeshStandardMaterial({color:'#706352',roughness:.72});
const brass=new T.MeshStandardMaterial({color:'#a49b83',roughness:.58,metalness:.24});
const paper=new T.MeshStandardMaterial({color:'#d8c6a9',roughness:1});

function catalogueMap(item,atDesk=false) {
  return canvasMap(1200,720,(ctx,w,h)=>{
    const archive=item.unit==='remembrance';
    ctx.fillStyle=archive?'#f4f0e5':'#ece7db';ctx.fillRect(0,0,w,h);
    ctx.fillStyle=item.unit==='unit3'?rust:sage;ctx.textBaseline='top';
    ctx.font='29px '+sans;
    ctx.fillText(atDesk?'阅读台　/　一封信的读法':[units[item.unit].title,item.part && item.id.replace('part-','')].filter(Boolean).join('　/　'),66,56);
    ctx.fillRect(66,120,w-132,2);
    ctx.fillStyle=ink;ctx.font=(item.title.length>22?'57':'73')+'px '+serif;
    const title=textLines(ctx,item.title,w-132);
    paragraph(ctx,item.title,66,161,w-132,85,3);
    const start=179+Math.min(title.length,3)*85;
    const body=item.archive
      ? Object.entries(item.archive).map(([label,value])=>label+'　'+value).join('\n')
      : atDesk ? '写信人　这封信是谁写的？\n收件人　信里怎样称呼对方？\n手　迹　留意写下和涂改的地方。' : item.description;
    ctx.font=(item.archive || atDesk?'39':'33')+'px '+sans;
    paragraph(ctx,body,68,start,w-136,57,item.archive || atDesk?4:5);
    ctx.fillStyle=sage;ctx.font='25px '+sans;
    if(item.year)ctx.fillText(item.year,68,644);
  });
}

function attachPanel(world,group,w,h,map,material=frame) {
  group.add(box(w+.035,h+.035,.036,material,0,0,.022));
  const board=printPlane(w,h,map);board.position.z=.042;group.add(board);
  world.scene.add(group);world.targets.push(group);
  return board;
}

function trackSpot(scene,group,color='#ffe7c5',intensity=14,shadows=false) {
  const facing=new T.Vector3(Math.sin(group.rotation.y),0,Math.cos(group.rotation.y));
  const lamp=new T.SpotLight(color,intensity,7,.65,.62,1.56);
  lamp.position.copy(group.position).addScaledVector(facing,1.23);
  lamp.position.y=layout.ceiling-.19;
  lamp.target.position.copy(group.position).addScaledVector(facing,.1);
  if(shadows){
    lamp.castShadow=true;
    lamp.shadow.mapSize.set(512,512);
    lamp.shadow.bias=-.0004;
    lamp.shadow.normalBias=.026;
    lamp.shadow.camera.near=.2;
  }
  scene.add(lamp,lamp.target);
}

export function addDisplays(world) {
  const loader=new T.TextureLoader();
  function mapped(path,target,fit=false) {
    loader.load(asset(path),map=>{
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
      target.material.map?.dispose();target.material.map=map;target.material.needsUpdate=true;
      if(fit){
        const ratio=map.image.width/map.image.height;
        const {width,height}=target.geometry.parameters;
        target.scale.set(Math.min(1,height*ratio/width),Math.min(1,width/ratio/height),1);
      }
    },undefined,()=>{ target.userData.failedAsset=path; });
  }
  function addComparison(item,group,w,h) {
    const panelWidth=(w-.38)/2;
    item.media.forEach((image,index)=>{
      const x=(index-.5)*(panelWidth+.38);
      group.add(box(panelWidth,h,.035,frame,x,.13,.026));
      const mount=printPlane(panelWidth-.08,h-.09,canvasMap(4,4,(ctx)=>{
        ctx.fillStyle='#f0e6d2';ctx.fillRect(0,0,4,4);
      }));
      mount.position.set(x,.13,.047);group.add(mount);
      const picture=printPlane(panelWidth-.22,h-.30,null,{color:'#ffffff'});
      picture.position.set(x,.18,.05);group.add(picture);mapped(image.url,picture,true);
      const caption=printPlane(panelWidth-.12,.17,canvasMap(900,75,(ctx)=>{
        ctx.font='45px '+sans;ctx.fillStyle=ink;ctx.textAlign='center';
        ctx.fillText(image.label,450,54);
      }),{transparent:true,depthWrite:false});
      caption.position.set(x,.13-h/2+.12,.052);group.add(caption);
    });
    const label=printPlane(w*.84,.49,canvasMap(1560,200,(ctx,cw,ch)=>{
      ctx.fillStyle='#f4ede0';ctx.fillRect(0,0,cw,ch);
      ctx.fillStyle=rust;ctx.fillRect(0,0,10,ch);
      ctx.font='35px '+sans;ctx.fillText('《莎乐美》与观看',43,53);
      ctx.fillStyle=ink;ctx.font='29px '+sans;
      paragraph(ctx,'先沿《孔雀裙》的长裙轮廓向下看。羽眼纹渐渐占据画面，人物的视线仍悬在上方。\n再移向《高潮》：大片空白隔开两张脸，飘起的发丝把目光带回即将发生的接触。\n画在同一部戏剧里的两个瞬间，你在哪一幅前停得更久？',43,100,cw-86,35);
    }));
    label.position.set(0,-h/2-.16,.046);group.add(label);
    world.scene.add(group);world.targets.push(group);
    trackSpot(world.scene,group,'#ffdfbb',22);
  }
  function addInscription(item,group,w,h) {
    const isKeats=item.id==='part-4-01';
    const isOverview=item.id==='east-epitaphs-overview';
    const map=canvasMap(1320,Math.round(1320*h/w),(ctx,cw,ch)=>{
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=sage;ctx.font='40px '+sans;
      const topLine=item.inscriptionHeader || (isKeats?'约翰·济慈　/　临终拟定的碑文':'沈从文　/　听涛山墓碑');
      ctx.fillText(topLine,cw/2,ch*.17);
      ctx.fillStyle=ink;
      ctx.font=isKeats?'italic 112px Georgia,serif':isOverview?'72px '+serif:'82px '+serif;
      const lines=item.inscription.split('\n');
      lines.forEach((line,index)=>ctx.fillText(line,cw/2,ch*.52+(index-(lines.length-1)/2)*112));
      ctx.fillStyle=sage;ctx.font='36px '+sans;
      const footLine=item.inscriptionFooter || (isKeats?'此地长眠者，声名水上书':'转身到留言墙，留下一句话');
      ctx.fillText(footLine,cw/2,ch*.88);
    });
    const letters=printPlane(w,h,map,{transparent:true,depthWrite:false});
    letters.position.z=.022;group.add(letters);
    world.scene.add(group);world.targets.push(group);
    trackSpot(world.scene,group,'#fff4dd',16);
  }
  const hero=mounted(layout.poster);
  hero.userData.action={kind:'preface',title:'阅读展览前言'};
  const poster=canvasMap(1140,1080,(ctx,w,h)=>{
    ctx.fillStyle='#434d40';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#d0c6a277';ctx.lineWidth=1.6;
    for(let i=0;i<37;i++) {
      ctx.beginPath();ctx.ellipse(920,470+i*2,112+i*15,128+i*10,-.46+i*.018,.34,5.2);ctx.stroke();
    }
    ctx.fillStyle='#eae5d5';ctx.textBaseline='top';
    ctx.font='28px '+sans;ctx.fillText(exhibition.institution,90,94);
    ctx.font='120px '+serif;ctx.fillText('在生命',83,264);ctx.fillText('有限的地方',83,411);
    ctx.fillStyle='#e1d4b7';ctx.font='36px '+sans;ctx.fillText(exhibition.subtitle,92,617);
    ctx.fillRect(92,848,116,1);
    ctx.font='27px '+sans;ctx.fillText('展览前言与参观动线',92,889);
  });
  const board=attachPanel(world,hero,layout.poster.width,layout.poster.height,poster,brass);
  if(exhibition.poster) mapped(exhibition.poster,board);
  trackSpot(world.scene,hero);
  for(const item of displays) {
    const data=item.display;
    const action={kind:'exhibit',item,title:item.title};
    if(data.fixture) {
      const {item:fixture,group}=world.architecture.fixtures.get(data.fixture);
      const top=fixture.dimensions[1];
      const visible=new T.Group(); visible.userData.action=action;
      if(fixture.style==='reading'){
        const sheet=printPlane(1.22,.61,catalogueMap(item,true));
        sheet.rotation.x=-Math.PI/2;sheet.rotateZ(Math.PI);sheet.position.set(0,top+.015,.025);
        visible.add(sheet);
        const image=(item.media ?? []).find(m=>m.kind==='image');
        if(image && !item.warning)mapped(image.url,sheet,true);
        const focus=new T.Group();
        group.getWorldPosition(focus.position);focus.position.y+=top;
        trackSpot(world.scene,focus,'#fff4dd',11);
      } else {
        const pages=box(.42,.032,.28,paper,-.15,top-.307,0);
        pages.rotation.y=.15;visible.add(pages);
        const cover=box(.29,.046,.20,frame,.22,top-.295,-.07);
        cover.rotation.y=-.22;visible.add(cover);
        const target=new T.Mesh(new T.BoxGeometry(...fixture.dimensions),new T.MeshBasicMaterial({visible:false}));
        target.position.y=top/2;visible.add(target);
      }
      group.userData.action=action;group.add(visible);
      continue;
    }
    const group=mounted(data);group.userData.action=action;
    const w=data.width ?? 1.6,h=data.height ?? 1.1;
    if(item.id==='salome'){addComparison(item,group,w,h);continue;}
    if(item.inscription){addInscription(item,group,w,h);continue;}
    const images=item.warning || item.part ? [] : (item.media ?? []).filter(m=>m.kind==='image').slice(0,3);
    if(images.length) {
      const gap=.065,pw=(w-gap*(images.length-1))/images.length;
      const mat=new T.MeshStandardMaterial({color:'#c3b29a',roughness:.86});
      images.forEach((img,i)=>{
        const x=(i-(images.length-1)/2)*(pw+gap);
        group.add(box(pw,h,.047,frame,x,0,.026));
        group.add(box(pw-.065,h-.066,.012,mat,x,0,.052));
        const picture=printPlane(pw-.22,h-.24,canvasMap(64,64,(ctx)=>{ctx.fillStyle='#b5aa94';ctx.fillRect(0,0,64,64);}));
        picture.position.set(x,0,.061);group.add(picture);mapped(img.url,picture,true);
      });
      const label=printPlane(Math.min(w,1.45),.22,canvasMap(740,108,(ctx,cw,ch)=>{
        ctx.fillStyle='#ede7d9';ctx.fillRect(0,0,cw,ch);ctx.fillStyle=ink;
        const tag=item.statusLabel ?? (item.status==='confirmed'?(item.year||item.category||'典藏展陈'):item.status==='candidate'?'候选陈列':'占位图像');
        ctx.font='22px '+sans;ctx.textAlign='right';ctx.fillStyle='#5c6255';ctx.fillText(tag,cw-26,64);
        const tagW=ctx.measureText(tag).width;
        const maxTitleW=cw-26-tagW-28-28;
        ctx.textAlign='left';ctx.fillStyle=ink;
        ctx.font=(item.title.length>14?'30px ':'35px ')+serif;
        ctx.fillText(item.title,28,65,maxTitleW);
      }));
      label.position.set(0,-h/2-.14,.025);group.add(label);
      world.scene.add(group);world.targets.push(group); trackSpot(world.scene,group,'#ffebd2',17,item.type==='comparison');
    } else {
      attachPanel(world,group,w,h,catalogueMap(item),item.type==='video'?frame:paper);
      trackSpot(world.scene,group,item.unit==='unit3'?'#ffe0bd':'#fff0d7',item.unit==='remembrance'?9:15);
    }
  }
  const signs=[
    ['remembrance',{wall:'lower-first',along:.48,side:-1,y:2.51}],
    ['remembrance',{wall:'lower-second',along:.5,side:-1,y:2.50}],
    ['remembrance',{wall:'north',along:.259,y:2.6}],
    ['remembrance',{wall:'north',along:.481,y:2.6}],
    ['unit3',{wall:'north',along:.618,y:2.4}],
    ['unit4',{wall:'restrooms',along:.47,side:-1,y:2.57}]
  ];
  for(const [id,data] of signs) {
    const group=mounted(data);
    const map=canvasMap(860,194,(ctx)=>{
      ctx.fillStyle=id==='unit3'?rust:sage;ctx.font='27px '+sans;ctx.fillText(units[id].number,10,55);
      ctx.font='82px '+serif;ctx.fillText(units[id].title,7,162);
    });
    group.add(printPlane(1.98,.44,map,{transparent:true,depthWrite:false}));
    world.scene.add(group);
  }
}
