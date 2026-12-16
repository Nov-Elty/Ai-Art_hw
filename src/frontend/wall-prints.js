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
    if(item.lines){
      const pad=w*.094;
      const ruled=['upper-west','upper-arc-a'].includes(item.display.wall)||item.unit==='unit3';
      if(ruled){
        // Paper, walnut and a short vermilion rule echo the central handscroll.
        ctx.fillStyle='#392b25';ctx.fillRect(0,0,w,h);
        ctx.fillStyle='#bda178';ctx.fillRect(14,14,w-28,h-28);
        ctx.fillStyle='#f6eddb';ctx.fillRect(18,18,w-36,h-36);
        ctx.fillStyle='#982e20';ctx.fillRect(pad,h*.095,6,h*.047);
        ctx.font='24px '+sans;ctx.fillText(number,pad+24,h*.119);
        ctx.textAlign='right';ctx.fillStyle=tone;ctx.font='30px '+serif;
        ctx.fillText(item.printTitle,w-pad,h*.119,w-2*pad-140);
        ctx.textAlign='left';ctx.fillStyle='#bda178';ctx.fillRect(pad,h*.186,w-2*pad,2);
      }else{
        ctx.fillStyle=tone;ctx.fillRect(13,13,w-26,h*.135);
        ctx.fillStyle='#faf6ec';ctx.font='24px '+sans;
        ctx.fillText(number+'     '+item.printTitle,pad,h*.084,w-2*pad);
      }
      ctx.fillStyle='#2b2421';
      const longest=Math.max(...item.lines.map(line=>line.length));
      const fit=item.lines.length>2 ? (w-2*pad)/longest : w*.093;
      ctx.font=Math.round(Math.min(fit,w*.093,h*.095))+'px '+serif;
      const start=.4525-.0725*(item.lines.length-1);
      item.lines.forEach((line,i)=>ctx.fillText(line,pad,h*(start+.145*i),w-2*pad));
      ctx.fillStyle=ruled?'#982e20':tone;ctx.fillRect(pad,h*.717,48,ruled?5:2);
      ctx.font='26px '+sans;
      ctx.fillText(item.credit,pad,h*.798,w-2*pad);
      if(item.year&&!item.credit.includes(item.year)){
        ctx.font='21px '+sans;ctx.fillText(item.year,pad,h*.876,w-2*pad);
      }
    }else{
      ctx.fillRect(43,h-116,w-86,1);
      ctx.font='21px '+sans;ctx.fillText(image?.category==='AI 意象画'?'AI 意象画':number,43,h-68);
      ctx.textAlign='right';ctx.font='32px '+serif;
      ctx.fillText(item.printTitle,w-43,h-68,w-176);
    }
  });
  if(image && !item.lines){
    const picture=new Image();
    picture.onload=()=>{
      const {width:w,height:h}=map.image;
      const inset=landscape?48:43;
      const available=h-inset-143;
      const scale=Math.min((w-2*inset)/picture.width,available/picture.height);
      const pw=picture.width*scale,ph=picture.height*scale;
      map.image.getContext('2d').drawImage(picture,(w-pw)/2,inset+(available-ph)/2,pw,ph);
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
