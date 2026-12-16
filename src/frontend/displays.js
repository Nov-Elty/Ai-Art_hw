import * as T from 'three';
import {bodyRect,scrollWidth,bodyImage,bodyCrop} from './data/yan.js';
import {layout} from './data/layout.js';
import {exhibition,units} from './data/exhibition.js';
import {displays} from './data/collection.js';
import {asset,wallMount} from './spatial.js';
import {addWallPrint,sheetGeometry,wrapFrames} from './wall-prints.js';
import {illustrate,chapterTitle} from './visual.js';
import {entranceArtwork,drawEntrancePrint,printSerif} from './entrance-print.js';
import {posterKey,draftKey,printWidth,printHeight,readLayout} from './entrance-layout.js';
import {box} from './architecture.js';
import {addVisitorGuide} from './visitor-guide.js';

export const serif=printSerif;
export const sans='"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';
const ink='#2b2421';
const umber='#684638';
const rust='#9c3021';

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

const frame=new T.MeshStandardMaterial({color:'#372a25',roughness:.52,metalness:.14,envMapIntensity:.7});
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

function addVitrineArtifacts(visible,top,isMemory,pages) {
  const deckY=top-.318;
  // Open hand-calligraphed archival manuscript book
  const book=new T.Group();
  book.position.set(-.26,deckY,.03);
  book.rotation.y=.16;
  book.add(box(.38,.012,.27,leather,0,.006,0));
  const scriptPage=line=>canvasMap(360,480,(ctx,w,h)=>{
    ctx.fillStyle='#f3ecdc';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#b9ae95';ctx.lineWidth=1;ctx.strokeRect(18,18,w-36,h-36);
    ctx.fillStyle='#4a4338';
    ctx.textAlign='center';ctx.font='36px '+serif;
    Array.from(line).forEach((char,i)=>ctx.fillText(char,w/2,68+i*35));
  });
  const leftP=box(.17,.018,.24,paper,-.088,.02,0);leftP.rotation.z=.09;book.add(leftP);
  const leftFace=printPlane(.16,.23,scriptPage(pages[0]));leftFace.rotation.x=-Math.PI/2;leftFace.rotation.y=.09;leftFace.position.set(-.088,.031,0);book.add(leftFace);
  const rightP=box(.17,.018,.24,paper,.088,.02,0);rightP.rotation.z=-.09;book.add(rightP);
  const rightFace=printPlane(.16,.23,scriptPage(pages[1]));rightFace.rotation.x=-Math.PI/2;rightFace.rotation.y=-.09;rightFace.position.set(.088,.031,0);book.add(rightFace);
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
  if(isMemory){
    // Thread and a loose end beside the two lines from Yuan Zhen.
    const thread=new T.MeshStandardMaterial({color:'#546f6a',roughness:.95});
    const spool=new T.Group();
    spool.position.set(.2,deckY,-.05);
    for(const y of [.005,.105]){
      const end=new T.Mesh(new T.CylinderGeometry(.054,.054,.01,32),frame);
      end.position.y=y;spool.add(end);
    }
    const winding=new T.Mesh(new T.CylinderGeometry(.043,.043,.09,32),thread);
    winding.position.y=.055;spool.add(winding);
    const curve=new T.CatmullRomCurve3([[.04,.04,0],[.08,.003,.04],[.15,.003,.02],
      [.17,.003,-.05],[.1,.003,-.06],[.07,.003,-.025],[-.1,.003,.025]].map(p=>new T.Vector3(...p)));
    spool.add(new T.Mesh(new T.TubeGeometry(curve,48,.0018,6,false),thread));
    visible.add(spool);
  }else visible.add(env);

  // Tilted miniature brass-framed archival keepsake / memory card on acrylic easel
  const easel=new T.Group();
  easel.position.set(isMemory?.28:.04,deckY,.13);
  easel.rotation.y=isMemory?-.35:.12;
  const stand=box(.12,.008,.07,bronze,0,.004,0);easel.add(stand);
  const card=new T.Group();card.position.set(0,.065,0);card.rotation.x=-.32;
  card.add(box(.14,.11,.01,brass,0,0,0));
  const photo=printPlane(.12,.09,canvasMap(160,120,(ctx,w,h)=>{
    ctx.fillStyle='#ede6d4';ctx.fillRect(0,0,w,h);
    ctx.fillStyle=umber;ctx.textAlign='center';ctx.font='24px '+serif;
    ctx.fillText(isMemory?'遣悲怀':'致启明',w/2,58);
    ctx.font='15px '+sans;ctx.fillText(isMemory?'元稹':'赵云霄',w/2,90);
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
    ctx.fillStyle=archive?'#f4eada':'#ede0ce';ctx.fillRect(0,0,w,h);
    ctx.fillStyle=rust;ctx.fillRect(0,0,13,h);
    ctx.fillStyle=item.unit==='unit3'?rust:umber;ctx.textBaseline='top';
    ctx.font='29px '+sans;
    ctx.fillText(atDesk?'空梁落月　/　阅读台':[units[item.unit].title,item.part && item.number].filter(Boolean).join('　/　'),66,56);
    ctx.fillRect(66,120,w-132,2);
    ctx.fillStyle=ink;ctx.font=(item.title.length>22?'57':'73')+'px '+serif;
    const title=textLines(ctx,item.title,w-132);
    paragraph(ctx,item.title,66,161,w-132,85,3);
    const start=179+Math.min(title.length,3)*85;
    const body=item.archive
      ? Object.entries(item.archive).map(([label,value])=>label+'　'+value).join('\n')
      : atDesk ? '意映卿卿如晤　　　林觉民致陈意映\n启明我的小宝贝　　赵云霄致女儿启明' : item.description;
    ctx.font=(item.archive || atDesk?'39':'33')+'px '+sans;
    paragraph(ctx,body,68,start,w-136,57,item.archive || atDesk?4:5);
    ctx.fillStyle=umber;ctx.font='25px '+sans;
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
}

function entrancePoster(){
  const width=printWidth,height=1488,split=printHeight,margin=93;
  const query=new URLSearchParams(location.search);
  const layoutKey=query.has('capture') && query.has('draft') ? draftKey : posterKey;
  const map=canvasMap(width,height,ctx=>{
    drawEntrancePrint(ctx,[],serif,readLayout(layoutKey));
    ctx.save();
    ctx.fillStyle='#282321';
    ctx.fillRect(0,split,width,height-split);
    ctx.fillStyle=rust;ctx.fillRect(0,split,width,6);
    ctx.fillStyle='#f7e8ce';
    ctx.font='52px '+serif;ctx.letterSpacing='9px';
    ctx.fillText('展览前言',margin,split+88);
    ctx.fillStyle='#90775d';ctx.fillRect(372,split+66,width-margin-372,2);
    ctx.save();ctx.translate(width-margin-4,split+67);ctx.rotate(Math.PI/4);
    ctx.fillStyle='#cdac7f';ctx.fillRect(-7,-7,14,14);ctx.restore();
    ctx.fillStyle='#f3e9db';ctx.letterSpacing='0px';
    ctx.font='38px '+serif;
    let y=split+158;
    for(const copy of exhibition.preface){
      for(const row of textLines(ctx,copy,width-2*margin+1)){
        ctx.fillText(row,margin,y);
        y+=57;
      }
      y+=25;
    }
    ctx.restore();
  });
  entranceArtwork().then(images=>{
    const repaint=()=>{
      drawEntrancePrint(map.image.getContext('2d'),images,serif,readLayout(layoutKey));
      map.needsUpdate=true;
    };
    const sync=e=>{if(e.key===layoutKey || e.key===null)repaint();};
    window.addEventListener('storage',sync);
    map.addEventListener('dispose',()=>window.removeEventListener('storage',sync));
    repaint();
  });
  return map;
}

export function addDisplays(world) {
  const loader=new T.TextureLoader();
  function mapped(path,target,fit=false,scanWindow) {
    loader.load(asset(path),map=>{
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
      target.material.map?.dispose();target.material.map=map;target.material.needsUpdate=true;
      if(fit){
        // On the wall, show the original note without the surrounding archive sheet.
        // The catalogue still opens the complete, unmodified scan.
        const ratio=map.image.width/map.image.height;
        if(scanWindow){
          const [x,y,w,h]=scanWindow;
          map.repeat.set(w/map.image.width,h/map.image.height);
          map.offset.set(x/map.image.width,1-(y+h)/map.image.height);
          return; // Scans are fitted before bending the frame and glazing.
        }
        const {width,height}=target.geometry.parameters;
        target.scale.set(Math.min(1,height*ratio/width),Math.min(1,width/ratio/height),1);
      }
    },undefined,()=>{ target.userData.failedAsset=path; });
  }
  function addInscription(item,group,w,h) {
    const shen=item.id==='wall-guide';
    function draw(ctx,cw,ch,face=serif){
      ctx.clearRect(0,0,cw,ch);
      ctx.textAlign='center';ctx.textBaseline='middle';
      if(shen){
        ctx.fillStyle=ink;ctx.font='115px '+face;
        const lines=item.inscription.split('\n');
        lines.forEach((line,i)=>ctx.fillText(line,cw/2,ch*.43+(i-(lines.length-1)/2)*165,cw*.92));
        ctx.fillStyle=rust;ctx.fillRect(cw/2-39,ch*.71,78,4);
        ctx.fillStyle=umber;ctx.font='36px '+sans;
        ctx.fillText('沈从文　／　听涛山墓碑',cw/2,ch*.82);
        return;
      }
      ctx.fillStyle=umber;ctx.font='40px '+sans;
      ctx.fillText(item.inscriptionHeader,cw/2,ch*.17);
      ctx.fillStyle=ink;ctx.font='italic 72px Georgia,serif';
      ctx.fillText(item.inscription,cw/2,ch*.52,cw*.92);
      ctx.fillStyle=umber;ctx.font='36px '+sans;
      ctx.fillText(item.inscriptionFooter,cw/2,ch*.88);
    }
    const map=canvasMap(1320,Math.round(1320*h/w),draw);
    if(shen && document.fonts && typeof FontFace!=='undefined'){
      const font=new FontFace('ShenInscription','url("'+asset('assets/fonts/shen-mashan.woff2')+'")');
      font.load().then(face=>{
        document.fonts.add(face);
        const c=map.image;
        draw(c.getContext('2d'),c.width,c.height,'"ShenInscription", KaiTi, serif');
        map.needsUpdate=true;
      }).catch(()=>console.warn('碑文字体加载失败，保留宋体'));
    }
    const letters=printPlane(w,h,map,{transparent:true,depthWrite:false});
    letters.position.z=.022;group.add(letters);
    world.scene.add(group);world.targets.push(group);
    trackSpot(world.scene,group,'#fff4dd',16);
  }
  const hero=mounted(layout.poster);
  hero.name='entrance-poster';
  hero.userData.action={kind:'preface',title:'放大阅读展览前言'};
  // A wall print, with just 2 mm of clearance to avoid depth flicker.
  hero.add(printPlane(layout.poster.width,layout.poster.height,entrancePoster()));
  world.scene.add(hero);world.targets.push(hero);
  trackSpot(world.scene,hero);
  addChapterMurals(world.scene);
  addVisitorGuide(world,{canvasMap,printPlane,mounted,serif,sans});
  addWallArt(world.scene);
  const blossom=mounted({wall:'third-diagonal-north',side:-1,y:1.58});
  const branch=canvasMap(720,555,()=>{});
  illustrate(branch,'sprig',0,0,720);
  blossom.add(printPlane(1.64,1.26,branch,{transparent:true,depthWrite:false}));
  world.scene.add(blossom);
  for(const item of displays) {
    const data=item.display;
    const action={kind:'exhibit',item,title:item.title};
    if(item.printTitle){
      const image=item.media.filter(m=>m.kind==='image' &&
        (!import.meta.env.DEV || !m.url.startsWith('exhibit-review/')))[item.plate??0];
      addWallPrint(world,item,image,action,{canvasMap,serif,sans});
      continue;
    }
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
        addVitrineArtifacts(visible,top,data.fixture==='memory-case',item.pages);
        const target=new T.Mesh(new T.BoxGeometry(...fixture.dimensions),new T.MeshBasicMaterial({visible:false}));
        target.position.y=top/2;visible.add(target);
      }
      group.userData.action=action;group.add(visible);
      continue;
    }
    const group=mounted(data);group.name=item.id;group.userData.action=action;
    const w=data.width ?? 1.6,h=data.height ?? 1.1;
    if(item.id==='part-2-01'){
      action.title='展卷细读《祭侄文稿》';
      addYanWall(group,item.media[0].url,w,h,mapped,world.architecture.materials.lacquer);
      // One broad pool of light reaches the plaster and both returns.
      const lamp=new T.SpotLight('#fff0d9',8,6,1.05,.9,1.6);
      lamp.position.set(0,1.60,1.40);lamp.target.position.set(0,.22,0);
      group.add(lamp,lamp.target);
      world.scene.add(group);world.targets.push(group);
      continue;
    }
    if(item.inscription){addInscription(item,group,w,h);continue;}
    const preview=item.warning ? [] : item.wallMedia ?? (item.media ?? []).flatMap(media=>{
      if(media.kind==='image')return [media];
      if(media.kind==='video' && media.poster)return [{url:media.poster,category:'无声影像'}];
      return [];
    });
    const images=preview.slice(0,item.part?1:3);
    if(images.length) {
      const gap=data.gap??.075,pw=(w-gap*(images.length-1))/images.length;
      images.forEach((img,i)=>{
        const x=(i-(images.length-1)/2)*(pw+gap);
        addProfiledFrame(group,pw,h,x,0,frame);
        const scan=data.scanWindows?.[i];
        const scale=scan ? Math.min((pw-.16)/scan[2],(h-.16)/scan[3]) : 1;
        const picture=printPlane(scan ? scan[2]*scale : pw-.20,scan ? scan[3]*scale : h-.22,canvasMap(64,64,(ctx)=>{ctx.fillStyle='#c4baa6';ctx.fillRect(0,0,64,64);}));
        picture.position.set(x,0,.040);group.add(picture);mapped(img.url,picture,true,scan);
        const panel=item.panels?.[i];
        if(panel)picture.userData.action={kind:'exhibit',item:panel,title:panel.title};
        if(scan){
          const caption=printPlane(pw,.135,canvasMap(760,108,(ctx,cw)=>{
            ctx.fillStyle='#f4eada';ctx.fillRect(0,0,cw,108);
            ctx.fillStyle=rust;ctx.fillRect(0,0,7,108);
            ctx.fillStyle=ink;ctx.font='38px '+serif;ctx.textAlign='center';
            ctx.fillText(img.label,cw/2,68,cw-54);
          }));
          caption.position.set(x,-h/2-.135,.025);
          caption.userData.action=picture.userData.action;
          group.add(caption);
        }
      });
      if(data.followCurve)wrapFrames(group,data);
      if(!data.scanWindows){
        const label=printPlane(Math.min(w,1.45),.22,canvasMap(740,108,(ctx,cw,ch)=>{
          ctx.fillStyle='#f4eada';ctx.fillRect(0,0,cw,ch);ctx.fillStyle=rust;ctx.fillRect(0,0,8,ch);
          const tag=images[0].category==='AI 意象画'?'AI 意象画':item.part?item.number:item.type==='video'?'无声影像':item.year || '';
          ctx.font='22px '+sans;ctx.textAlign='right';ctx.fillStyle='#744337';ctx.fillText(tag,cw-26,64);
          const tagW=ctx.measureText(tag).width;
          const maxTitleW=cw-26-tagW-28-28;
          ctx.textAlign='left';ctx.fillStyle=ink;
          const title=item.title.split('（')[0];
          ctx.font=(title.length>14?'30px ':'35px ')+serif;
          ctx.fillText(title,28,65,maxTitleW);
        }));
        label.position.set(0,-h/2-.14,.025);group.add(label);
      }
      world.scene.add(group);world.targets.push(group); trackSpot(world.scene,group,'#ffebd2',17,item.type==='comparison');
    } else {
      attachPanel(world,group,w,h,catalogueMap(item),item.type==='video'?frame:paper);
      trackSpot(world.scene,group,item.unit==='unit3'?'#ffe0bd':'#fff0d7',item.unit==='remembrance'?9:15);
    }
  }
  const signs=[
    ['remembrance',{wall:'lower-first',along:.53,side:-1,y:2.64},'逝者的自述'],
    ['remembrance',{wall:'lower-second',along:.51,side:-1,y:2.64},'逝者的自述'],
    ['remembrance',{wall:'north',along:.533,y:2.69},'生者的追忆'],
    ['unit3',{wall:'north',along:.638,y:2.96}],
    ['unit4',{...displays.find(item=>item.id==='modern-scans-a').display,y:2.63},'手写便签']
  ];
  for(const [id,data,section=units[id].number] of signs) {
    const group=mounted(data);
    group.name=`room-sign-${id}-${data.wall}-${data.along}`;
    const map=canvasMap(920,200,(ctx)=>{
      ctx.fillStyle=rust;ctx.font='38px '+sans;ctx.fillText(section,325,53);
      ctx.fillRect(282,22,4,151);
    });
    chapterTitle(map,id,309,56,464);
    illustrate(map,units[id].motif,id==='remembrance'?50:0,5,id==='remembrance'?190:245);
    group.add(printPlane(1.61,.35,map,{transparent:true,depthWrite:false}));
    world.scene.add(group);
  }
}

// These are prints on blank wall faces, outside the interactive exhibit layer.
function addChapterMurals(scene){
  const panels=[
    ['remembrance','portal-return',.50,-1,2.55],
    ['unit3','third-diagonal-south',.64,-1,3.12],
    ['unit4','butterfly-partition',.515,-1,3.12]
  ];
  for(const [id,wall,along,side,width] of panels){
    const unit=units[id], height=2.78, w=Math.round(1040*width/height);
    const panel=mounted({wall,along,side,y:1.45});
    panel.name='chapter-'+id;
    const print=canvasMap(w,1040,(ctx)=>{
      ctx.fillStyle='#282422';ctx.fillRect(0,0,w,1040);
      ctx.fillStyle='#a63525';ctx.fillRect(0,0,17,1040);
      ctx.fillStyle='#fff';ctx.font='32px '+sans;ctx.fillText(unit.number,74,99);
      ctx.fillRect(74,139,105,2);
      ctx.font='30px '+serif;ctx.fillText(unit.cue,76,355);
    });
    chapterTitle(print,id,52,155,540,true);
    const size=id==='remembrance'?598:id==='unit4'?790:925;
    illustrate(print,unit.motif,w-size-25,388,size);
    panel.add(printPlane(width,height,print));
    scene.add(panel);
  }
}

function addWallArt(scene){
  // Centre the 16:9 outline between the first two columns on the north wall.
  const [left,right]=layout.columns.filter(column=>column.id==='north-0' || column.id==='north-1');
  const [start,end]=layout.walls.find(wall=>wall.id==='north').points;
  const along=((left.at[0]+right.at[0])/2-start[0])/(end[0]-start[0]);
  const promo=mounted({wall:'north',along,y:1.78,offset:-.01});
  promo.name='entrance-promo-placeholder';
  const outline=canvasMap(1600,900,(ctx,w,h)=>{
    ctx.strokeStyle=rust;ctx.lineWidth=5;
    ctx.strokeRect(3,3,w-6,h-6);
    ctx.fillStyle=ink;ctx.font='62px '+serif;
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('此墙用来放宣传视频',w/2,h/2);
  });
  promo.add(printPlane(4.8,2.7,outline,{transparent:true,depthWrite:false}));
  scene.add(promo);

  // Reuse the curved exhibit backing, keeping the ornament below the prints.
  const decals=[
    ['upper-arc-a',1,.49,'threads',1.04,.42,.45],
    ['upper-arc-a',1,.43,'moon',.68,.40,.85],
    ['upper-arc-a',1,.69,'butterfly',.54,.47,.78],
    ['lower-first',-1,.71,'threads',.99,.42,.6],
    ['lower-first',-1,.72,'butterfly',.53,.39,.78],
    ['lower-first',-1,.33,'sprig',.98,.42,.85]
  ];
  const loader=new T.TextureLoader(),maps=new Map();
  for(const [wall,side,along,name,width,y,opacity] of decals){
    if(!maps.has(name)){
      const map=loader.load(asset('assets/visual/'+name+'.webp'));
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
      maps.set(name,map);
    }
    const mat=new T.MeshBasicMaterial({map:maps.get(name),transparent:true,opacity,depthWrite:false,toneMapped:false});
    const height=name==='moon'?width:width*10/13;
    const geo=sheetGeometry({wall,side,along,width,height,y,offset:-.02});
    scene.add(new T.Mesh(geo,mat));
  }
}

// Match the high-resolution body to its location on the full handscroll.
function addYanWall(group,path,w,h,mapped,lacquer){
  const [left,,width]=bodyRect;
  // Keep the room's plaster visible. The two return walls meet the north
  // wall here, at the same height as the vermilion partition coping.
  const rail=layout.walls.find(wall=>wall.id==='upper-west');
  const other=layout.walls.find(wall=>wall.id==='upper-arc-a');
  const span=other.points[0][0]-rail.points[0][0];
  group.add(box(span+.02,.026,.018,lacquer,0,rail.height-.004+.013-group.position.y,.003));
  const lettering=canvasMap(2224,1384,ctx=>{
    ctx.textAlign='center';ctx.fillStyle=umber;ctx.font='37px '+serif;
    ctx.fillText('空梁落月　 /　 生者的追忆',886,205);
    ctx.fillStyle='#ad8c67';ctx.fillRect(1150,172,2,36);
    ctx.font='28px '+serif;ctx.fillText('乾元元年　七五八年',1320,201);
    ctx.fillStyle=umber;ctx.font='44px '+serif;
    [...'唐·颜真卿'].forEach((c,i)=>ctx.fillText(c,1920,551+i*61));
    ctx.fillStyle=rust;ctx.fillRect(2015,987,94,5);
    ctx.fillStyle=ink;ctx.font='33px '+serif;ctx.fillText('原 卷 全 貌',2017,1157);
    ctx.fillStyle=umber;ctx.font='23px '+sans;ctx.fillText('朱框标示本幅',2017,1207);
  });
  // Centre the brush marks, including the long descending stroke of 祭.
  function paintTitle(face){
    const ctx=lettering.image.getContext('2d');
    ctx.clearRect(1970,356,184,618);
    ctx.textAlign='left';ctx.textBaseline='alphabetic';
    ctx.fillStyle='#2c211b';ctx.font='154px '+face;
    [...'祭侄文稿'].forEach((char,i)=>{
      const m=ctx.measureText(char);
      const x=2062+(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2;
      const y=436+i*151+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
      ctx.fillText(char,x,y);
    });
    lettering.needsUpdate=true;
  }
  paintTitle('KaiTi,"Kaiti SC",'+serif);
  if(document.fonts && typeof FontFace!=='undefined'){
    const font=new FontFace('YanTitle','url("'+asset('assets/fonts/yan-zhimangxing.woff2')+'")');
    font.load().then(face=>{
      document.fonts.add(face);
      paintTitle('"YanTitle",KaiTi,serif');
    }).catch(()=>console.warn('祭侄文稿题字加载失败，保留系统字体'));
  }
  group.add(printPlane(w,h,lettering,{transparent:true,depthWrite:false}));
  const x=-.395,y=-.02,pw=4.18,ph=pw*bodyCrop[3]/bodyCrop[2];
  addProfiledFrame(group,pw+.20,ph+.20,x,y);
  const body=printPlane(pw,ph,null);
  body.position.set(x,y,.040);group.add(body);mapped(bodyImage,body,true,bodyCrop);
  const stripW=4.30,stripH=stripW*400/scrollWidth,stripY=-1.22;
  group.add(box(stripW+.08,stripH+.082,.024,frame,x,stripY,.014));
  group.add(box(stripW+.056,stripH+.058,.009,matBoard,x,stripY,.03));
  const strip=printPlane(stripW,stripH,null);
  strip.position.set(x,stripY,.036);group.add(strip);mapped(path,strip);
  const mark=printPlane(stripW,stripH+.05,canvasMap(3472,240,(ctx,cw,ch)=>{
    const start=left/scrollWidth*cw,end=(left+width)/scrollWidth*cw;
    ctx.fillStyle='#30221740';ctx.fillRect(0,20,start,200);ctx.fillRect(end,20,cw-end,200);
    ctx.strokeStyle=rust;ctx.lineWidth=10;ctx.strokeRect(start,10,end-start,ch-20);
  }),{transparent:true,depthWrite:false});
  mark.position.set(x,stripY,.040);group.add(mark);
}
