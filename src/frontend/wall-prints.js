import * as T from 'three';
import {layout} from './data/layout.js';
import {asset,wallMount} from './spatial.js';

// Sample both edges of the print along the same centre line as the plaster.
// Keep the paper a little proud of the wall, including at the tightest bends.
export function sheetGeometry(data){
  const {width,height,side=1,wall,along,y}=data;
  const {points}=layout.walls.find(w=>w.id===wall);
  const length=points.slice(1).reduce((sum,[x,z],i)=>
    sum+Math.hypot(x-points[i][0],z-points[i][1]),0);
  const columns=points.length>6?Math.ceil(width/.035):1;
  const geometry=new T.PlaneGeometry(width,height,columns,1);
  const vertices=geometry.attributes.position;
  for(let i=0;i<=columns;i++){
    const distance=(i/columns-.5)*width*side;
    const {position:[x,,z]}=wallMount({...data,along:along+distance/length,offset:(data.offset??0)+.012});
    vertices.setXYZ(i,x,y+height/2,z);
    vertices.setXYZ(i+columns+1,x,y-height/2,z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function addWallPrint(world,item,image,action,{canvasMap,serif,sans}){
  const {width,height}=item.display;
  const landscape=width>height;
  const tone=item.unit==='unit3'?'#9c3021':'#684638';
  const map=canvasMap(Math.round(width*560),Math.round(height*560),(ctx,w,h)=>{
    ctx.fillStyle='#544637';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#b6a27a';ctx.fillRect(10,10,w-20,h-20);
    ctx.fillStyle='#f4eada';ctx.fillRect(13,13,w-26,h-26);
    ctx.fillStyle=tone;ctx.textBaseline='middle';
    const number=item.number.replace('-', ' / ');
    if(item.voice){
      // All three portraits share a baseline. Keep the quotation above the vitrine.
      const {speaker,excerpt,medium}=item.voice;
      const side=item.sidePortrait;
      const x=w*.49,right=w-56,span=right-x;
      ctx.fillStyle='#253735';ctx.fillRect(13,13,w-26,h-26);
      ctx.fillStyle='#dfbd85';ctx.font='26px '+sans;
      ctx.fillText(number+'    /    '+item.printTitle,x,h*.135,span);
      ctx.fillRect(x,h*.21,span,2);
      ctx.fillStyle='#fff1d8';ctx.font=Math.round(w*.048)+'px '+serif;
      excerpt.forEach((line,i)=>ctx.fillText(line,x,h*((side ? .39 : .34)+.125*i),span));
      if(side){
        ctx.fillStyle='#b6a27a';ctx.fillRect(56,h*.745,w-112,2);
        ctx.fillStyle='#fff1d8';ctx.font='44px '+serif;
        ctx.fillText(speaker,56,h*.858,x-70);
        ctx.fillStyle='#dfbd85';ctx.font='28px '+sans;
        ctx.fillText(medium,x,h*.858,span);
        return;
      }
      ctx.fillStyle='#dfbd85';ctx.fillRect(x,h*.60,45,4);
      ctx.font='40px '+serif;ctx.fillStyle='#fff1d8';
      ctx.fillText(speaker,x,h*.69,span);
      ctx.font='28px '+sans;ctx.fillStyle='#dfbd85';
      ctx.fillText(medium,x,h*.86,span);
      return;
    }
    if(item.darkMat){
      ctx.fillStyle='#513831';ctx.fillRect(13,13,w-26,h-26);
      ctx.fillStyle='#faead2';
    }
    if(item.printCaption){
      ctx.textAlign='center';ctx.font='36px '+serif;
      ctx.fillText(item.printCaption,w/2,h-177,w-96);
      ctx.textAlign='left';
    }
    ctx.fillRect(43,h-116,w-86,1);
    ctx.font='21px '+sans;ctx.fillText(image?.category==='AI 意象画'?'AI 意象画':number,43,h-68);
    ctx.textAlign='right';ctx.font='32px '+serif;
    ctx.fillText(item.printTitle,w-43,h-68,w-176);
  });
  if(image){
    const picture=new Image();
    picture.onload=()=>{
      const {width:w,height:h}=map.image;
      const ctx=map.image.getContext('2d');
      if(item.voice){
        const left=item.sidePortrait?56:13,top=item.sidePortrait?Math.round(h*.11):13;
        const pw=Math.round(w*(item.sidePortrait ? .38 : .43)),ph=item.sidePortrait?Math.round(h*.55):h-26;
        const scale=Math.max(pw/picture.width,ph/picture.height);
        const sw=pw/scale,sh=ph/scale;
        ctx.drawImage(picture,(picture.width-sw)/2,(picture.height-sh)/2,sw,sh,left,top,pw,ph);
        if(!item.sidePortrait){ctx.fillStyle='#b6a27a';ctx.fillRect(pw+13,13,3,ph);}
      }else{
        const inset=landscape?48:43;
        const available=h-inset-143-(item.printCaption?88:0);
        const scale=Math.min((w-2*inset)/picture.width,available/picture.height);
        const pw=picture.width*scale,ph=picture.height*scale;
        ctx.drawImage(picture,(w-pw)/2,inset+(available-ph)/2,pw,ph);
      }
      map.needsUpdate=true;
    };
    picture.src=asset(image.url);
  }
  const print=new T.Mesh(sheetGeometry(item.display),new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x868686}));
  print.name=item.id;
  print.userData.action=action;
  world.scene.add(print);
  world.targets.push(print);
}

// Bend the whole installation, including rails, glass and captions. Measure
// along the face of the wall so that each square retains its physical width.
export function wrapFrames(group,{wall,along,side=1}) {
  const {points,thickness}=layout.walls.find(w=>w.id===wall);
  const centre=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)));
  const samples=160;
  const face=new T.CatmullRomCurve3(Array.from({length:samples+1},(_,i)=>{
    const t=i/samples, normal=centre.getTangentAt(t).applyAxisAngle(new T.Vector3(0,1,0),-Math.PI/2);
    return centre.getPointAt(t).addScaledVector(normal,side*(thickness/2+.014));
  }));
  const length=face.getLength();
  group.updateMatrix();
  const toLocal=group.matrix.clone().invert();
  const up=new T.Vector3(0,1,0);
  for(const mesh of group.children){
    const old=mesh.geometry, {width,height,depth}=old.parameters;
    const segments=Math.ceil(width/.022);
    const geo=depth===undefined ? new T.PlaneGeometry(width,height,segments) :
      new T.BoxGeometry(width,height,depth,segments);
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=mesh.position.x+pos.getX(i);
      const t=along+side*x/length;
      const normal=face.getTangentAt(t).applyAxisAngle(up,-Math.PI/2);
      const pt=face.getPointAt(t).addScaledVector(normal,side*(mesh.position.z+pos.getZ(i)));
      pt.y=group.position.y+mesh.position.y+pos.getY(i);
      pt.applyMatrix4(toLocal);
      pos.setXYZ(i,pt.x,pt.y,pt.z);
    }
    geo.computeVertexNormals();
    mesh.position.set(0,0,0);
    mesh.geometry=geo;
    old.dispose();
  }
}
