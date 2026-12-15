import {exhibition,units} from './data/exhibition.js';
import {loadImage} from './visual.js';
import {layers,layerTransform,printWidth,printHeight,printInset,readLayout} from './entrance-layout.js';

export const printSerif='"Noto Serif CJK SC","Songti SC",STSong,SimSun,serif';

export function entranceArtwork(){
  return Promise.all([
    exhibition.cover,'assets/visual/title.png','assets/visual/paper.webp',
    'assets/collection/lin.jpg','assets/visual/moon.webp','assets/visual/white-blossom.png'
  ].map(loadImage));
}

// Only the placement changes while dragging. Reuse the tinted and screened plates.
const plates=new WeakMap();
function paperGrain(paper){
  if(plates.has(paper))return plates.get(paper);
  const sheet=document.createElement('canvas');
  const w=sheet.width=paper.width,h=sheet.height=paper.height;
  const p=sheet.getContext('2d',{willReadFrequently:true});
  p.drawImage(paper,0,0);
  const pixels=p.getImageData(0,0,w,h),data=pixels.data;
  // Strengthen the fibres relative to the local paper tone, preserving the warm base.
  p.filter='blur(10px)';
  p.drawImage(paper,0,0);
  const base=p.getImageData(0,0,w,h).data;
  for(let i=0;i<data.length;i+=4){
    const detail=(data[i]-base[i])*.3+(data[i+1]-base[i+1])*.6+(data[i+2]-base[i+2])*.1;
    const grain=Math.max(-24,Math.min(18,detail*1.25));
    for(let channel=0;channel<3;channel++)data[i+channel]+=grain;
  }
  p.putImageData(pixels,0,0);
  plates.set(paper,sheet);
  return sheet;
}

function moonDisc(moon){
  if(plates.has(moon))return plates.get(moon);
  const disc=document.createElement('canvas');
  disc.width=disc.height=720;
  const m=disc.getContext('2d');
  m.drawImage(moon,0,0,720,720);
  m.globalCompositeOperation='source-atop';
  const dye=m.createLinearGradient(0,60,0,669);
  dye.addColorStop(0,'rgba(170,28,12,.89)');
  dye.addColorStop(.58,'rgba(200,57,36,.72)');
  dye.addColorStop(1,'rgba(248,185,143,.43)');
  m.fillStyle=dye;m.fillRect(0,0,720,720);
  // Leave room for the broad outer fade beyond the original texture bounds.
  const padding=56;
  const soft=document.createElement('canvas');
  soft.width=soft.height=disc.width+2*padding;
  const rim=soft.getContext('2d');
  rim.filter='blur(31px)';
  rim.drawImage(disc,padding,padding);
  rim.filter='none';
  const centre=m.createRadialGradient(360,360,168,360,360,282);
  centre.addColorStop(0,'#000');
  centre.addColorStop(.25,'rgba(0,0,0,.85)');
  centre.addColorStop(.75,'rgba(0,0,0,.15)');
  centre.addColorStop(1,'transparent');
  m.globalCompositeOperation='destination-in';
  m.fillStyle=centre;m.fillRect(0,0,720,720);
  rim.drawImage(disc,padding,padding);
  plates.set(moon,soft);
  return soft;
}
function vermilionMoon(ctx,moon){
  const disc=moonDisc(moon);
  ctx.save();ctx.globalCompositeOperation='multiply';
  // Preserve the original centre and scale, including saved editor positions.
  const size=1000*disc.width/720;
  ctx.drawImage(disc,330-size/2,35-size/2,size,size);
  ctx.restore();
}

// Print a separate plate for each photographic fragment. The two inks, grain
// and screen frequency belong to the fragment, independent of the base print.
function plate(ctx,image,source,dest,dark,light,screen=0){
  const [x,y,w,h]=dest;
  if(!plates.has(image))plates.set(image,new Map());
  const cache=plates.get(image);
  const key=JSON.stringify([source,w,h,dark,light,screen]);
  if(!cache.has(key)){
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    renderPlate(canvas.getContext('2d'),image,source,w,h,dark,light,screen);
    cache.set(key,canvas);
  }
  ctx.drawImage(cache.get(key),x,y);
}

