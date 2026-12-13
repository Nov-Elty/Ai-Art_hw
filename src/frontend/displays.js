import * as T from 'three';
import {layout} from './data/layout.js';
import {exhibition,units} from './data/exhibition.js';
import exhibits from './data/exhibits.json';
import {asset,wallMount} from './spatial.js';
import {box} from './architecture.js';

export const serif='"Noto Serif CJK SC","Songti SC",STSong,SimSun,serif';
export const sans='"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';
const ink='#33382f';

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

function catalogueMap(item) {
  return canvasMap(1200,720,(ctx,w,h)=>{
    ctx.fillStyle=item.type==='video'?'#373a33':'#ece7db';ctx.fillRect(0,0,w,h);
    ctx.fillStyle=item.type==='video'?'#e4dac7':ink;ctx.textBaseline='top';
    ctx.font='27px '+sans;ctx.fillText(units[item.unit].title+'    /    '+item.category,67,66);
    ctx.globalAlpha=.35;ctx.fillRect(67,125,w-134,1);ctx.globalAlpha=1;
    ctx.font='78px '+serif;paragraph(ctx,item.title,67,183,w-134,95,2);
    ctx.font='32px '+sans;paragraph(ctx,item.description,68,401,w-136,54,3);
    ctx.font='24px '+sans;
    ctx.fillText(item.type==='audio'?'试听声音样件':item.type==='video'?'查看影音资料':'阅读展签',68,633);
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
  function mapped(path,target) {
    loader.load(asset(path),map=>{
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
      target.material.map?.dispose();target.material.map=map;target.material.needsUpdate=true;
    },undefined,()=>{ target.userData.failedAsset=path; });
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
  for(const item of exhibits) {
    const data=item.display;
    const action={kind:'exhibit',item,title:item.title};
    if(data.fixture) {
      const {item:fixture,group}=world.architecture.fixtures.get(data.fixture);
      const top=fixture.dimensions[1];
      const visible=new T.Group(); visible.userData.action=action;
      if(fixture.style==='reading'){
        const sheet=printPlane(.90,.52,catalogueMap(item));
        sheet.rotation.x=-Math.PI/2;sheet.position.set(0,top+.015,.025);
        visible.add(sheet);
        const image=(item.media ?? []).find(m=>m.kind==='image');
        if(image && !item.warning)mapped(image.url,sheet);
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
    const images=item.warning?[]:(item.media ?? []).filter(m=>m.kind==='image').slice(0,3);
    if(images.length) {
      const gap=.065,pw=(w-gap*(images.length-1))/images.length;
      const mat=new T.MeshStandardMaterial({color:'#c3b29a',roughness:.86});
      images.forEach((img,i)=>{
        const x=(i-(images.length-1)/2)*(pw+gap);
        group.add(box(pw,h,.047,frame,x,0,.026));
        group.add(box(pw-.065,h-.066,.012,mat,x,0,.052));
        const picture=printPlane(pw-.22,h-.24,canvasMap(64,64,(ctx)=>{ctx.fillStyle='#b5aa94';ctx.fillRect(0,0,64,64);}));
        picture.position.set(x,0,.061);group.add(picture);mapped(img.url,picture);
      });
      const label=printPlane(Math.min(w,1.45),.22,canvasMap(740,108,(ctx,cw,ch)=>{
        ctx.fillStyle='#ede7d9';ctx.fillRect(0,0,cw,ch);ctx.fillStyle=ink;
        const tag=item.status==='confirmed'?(item.category||'典藏展陈'):item.status==='candidate'?'候选陈列':'占位图像';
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
      trackSpot(world.scene,group);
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
      ctx.fillStyle='#4b5043';ctx.font='27px '+sans;ctx.fillText(units[id].number,10,55);
      ctx.font='82px '+serif;ctx.fillText(units[id].title,7,162);
    });
    group.add(printPlane(1.98,.44,map,{transparent:true,depthWrite:false}));
    world.scene.add(group);
  }
}
