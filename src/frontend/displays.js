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

const frame=new T.MeshStandardMaterial({color:'#5a4b3c',roughness:.52,metalness:.14,envMapIntensity:.7});
const brass=new T.MeshStandardMaterial({color:'#bba272',roughness:.34,metalness:.74,envMapIntensity:1.25});
const bronze=new T.MeshStandardMaterial({color:'#3b352d',roughness:.44,metalness:.55,envMapIntensity:.9});
const paper=new T.MeshStandardMaterial({color:'#ddd3be',roughness:.92,envMapIntensity:.28});
const matBoard=new T.MeshStandardMaterial({color:'#efe9db',roughness:.94,envMapIntensity:.22});
const waxSeal=new T.MeshStandardMaterial({color:'#8b332b',roughness:.38,metalness:.08});
const leather=new T.MeshStandardMaterial({color:'#4c3d31',roughness:.66,metalness:.06});
const frameGlass=new T.MeshPhysicalMaterial({color:'#ffffff',transparent:true,opacity:.07,roughness:.06,metalness:.05,reflectivity:.9,envMapIntensity:1.4,depthWrite:false});

const frameShadowMap=(()=>{
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d');
  ctx.fillStyle='rgba(36,30,22,0)';ctx.fillRect(0,0,128,128);
  ctx.filter='blur(10px)';
  ctx.fillStyle='rgba(34,27,18,0.42)';
  ctx.fillRect(14,14,100,100);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
})();
const coneWashMap=(()=>{
  const c=document.createElement('canvas');c.width=64;c.height=256;
  const ctx=c.getContext('2d');
  const g=ctx.createLinearGradient(0,0,0,256);
  g.addColorStop(0,'rgba(255,244,218,0.75)');
  g.addColorStop(0.45,'rgba(255,240,210,0.22)');
  g.addColorStop(1,'rgba(255,240,210,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,256);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
})();

function addProfiledFrame(group,pw,h,x,y=0,molding=frame) {
  // Soft drop shadow on gallery wall
  const sh=printPlane(pw+.11,h+.11,frameShadowMap,{transparent:true,depthWrite:false});
  sh.position.set(x+.012,y-.018,.004);group.add(sh);
  // Recessed backing board & archival mat
  group.add(box(pw-.02,h-.02,.024,molding,x,y,.014));
  group.add(box(pw-.064,h-.064,.012,matBoard,x,y,.030));
  // 4 mitered deep outer rails creating real gallery shadow-box depth
  const rw=.032, rd=.054;
  group.add(box(pw,rw,rd,molding,x,y+h/2-rw/2,.028));
  group.add(box(pw,rw,rd,molding,x,y-h/2+rw/2,.028));
  group.add(box(rw,h-rw*2,rd,molding,x-pw/2+rw/2,y,.028));
  group.add(box(rw,h-rw*2,rd,molding,x+pw/2-rw/2,y,.028));
  // Hairline brushed-brass inner fillet reveal
  const bw=.008, bd=.042;
  const iw=pw-rw*2, ih=h-rw*2;
  group.add(box(iw,bw,bd,brass,x,y+ih/2-bw/2,.026));
  group.add(box(iw,bw,bd,brass,x,y-ih/2+bw/2,.026));
  group.add(box(bw,ih,bd,brass,x-iw/2+bw/2,y,.026));
  group.add(box(bw,ih,bd,brass,x+iw/2-bw/2,y,.026));
  // Subtle anti-reflective museum glazing
  const gl=new T.Mesh(new T.PlaneGeometry(iw-.012,ih-.012),frameGlass);
  gl.position.set(x,y,.048);group.add(gl);
}

function addVitrineArtifacts(visible,top,isMemory) {
  const deckY=top-.318;
  // Open hand-calligraphed archival manuscript book
  const book=new T.Group();
  book.position.set(-.26,deckY,.03);
  book.rotation.y=.16;
  book.add(box(.38,.012,.27,leather,0,.006,0));
  const scriptPage=canvasMap(360,480,(ctx,w,h)=>{
    ctx.fillStyle='#f3ecdc';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#b9ae95';ctx.lineWidth=1;ctx.strokeRect(18,18,w-36,h-36);
    ctx.fillStyle='#4a4338';
    for(let col=0;col<7;col++){
      const x=w-48-col*42;
      for(let row=0;row<14;row++){
        if((col*13+row*7)%11===0)continue;
        ctx.fillRect(x+(row%3)-1,42+row*26,11+(col+row)%6,12+(row%5));
      }
    }
  });
  const leftP=box(.17,.018,.24,paper,-.088,.02,0);leftP.rotation.z=.09;book.add(leftP);
  const leftFace=printPlane(.16,.23,scriptPage);leftFace.rotation.x=-Math.PI/2;leftFace.rotation.y=.09;leftFace.position.set(-.088,.031,0);book.add(leftFace);
  const rightP=box(.17,.018,.24,paper,.088,.02,0);rightP.rotation.z=-.09;book.add(rightP);
  const rightFace=printPlane(.16,.23,scriptPage);rightFace.rotation.x=-Math.PI/2;rightFace.rotation.y=-.09;rightFace.position.set(.088,.031,0);book.add(rightFace);
  // Crimson ribbon bookmark draping across right page
  const ribbon=box(.012,.004,.27,waxSeal,.04,.032,.02);ribbon.rotation.y=-.14;book.add(ribbon);
  visible.add(book);

  // Folded farewell letter with crimson wax seal
  const env=new T.Group();
  env.position.set(.24,deckY,-.05);
  env.rotation.y=-.26;
  env.add(box(.25,.014,.17,matBoard,0,.007,0));
  const seal=new T.Mesh(new T.CylinderGeometry(.018,.02,.007,16),waxSeal);
  seal.position.set(0,.017,.01);env.add(seal);
  visible.add(env);

  // Tilted miniature brass-framed archival keepsake / memory card on acrylic easel
  const easel=new T.Group();
  easel.position.set(isMemory?.28:.04,deckY,.13);
  easel.rotation.y=isMemory?-.35:.12;
  const stand=box(.12,.008,.07,bronze,0,.004,0);easel.add(stand);
  const card=new T.Group();card.position.set(0,.065,0);card.rotation.x=-.32;
  card.add(box(.14,.11,.01,brass,0,0,0));
  const photo=printPlane(.12,.09,canvasMap(160,120,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,w,h);
    g.addColorStop(0,'#d7cbb4');g.addColorStop(1,'#8c7f6b');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='rgba(255,248,232,0.45)';ctx.fillRect(16,14,w-32,h-28);
  }));
  photo.position.z=.006;card.add(photo);
  easel.add(card);
  visible.add(easel);

  // Tiny museum archival placard card inside vitrine corner
  const tag=box(.13,.005,.07,matBoard,-.54,deckY+.003,.15);
  tag.rotation.y=.08;visible.add(tag);
}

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
  // Soft wall drop-shadow + floating museum plaque with brushed-brass corner standoffs
  const sh=printPlane(w+.12,h+.12,frameShadowMap,{transparent:true,depthWrite:false});
  sh.position.set(.014,-.02,.004);group.add(sh);
  group.add(box(w+.044,h+.044,.034,material,0,0,.022));
  const board=printPlane(w,h,map);board.position.z=.041;group.add(board);
  for(const sx of [-1,1]) for(const sy of [-1,1]) {
    const pin=new T.Mesh(new T.CylinderGeometry(.009,.009,.044,10),brass);
    pin.rotation.x=Math.PI/2;
    pin.position.set(sx*(w/2-.045),sy*(h/2-.045),.024);
    group.add(pin);
  }
  world.scene.add(group);world.targets.push(group);
  return board;
}

