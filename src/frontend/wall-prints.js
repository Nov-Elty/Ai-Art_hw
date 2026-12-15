import * as T from 'three';
import {layout} from './data/layout.js';
import {asset,wallMount} from './spatial.js';

// Sample both edges of the print along the same centre line as the plaster.
// Keep the paper a little proud of the wall, including at the tightest bends.
function sheetGeometry(data){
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
  const tone=item.unit==='unit3'?'#884b3b':'#44584f';
  const map=canvasMap(Math.round(width*560),Math.round(height*560),(ctx,w,h)=>{
    ctx.fillStyle='#544637';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#b6a27a';ctx.fillRect(10,10,w-20,h-20);
    ctx.fillStyle='#f4f0e5';ctx.fillRect(13,13,w-26,h-26);
    ctx.fillStyle=tone;ctx.textBaseline='middle';
    const number=item.id.replace('part-','').replace('-', ' / ');
    if(item.lines){
      const pad=w*.094;
      ctx.fillStyle=tone;ctx.fillRect(13,13,w-26,h*.135);
      ctx.fillStyle='#faf6ec';ctx.font='24px '+sans;
      ctx.fillText(number+'     '+item.printTitle,pad,h*.084,w-2*pad);
      ctx.fillStyle='#323830';ctx.font=Math.round(Math.min(w*.093,h*.095))+'px '+serif;
      item.lines.forEach((line,i)=>ctx.fillText(line,pad,h*(.38+.145*i),w-2*pad));
      ctx.fillStyle=tone;ctx.fillRect(pad,h*.717,48,2);
      ctx.font='26px '+sans;
      ctx.fillText(item.credit,pad,h*.798,w-2*pad);
      ctx.font='21px '+sans;ctx.fillText(item.year,pad,h*.876,w-2*pad);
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
  const print=new T.Mesh(sheetGeometry(item.display),new T.MeshBasicMaterial({map,toneMapped:false}));
  print.name=item.id;
  print.userData.action=action;
  world.scene.add(print);
  world.targets.push(print);
}
