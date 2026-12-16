import {asset} from './spatial.js';
import {button,el} from './dom.js';
import {bodyRect,scrollWidth,bodyImage,bodySource,bodyCrop,passages,transcription} from './data/yan.js';

const whole=[0,0,scrollWidth,400];
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const duration=45000;

// Keep measurements in original scan pixels. Only the viewport changes on zoom.
export function mountYanReader(container,item){
  const root=el('article','yan-reader');
  root.innerHTML=`
    <header><h2 id="dialog-title">祭侄文稿</h2><span>唐　颜真卿　 /　 758 年</span>
      <nav aria-label="阅读方式"></nav></header>
    <div class="yan-work">
      <section class="yan-view" aria-label="手稿图版">
        <div class="yan-tools"><span>从右向左读　·　拖动移卷，滚轮或双指缩放</span>
          <button aria-label="缩小">−</button><output></output><button aria-label="放大">＋</button><button>复位</button></div>
        <div class="yan-stage" tabindex="0" aria-label="手稿，方向键移动，加减键缩放">
          <div class="yan-paper"><img draggable="false" alt="颜真卿《祭侄文稿》"><canvas class="yan-focus"></canvas></div>
        </div>
        <div class="yan-locator"><span>全卷</span><div><img draggable="false" alt="全卷位置"><i></i></div><span>卷首</span></div>
      </section>
      <aside class="yan-notes"><div class="yan-copy"></div><div class="yan-steps"></div></aside>
    </div>
    <footer><button class="yan-play">▶　读完这封祭文</button><span class="yan-clock"></span>
      <progress max="45000" value="0" aria-label="导读进度"></progress>
      <button class="yan-restart">重播</button><button class="yan-sound" aria-pressed="false">音效关</button>
    </footer>`;
  container.replaceChildren(root);
  const find=s=>root.querySelector(s);
  const stage=find('.yan-stage'),paper=find('.yan-paper'),focus=find('.yan-focus');
  const copy=find('.yan-copy'),steps=find('.yan-steps'),locator=find('.yan-locator div');
  const play=find('.yan-play'),clock=find('.yan-clock'),progress=find('progress'),sound=find('.yan-sound');
  const [minus,plus,reset]=root.querySelectorAll('.yan-tools button');
  const source=asset(item.media.find(m=>m.kind==='image').url);
  locator.querySelector('img').src=source;
  const image=paper.firstElementChild;
  const hiRes=asset(bodyImage);
  let currentImage;
  focus.width=bodyRect[2]*4;focus.height=bodyRect[3]*4;
  const ink=focus.getContext('2d');
  ink.scale(4,4);
  function placeImage(){
    const [,,w,h]=rect;
    const hd=mode!==2 && !failed;
    const [sx,sy,sw,sh]=hd?bodyCrop:rect;
    const imageWidth=hd?3821:scrollWidth,imageHeight=hd?1292:400;
    const url=hd?hiRes:source;
    if(currentImage!==url){image.src=url;currentImage=url;}
    Object.assign(image.style,{left:-sx*w/sw+'px',top:-sy*h/sh+'px',
      width:imageWidth*w/sw+'px',height:imageHeight*h/sh+'px'});
  }
  let failed=false;
  image.onerror=()=>{if(!failed){failed=true;placeImage();}};
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tabs=['重点导读','全文释文','完整原卷'].map((name,i)=>{
    const tab=button(name,'',()=>{stop();show(i);});
    find('nav').append(tab);return tab;
  });
  const pins=passages.map(({title},i)=>{
    const pin=button('0'+(i+1),'yan-pin',()=>select(i));
    pin.title=title;pin.setAttribute('aria-label','定位到'+title);
    stage.append(pin);return pin;
  });
  let mode=0,index=-1,rect=bodyRect,scale=1,tx=0,ty=0,base=1;
  let elapsed=0,start=0,playing=false,raf=0,audio=null,soundOn=false;
  function rustle(){
    if(!soundOn || !audio)return;
    const n=Math.floor(audio.sampleRate*.53),buffer=audio.createBuffer(1,n,audio.sampleRate);
    const samples=buffer.getChannelData(0);
    let v=0;
    for(let i=0;i<n;i++){
      v=.91*v+.09*(Math.random()*2-1);
      samples[i]=v*Math.sin(Math.PI*i/n)*.17;
    }
    const node=audio.createBufferSource();node.buffer=buffer;node.connect(audio.destination);node.start();
  }
  sound.onclick=()=>{
    if(!audio && window.AudioContext)audio=new AudioContext();
    if(!audio){sound.disabled=true;sound.textContent='无音效';return;}
    soundOn=!soundOn;
    sound.setAttribute('aria-pressed',soundOn);sound.textContent=soundOn?'音效开':'音效关';
    if(soundOn){audio.resume();rustle();}else audio.suspend();
  };
  function draw(animate=false){
    const w=stage.clientWidth,h=stage.clientHeight;
    const [x,,rw,rh]=rect;
    const bound=(pos,size,available)=>size<available-32?(available-size)/2:clamp(pos,available-size-16,16);
    tx=bound(tx,rw*scale,w);ty=bound(ty,rh*scale,h);
    paper.style.transition=animate&&!reduce?'transform .78s cubic-bezier(.22,.7,.22,1)':'none';
    paper.style.transform='translate('+tx+'px,'+ty+'px) scale('+scale+')';
    find('output').textContent=Math.round(scale/base*100)+'%';
    const a=clamp(-tx/scale,0,rw),b=clamp((w-tx)/scale,0,rw);
    Object.assign(find('.yan-locator i').style,{left:100*(x+a)/scrollWidth+'%',width:100*(b-a)/scrollWidth+'%'});
    pins.forEach((pin,i)=>{
      const [px,,pw]=passages[i].boxes[0];
      const left=tx+(px+pw/2)*scale;
      pin.hidden=mode!==0 || index>=0 || left<16 || left>w-16;
      pin.style.left=left+'px';pin.style.top=Math.max(18,ty-22)+'px';
    });
  }
  function frame(animate=false){
    const w=stage.clientWidth,h=stage.clientHeight,[,,rw,rh]=rect;
    base=Math.max(.01,Math.min((w-32)/rw,(h-66)/rh));
    scale=base;
    let cx=rw/2,cy=rh/2;
    focus.hidden=index===-1;
    if(index>=0){
      const boxes=passages[index].boxes;
      const px=Math.min(...boxes.map(b=>b[0])),py=Math.min(...boxes.map(b=>b[1]));
      const pw=Math.max(...boxes.map(b=>b[0]+b[2]))-px,ph=Math.max(...boxes.map(b=>b[1]+b[3]))-py;
      ink.clearRect(0,0,rw,rh);
      ink.fillStyle='#1c100858';ink.fillRect(0,0,rw,rh);
      ink.strokeStyle='#ffe0a0';ink.lineWidth=.86;
      for(const box of boxes){ink.clearRect(...box);ink.strokeRect(...box);}
      cx=px+pw/2;cy=py+ph/2;
      scale=Math.max(base,Math.min((w-44)/(pw+112),(h-38)/(ph+24),3.4));
    }
    tx=w/2-cx*scale;ty=h/2-cy*scale;
    draw(animate);
  }
  function zoom(factor,x=stage.clientWidth/2,y=stage.clientHeight/2){
    pause();
    const next=clamp(scale*factor,base,Math.max(5,base*4));
    tx=x-(x-tx)*next/scale;ty=y-(y-ty)*next/scale;scale=next;
    draw();
  }
  function sources(){
    const credits=el('div','yan-credit','台北故宫博物院藏　故书 000060');
    const links=item.media.filter(m=>m.kind==='link');
    for(const [href,label] of [[links[0].url,'馆藏与释文'],[bodySource,'本幅高清图版'],[links.at(-1).url,'全卷图版 · 公共领域']]){
      const link=el('a','',label);link.href=href;link.target='_blank';link.rel='noopener noreferrer';
      credits.append(link);
    }
    copy.append(credits);
  }
  function show(tab,n=-1,animate=true){
    const changingScan=(tab===2)!==(mode===2);
    mode=tab;index=n;rect=mode===2?whole:bodyRect;
    tabs.forEach((t,i)=>t.setAttribute('aria-pressed',i===mode));
    const [,,w,h]=rect;
    Object.assign(paper.style,{width:w+'px',height:h+'px'});
    placeImage();
    copy.replaceChildren();steps.replaceChildren();copy.scrollTop=0;
    if(mode===2){
      copy.append(el('small','','卷首在右　 /　 卷尾在左'),el('h3','','完整原卷'),
        el('p','','从右侧卷首向左展开。朱印密集的部分是颜真卿手书的祭文，左侧还有历代题跋。点击下方缩略图可跳转至任意位置。'));
      steps.append(button('从卷首展开','',()=>{scale=Math.max(base,stage.clientHeight/400);tx=stage.clientWidth-scrollWidth*scale;draw(true);}),
        button('回到本幅','',()=>show(0)));
      sources();
    }else if(mode===1){
      copy.append(el('small','','简体整理　 /　 〔 〕内为补字'),el('h3','','祭侄文稿'));
      for(const line of transcription){
        const p=el('p');
        const hit=passages.findIndex(s=>line.includes(s.title));
        if(hit<0)p.textContent=line;
        else{
          const [before,after]=line.split(passages[hit].title);
          p.append(before,button(passages[hit].title,'yan-link',()=>select(hit)),after);
        }
        copy.append(p);
      }
      sources();
    }else if(n<0){
      copy.append(el('small','','本幅　 /　 纸本墨迹　28.2 × 77 cm'),el('h3','','重点导读'),
        el('p','','安史之乱中，颜季明与父亲颜杲卿遇难。乾元元年，叔父颜真卿写下这篇祭文。'));
      passages.forEach((p,i)=>{
        const b=button(p.title,'yan-row',()=>select(i));
        b.prepend(el('span','','0'+(i+1)));copy.append(b);
      });
      sources();
    }else{
      const p=passages[n];
      copy.append(el('small','','0'+(n+1)+'　/　04　　 '+p.label),el('h3','',p.title),
        el('blockquote','',p.reading),el('p','',p.note));
      steps.append(button(n?'上一处':'回到本幅','',()=>select(n-1)),
        button(n<3?'下一处':'回到本幅','',()=>select(n<3?n+1:-1)));
    }
    frame(animate && !changingScan);
  }
  function select(n){stop();show(0,n);rustle();}
  function status(){
    progress.value=elapsed;
    clock.textContent='0:'+String(Math.floor(elapsed/1000)).padStart(2,'0')+' / 0:45';
    play.textContent=playing?'Ⅱ　暂停导读':elapsed>0&&elapsed<duration?'▶　继续导读':'▶　读完这封祭文';
  }
  function pause(){if(playing){playing=false;cancelAnimationFrame(raf);status();}}
  function stop(){pause();elapsed=0;status();}
  function tick(){
    elapsed=Math.min(duration,performance.now()-start);
    const n=Math.floor(elapsed/(duration/passages.length));
    if(n===passages.length){pause();show(0);return;}
    if(n!==index || mode!==0){show(0,n);rustle();}
    if(Math.floor(elapsed/1000)!==Math.floor(progress.value/1000))status();
    else progress.value=elapsed;
    raf=requestAnimationFrame(tick);
  }
  function run(){
    if(elapsed>=duration)elapsed=0;
    playing=true;start=performance.now()-elapsed;status();tick();
  }
  play.onclick=()=>playing?pause():run();
  find('.yan-restart').onclick=()=>{stop();run();};
  plus.onclick=()=>zoom(1.35);minus.onclick=()=>zoom(1/1.35);
  reset.onclick=()=>{stop();show(mode);};
  stage.onwheel=e=>{
    e.preventDefault();const r=stage.getBoundingClientRect();
    zoom(Math.exp(-e.deltaY*.0025),e.clientX-r.left,e.clientY-r.top);
  };
  stage.onkeydown=e=>{
    const delta={ArrowRight:[-42,0],ArrowLeft:[42,0],ArrowDown:[0,-42],ArrowUp:[0,42]}[e.key];
    if(delta){e.preventDefault();pause();tx+=delta[0];ty+=delta[1];draw();}
    else if(['+','=','-'].includes(e.key))zoom(e.key==='-' ? .8 : 1.25);
  };
  const pointers=new Map();
  function gesture(){
    const [a,b=a]=pointers.values(),r=stage.getBoundingClientRect();
    return [(a.clientX+b.clientX)/2-r.left,(a.clientY+b.clientY)/2-r.top,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)];
  }
  stage.onpointerdown=e=>{
    if(e.target.closest('button') || e.button!==0)return;
    pause();stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);
  };
  stage.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return;
    const [x,y,d]=gesture();pointers.set(e.pointerId,e);
    const [nx,ny,nd]=gesture();
    tx+=nx-x;ty+=ny-y;
    if(d && nd)zoom(nd/d,nx,ny);else draw();
  };
  stage.onlostpointercapture=stage.onpointerup=stage.onpointercancel=e=>pointers.delete(e.pointerId);
  function locate(e){
    const r=locator.getBoundingClientRect(),x=clamp((e.clientX-r.left)/r.width,0,1)*scrollWidth;
    if(mode!==2){stop();show(2,-1,false);}
    scale=Math.max(scale,stage.clientHeight/400);
    tx=stage.clientWidth/2-x*scale;draw();
  }
  locator.onpointerdown=e=>{locator.setPointerCapture(e.pointerId);locate(e);};
  locator.onpointermove=e=>{if(locator.hasPointerCapture(e.pointerId))locate(e);};
  const observer=new ResizeObserver(()=>frame());
  observer.observe(stage);
  show(0,-1,false);status();
  document.addEventListener('visibilitychange',pause);
  return ()=>{
    pause();observer.disconnect();document.removeEventListener('visibilitychange',pause);
    audio?.close();root.remove();
  };
}