function trackSpot(scene,group,color='#ffe7c5',intensity=14,shadows=false) {
  const facing=new T.Vector3(Math.sin(group.rotation.y),0,Math.cos(group.rotation.y));
  const lamp=new T.SpotLight(color,intensity*1.12,7.5,.62,.68,1.52);
  lamp.position.copy(group.position).addScaledVector(facing,1.25);
  lamp.position.y=layout.ceiling-.19;
  lamp.target.position.copy(group.position).addScaledVector(facing,.08);
  if(shadows){
    lamp.castShadow=true;
    lamp.shadow.mapSize.set(512,512);
    lamp.shadow.bias=-.0004;
    lamp.shadow.normalBias=.026;
    lamp.shadow.camera.near=.2;
  }
  scene.add(lamp,lamp.target);
  // Subtle atmospheric spotlight wash cone grazing from ceiling toward artwork
  const dist=lamp.position.distanceTo(lamp.target.position);
  const cone=new T.Mesh(
    new T.ConeGeometry(.78,dist,18,1,true),
    new T.MeshBasicMaterial({map:coneWashMap,color,transparent:true,opacity:.042,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false})
  );
  const mid=lamp.position.clone().lerp(lamp.target.position,.5);
  cone.position.copy(mid);
  const dir=lamp.target.position.clone().sub(lamp.position).normalize();
  cone.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),dir);
  scene.add(cone);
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
      addProfiledFrame(group,panelWidth,h,x,.13,bronze);
      const picture=printPlane(panelWidth-.22,h-.32,null,{color:'#ffffff'});
      picture.position.set(x,.18,.040);group.add(picture);mapped(image.url,picture,true);
      const caption=printPlane(panelWidth-.12,.17,canvasMap(900,75,(ctx)=>{
        ctx.font='45px '+sans;ctx.fillStyle=ink;ctx.textAlign='center';
        ctx.fillText(image.label,450,54);
      }),{transparent:true,depthWrite:false});
      caption.position.set(x,.13-h/2+.12,.042);group.add(caption);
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
        // Leather blotter folio mat + archival reading sheet + brushed-brass paperweight & pen
        const blotter=box(1.30,.008,.66,leather,0,top+.004,.025);visible.add(blotter);
        const sheet=printPlane(1.22,.61,catalogueMap(item,true));
        sheet.rotation.x=-Math.PI/2;sheet.rotateZ(Math.PI);sheet.position.set(0,top+.013,.025);
        visible.add(sheet);
        const weight=new T.Mesh(new T.CylinderGeometry(.024,.026,.024,18),brass);
        weight.position.set(-.52,top+.02,-.20);visible.add(weight);
        const pen=new T.Mesh(new T.CylinderGeometry(.005,.004,.16,10),bronze);
        pen.rotation.z=Math.PI/2;pen.rotation.y=.22;pen.position.set(-.34,top+.014,-.21);visible.add(pen);
        const image=(item.media ?? []).find(m=>m.kind==='image');
        if(image && !item.warning)mapped(image.url,sheet,true);
        const focus=new T.Group();
        group.getWorldPosition(focus.position);focus.position.y+=top;
        trackSpot(world.scene,focus,'#fff4dd',12);
      } else {
        addVitrineArtifacts(visible,top,data.fixture==='memory-case');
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
      const gap=.075,pw=(w-gap*(images.length-1))/images.length;
      images.forEach((img,i)=>{
        const x=(i-(images.length-1)/2)*(pw+gap);
        addProfiledFrame(group,pw,h,x,0,frame);
        const picture=printPlane(pw-.20,h-.22,canvasMap(64,64,(ctx)=>{ctx.fillStyle='#c4baa6';ctx.fillRect(0,0,64,64);}));
        picture.position.set(x,0,.040);group.add(picture);mapped(img.url,picture,true);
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