function renderPlate(ctx,image,source,w,h,dark,light,screen){
  const tile=document.createElement('canvas');
  tile.width=Math.ceil(w/(screen||1));tile.height=Math.ceil(h/(screen||1));
  const sample=tile.getContext('2d');
  sample.imageSmoothingQuality='high';
  sample.drawImage(image,...source,0,0,tile.width,tile.height);
  const pixels=sample.getImageData(0,0,tile.width,tile.height);
  const data=pixels.data;
  if(screen){
    ctx.fillStyle='rgb('+light.join(',')+')';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='rgb('+dark.join(',')+')';ctx.beginPath();
  }
  let seed=42;
  for(let i=0;i<data.length;i+=4){
    seed=(1664525*seed+1013904223)>>>0;
    const grain=(seed/4294967296-.5)*.14;
    const value=(data[i]*.3+data[i+1]*.6+data[i+2]*.1)/255;
    const tone=Math.min(1,Math.max(0,(value-.15)*1.32+grain));
    if(screen){
      const row=Math.floor(i/4/tile.width),col=i/4%tile.width;
      const px=(col+.5*(row%2))*screen,py=(row+.5)*screen;
      const radius=screen*.59*Math.sqrt(1-tone);
      ctx.moveTo(px+radius,py);ctx.arc(px,py,radius,0,2*Math.PI);
    }else{
      for(let k=0;k<3;k++)data[i+k]=dark[k]+(light[k]-dark[k])*tone;
    }
  }
  if(screen)ctx.fill();
  else {sample.putImageData(pixels,0,0);ctx.drawImage(tile,0,0);}
}

function collage(ctx,art,letter,place){
  ctx.save();
  // The manuscript crosses the lunar screen and the edge of the face.
  if(letter)place('manuscript',()=>{
    ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.76;
    // Stop above the dark horizontal fold in the scanned letter.
    ctx.drawImage(letter,754,12,500,792,...layers.manuscript.box);
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  });
  ctx.save();
  ctx.clip(new Path2D('M752 47H978V0H1138V81H1282V188H1380V423H1316V693H1040V770H818V625Q809 586 772 576H637V325H688V226H752Z'));
  ctx.drawImage(art,455,20,1000,750);
  ctx.restore();

  // Keep the silhouette continuous across the change from warm paper to silver print.
  const crop=(x,y,w,h)=>[(x-455)*art.width/1000,(y-20)*art.height/750,w*art.width/1000,h*art.height/750];
  const face=[637,325,216,251],wing=[1090,208,253,186];
  place('face',()=>plate(ctx,art,crop(...face),face,[20,24,25],[235,234,222]));
  place('wing',()=>plate(ctx,art,crop(...wing),wing,[71,15,12],[247,139,99]));
  place('dots',()=>plate(ctx,art,[325,0,418,324],[687,0,241,187],[42,40,34],[228,223,204],4));
  place('flower',()=>plate(ctx,art,[921,318,301,570],layers.flower.box,[46,37,32],[246,236,217],4));
  ctx.restore();
}

// Follow the open flower's petal edges in the original 1664 × 1152 artwork.
// The stem, bud, leaves and background halo lie outside this contour.
const petalOutline=new Path2D(`
  M396 617 Q396 597 413 588 L415 554 Q411 532 433 517 L448 511
  Q456 465 477 458 L511 448 Q528 444 562 473 Q570 463 568 445
  Q579 407 607 405 Q628 384 651 398 Q695 402 705 434 L719 438
  Q729 416 753 402 Q781 361 845 376 Q878 367 894 401
  Q934 422 903 450 Q927 479 904 506 Q896 519 871 518 L851 535
  Q864 548 876 550 Q905 533 914 568 Q949 544 956 578
  Q983 606 948 623 L945 640 Q955 645 950 663
  Q981 651 1015 673 Q1037 666 1065 684 Q1102 691 1111 733
  Q1129 761 1098 776 Q1092 826 1054 812 L1025 826
  Q1014 876 963 875 Q919 880 874 858 Q849 873 808 852
  Q794 851 785 836 Q777 864 739 875 Q717 877 705 864
  Q688 862 677 847 Q656 847 640 823 Q615 816 610 782
  L604 762 Q558 756 548 740 Q506 729 475 696 Q430 696 429 677
  Q387 659 400 632 Z
`);

function drawBlossom(ctx,image){
  const [x,y,w,h]=layers.blossom.box;
  ctx.translate(x+w,y+h);
  ctx.rotate(Math.PI);
  ctx.scale(w/722,h/505);
  ctx.translate(-396,-370);
  ctx.clip(petalOutline);
  ctx.drawImage(image,0,0);
}

function drawFragments(ctx,art){
  // Match each crop to the proportions of its cut so the textures stay undistorted.
  ctx.drawImage(art,1130,238,90,210,1305,70,36,84);
  ctx.drawImage(art,968,35,44,150,1366,12,16,55);
  plate(ctx,art,[384,87,56,144],[611,677,21,54],[78,66,52],[234,225,204],3);
  ctx.drawImage(art,1150,510,88,212,1068,712,44,106);
  ctx.drawImage(art,500,730,48,116,1146,790,18,44);
}

