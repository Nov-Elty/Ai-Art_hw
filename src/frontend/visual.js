import {asset} from './spatial.js';
import {exhibition,units} from './data/exhibition.js';

// Share decoded artwork across the entrance, chapter signs and memory wall.
const images=new Map();
export function loadImage(path){
  if(!images.has(path)){
    const img=new Image();
    img.src=asset(path);
    images.set(path,img.decode().then(()=>img,()=>null));
  }
  return images.get(path);
}

export function illustrate(map,name,x,y,width,opacity=1){
  const path=name==='key'?exhibition.cover:'assets/visual/'+name+'.webp';
  loadImage(path).then(img=>{
    if(!img)return;
    const ctx=map.image.getContext('2d');
    ctx.save();
    ctx.globalAlpha=opacity;
    ctx.drawImage(img,x,y,width,width*img.naturalHeight/img.naturalWidth);
    ctx.restore();
    map.needsUpdate=true;
  });
}

// Use the same transparent lettering as the landing page on each 3D sign.
// Tint only the lettering, leaving the chapter artwork and backing untouched.
export async function chapterTitle(map,id,x,y,width,light=false){
  const img=await loadImage('assets/visual/'+id+'.png');
  const ctx=map.image.getContext('2d');
  const height=width*.3;
  ctx.save();
  ctx.fillStyle=light?'#fff':'#211c19';
  if(img){
    // Canvas filters vary across WebKit versions. Recolour only the glyph
    // alpha mask, never the already opaque mural underneath it.
    let lettering=img;
    if(light){
      lettering=document.createElement('canvas');
      lettering.width=img.naturalWidth;
      lettering.height=img.naturalHeight;
      const mask=lettering.getContext('2d');
      mask.drawImage(img,0,0);
      mask.globalCompositeOperation='source-in';
      mask.fillStyle='#fff';
      mask.fillRect(0,0,lettering.width,lettering.height);
    }
    ctx.drawImage(lettering,x,y,width,height);
  }else{
    ctx.font=width/4+'px serif';
    ctx.fillText(units[id].title,x,y+height*.8,width);
  }
  ctx.restore();
  map.needsUpdate=true;
}