function drawPetals(ctx,blossom){
  // Detached petals from the same ivory blossom; no stems or rectangular backings.
  const petal=new Path2D('M734 748Q783 772 836 779Q910 783 938 810Q926 841 894 835Q871 871 833 850Q786 869 763 808Q759 770 734 748Z');
  for(const [x,y,s,a] of [[586,786,.38,-1.05],[665,817,.21,-.3],[1231,785,.33,2.58]]){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(s,s);
    ctx.translate(-835,-800);ctx.clip(petal);ctx.drawImage(blossom,0,0);ctx.restore();
  }
}

// Songxue ink bounds in the homepage lettering, then optical centre and height.
// Keep the eight glyphs in their three original rows, without stretching strokes.
const glyphs=[
  [42,37,378,410,166,193,96], [486,21,270,407,304,148,185],
  [800,22,495,457,477,148,181], [36,480,330,438,155,346,191],
  [440,530,444,367,342,346,153], [912,565,335,270,499,307,78],
  [1282,511,451,342,315,534,159], [1747,532,266,328,496,524,189]
];
function heading(ctx,title,serif){
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#211e1b';
  glyphs.forEach(([sx,sy,sw,sh,x,y,h],i)=>{
    const w=h*sw/sh;
    if(title)ctx.drawImage(title,sx,sy,sw,sh,x-w/2,y-h/2,w,h);
    else{
      ctx.font=h+'px '+serif;
      ctx.fillText(exhibition.title[i],x,y,w);
    }
  });
  ctx.font='italic 36px Georgia,"Times New Roman",serif';
  ctx.fillText('Where',135,82);
  ctx.fillText('Life',165,121);
  ctx.fillText('Is Finite',518,388,132);
}
function chapterNames(ctx,serif){
  const chapters=[units.remembrance,units.unit3,units.unit4];
  chapters.forEach(({title:name},i)=>{
    const x=94+i*43;
    ctx.textAlign='center';ctx.fillStyle='#903427';ctx.font='italic 18px Georgia,serif';
    ctx.fillText('0'+(i+1),x,485);
    ctx.fillStyle='#332b26';ctx.font='24px '+serif;
    Array.from(name).forEach((ch,j)=>ctx.fillText(ch,x,521+31*j));
  });
}
function subtitle(ctx,serif){
  ctx.textAlign='left';ctx.fillStyle='#8e281d';ctx.font='34px '+serif;ctx.letterSpacing='11px';
  ctx.fillText(exhibition.subtitle,81,706);
  ctx.fillStyle='#423833';ctx.letterSpacing='.6px';ctx.font='21px Georgia,"Times New Roman",serif';
  ctx.fillText('Writing Life through Farewell and Remembrance',82,746,494);
}

export function drawEntrancePrint(ctx,[art,title,paper,letter,moon,blossom],serif=printSerif,layout=readLayout()){
  function place(id,paint){
    const {s,tx,ty}=layerTransform(layout,id);
    ctx.save();ctx.transform(s,0,0,s,tx,ty);
    paint();ctx.restore();
  }
  ctx.save();
  ctx.beginPath();ctx.rect(0,0,printWidth,printHeight);ctx.clip();
  // Keep the landing page's centred paper crop.
  ctx.fillStyle='#f6eee0';ctx.fillRect(0,0,printWidth,printHeight);
  if(paper){
    const scale=Math.max(printWidth/paper.width,printHeight/paper.height);
    const w=paper.width*scale,h=paper.height*scale;
    ctx.drawImage(paperGrain(paper),(printWidth-w)/2,(printHeight-h)/2,w,h);
  }
  ctx.translate(0,printInset);
  if(moon)place('moon',()=>vermilionMoon(ctx,moon));
  if(art)place('portrait',()=>collage(ctx,art,letter,place));
  if(art)place('fragments',()=>drawFragments(ctx,art));
  if(blossom)place('petals',()=>drawPetals(ctx,blossom));
  if(blossom)place('blossom',()=>drawBlossom(ctx,blossom));
  function typeset(paint,large=false){
    ctx.shadowColor=large?'rgba(65,36,18,.28)':'rgba(65,36,18,.2)';
    ctx.shadowOffsetX=large?3:1;
    ctx.shadowOffsetY=large?5:2;
    ctx.shadowBlur=large?7:3;
    ctx.translate(6,17);ctx.scale(.955,.955);paint();
  }
  place('heading',()=>typeset(()=>heading(ctx,title,serif),true));
  place('chapters',()=>typeset(()=>chapterNames(ctx,serif)));
  place('subtitle',()=>typeset(()=>subtitle(ctx,serif)));
  ctx.restore();
}
