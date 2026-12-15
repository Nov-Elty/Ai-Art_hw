import './styles.css';
import './landing.css';
import {layout} from './data/layout.js';
import {exhibition,units} from './data/exhibition.js';
import {areaAt,asset} from './spatial.js';
import {makeWorld,referenceImage,setView} from './world.js';
import {addDisplays} from './displays.js';
import {createWalker} from './walker.js';
import {makeMap} from './minimap.js';
import {createNoteService,createMultiplayerService,createChatService} from './services.js';
import {createNoteWall} from './note-wall.js';
import {createUnit4Installations} from './unit4-installations.js';
import {createVisitorLayer} from './visitors.js';
import {createCatalogue,noteUI} from './catalogue.js';
import {$,button,el} from './dom.js';

const params=new URLSearchParams(location.search);
const debug=params.has('debug') || params.has('plan') || params.has('view') || params.has('white');
const demo=params.has('demo');
const worldOnly=params.has('capture');
$('app').innerHTML=`
  <canvas id="world" tabindex="-1" aria-label="三维展厅"></canvas>
  <section id="landing" class="landing" aria-labelledby="exhibition-title">
    <figure class="cover"><img src="${asset(exhibition.cover)}" fetchpriority="high" alt="月下的人像与蝶翼，白色彼岸花间点缀朱红花瓣"></figure>
    <div class="invitation">
      <p class="institution">北京大学<span></span>视觉艺术与计算美学课程展览</p>
      <div class="intro">
        <h1 id="exhibition-title"><img src="${asset('assets/visual/title.png')}" width="2080" height="952" alt="${exhibition.title}"></h1>
        <p class="subtitle">${exhibition.subtitle}</p>
        <p class="intro-copy">${exhibition.intro}</p>
        <form id="entrance-form">
          <div class="entrance-actions">
            <button id="enter" class="primary entrance-button" disabled>准备展厅 <span aria-hidden="true">⟶</span></button>
            <button id="landing-catalogue" type="button" class="quiet landing-catalogue">浏览展品图录</button>
          </div>
          <label class="nickname" for="nickname"><span>参观昵称</span><input id="nickname" maxlength="18" placeholder="选填" autocomplete="off"></label>
        </form>
        <div class="loading" id="loading"><progress id="progress" max="100" value="0" aria-label="资源加载进度"></progress><span id="load-label" role="status">正在准备展厅</span></div>
      </div>
      <p class="keys-line"><span>W A S D</span> 移动 <i></i><span>鼠标</span> 环视 <i></i><span>E</span> 打开或关闭展品</p>
    </div>
    <div class="landing-index" aria-label="展览单元">${Object.entries(units).filter(([,u])=>u.number).map(([id,u])=>`<div><img src="${asset('assets/visual/'+u.motif+'.webp')}" alt=""><strong><span class="visually-hidden">${u.title}</span><img class="chapter-title" src="${asset('assets/visual/'+id+'.png')}" alt=""></strong><span>${u.cue}</span></div>`).join('')}</div>
  </section>
  <div id="hud" hidden>
    <header class="hud-top">
      <div class="room-label"><img id="zone-art" alt=""><p>${exhibition.title}</p><h2 id="zone">入口与主视觉</h2></div>
      <div class="toolbar">
        <span id="connection" class="status-pill">${demo?'本地演示':'单机参观'}</span>
        <button id="gallery-catalogue" class="hud-button">展品图录</button>
        <button id="help" class="hud-button">帮助</button>
        <button id="settings" class="hud-button">设置</button>
      </div>
    </header>
    <div id="reticle" aria-hidden="true"><svg id="gaze-ring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/></svg></div>
    <button id="interaction" class="interaction" hidden></button>
    <div id="toast" class="toast" role="status" hidden></div>
    <button id="chat-toggle" class="chat-toggle hud-button">聊天室 <span>＋</span></button>
    <aside id="chat" class="chat-panel" aria-label="聊天室" hidden>
      <div class="chat-title"><h2>聊天室</h2><button id="chat-close" class="quiet" aria-label="折叠聊天室">收起</button></div>
      <p class="caption" id="chat-status">${demo?'本地演示，消息仅在当前页面可见。':'多人联机尚未接入。'}</p>
      <p id="online" class="caption">在线人数 —</p>
      <div id="messages" class="messages" role="log"></div>
      <form id="chat-form"><label for="chat-input" class="visually-hidden">聊天消息</label><input id="chat-input" maxlength="240" placeholder="${demo?'输入演示消息':'等待实时连接'}" ${demo?'':'disabled'}><button type="submit" ${demo?'':'disabled'}>发送</button></form>
    </aside>
    <aside id="map-panel" class="map-panel" aria-label="展馆小地图"><div><span>展厅平面</span><button id="map-button" class="quiet" aria-label="查看平面图">展开</button></div><canvas id="map" role="img" aria-label="展厅结构和参观者位置"></canvas></aside>
    <div id="resume" class="resume" hidden><button id="continue" class="primary">继续漫游</button><button id="resume-settings" class="quiet">操作与设置</button></div>
    <div id="touch-joy" class="touch-joy" aria-label="移动摇杆" hidden><div id="touch-knob" class="touch-knob"></div></div>
    <p id="drag-hint" class="drag-hint" hidden>拖动鼠标环视 · Esc 暂停</p>
  </div>
  <div id="debug" class="debug" hidden>
    <output id="pose" aria-label="开发机位"></output><button id="plan-toggle" class="quiet">俯视</button>
    <label><input id="underlay" type="checkbox" checked>原图叠加</label>
    <select id="views" aria-label="验收机位"><option value="">选择验收机位</option></select>
  </div>
  <dialog id="dialog" class="catalogue" aria-labelledby="dialog-title"><div class="dialog-bar"><button class="close quiet" aria-label="关闭窗口">关闭 <span aria-hidden="true">×</span></button></div><div class="dialog-content"></div></dialog>
`;
const canvas=$('world'),hud=$('hud'), landing=$('landing');
const reportProgress=(pct,label)=>{$('progress').value=pct;$('load-label').textContent=label;};
let world,walker,notes,wall,unit4,visitorLayer,drawMap;
let entered=false,top=false,hideHud=false,mapVisible=true,nickname='',action=null,zone='',toastTimer;
let interactionMode=null;
const debugControls=debug;
function refreshResume() {
  $('resume').hidden=!(entered && !top && !catalogue.isOpen && $('chat').hidden && !walker?.active && !worldOnly);
}
const catalogue=createCatalogue($('dialog'),resumeWalk=>{
  const mode=interactionMode;
  interactionMode=null;
  if(resumeWalk && mode)resume(mode==='drag');
  else refreshResume();
});
$('dialog').querySelector('.close').addEventListener('click',()=>catalogue.close());
$('landing-catalogue').onclick=()=>catalogue.index();
$('gallery-catalogue').onclick=openCollection;
function openCollection(){
  if(!walker || top || catalogue.isOpen)return;
  $('chat').hidden=true;$('chat-toggle').hidden=false;
  interactionMode=walker.active ? (walker.dragMode?'drag':'lock') : null;
  block();catalogue.index(zone==='unit3'?3:zone==='unit4'?4:1);
}
const chat=createChatService({demo}), multiplayer=createMultiplayerService({demo});
if(multiplayer.onlineCount!==null)$('online').textContent='在线人数 '+multiplayer.onlineCount;

function toast(text) {
  $('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').hidden=true,2700);
}

function block() {
  walker?.pause();$('interaction').hidden=true;$('resume').hidden=true;
}

function onNotePublished(note) {
  unit4?.sproutFlower(note);
  unit4?.igniteNextStar();
  toast('便签已贴到墙上');
}

function activate() {
  if(!entered || top || catalogue.isOpen || !$('chat').hidden)return;
  const target=world.gaze();
  if(!target)return;
  if(target.kind==='star') {
    unit4?.igniteStar(target.star);
    return;
  }
  interactionMode=walker.dragMode?'drag':'lock';
  block();
  if(target.kind==='preface')catalogue.preface();
  if(target.kind==='exhibit')catalogue.exhibit(target.item);
  if(target.kind==='wall')notes.wall(nickname,onNotePublished);
  if(target.kind==='workshop')notes.editor(nickname,onNotePublished);
  if(target.kind==='note')notes.read(target.note,()=>notes.wall(nickname,onNotePublished));
  if(target.kind==='flower')notes.read(target.note);
}

function resume(drag=false) {
  if(top)setTop(false);
  if(catalogue.isOpen)catalogue.close(false);
  $('chat').hidden=true;$('chat-toggle').hidden=false;
  canvas.focus({preventScroll:true});walker.start(drag);refreshResume();
}

function controls(page='pause',returnMode=walker?.active ? (walker.dragMode?'drag':'lock') : null) {
  if(!world) return;
  interactionMode=returnMode;
  block();
  const panel=catalogue.open(exhibition.title,page==='help'?'参观指南':page==='settings'?'设置':'漫游已暂停');
  if(page!=='settings') {
    const keys=el('dl','controls-list');
    for(const [key,description] of [['W A S D','沿地面移动'],['鼠标','环视展厅'],['E 或点击','打开或关闭当前展品'],['I','浏览展品图录'],['Esc','退出鼠标锁定并暂停'],['H','切换参观界面'],['C','打开聊天室'],['M','切换小地图']]){
      keys.append(el('dt','',key),el('dd','',description));
    }
    panel.append(keys);
  }
  if(page!=='help'){
    const settings=el('div','settings-list');
    const addSwitch=(label,current,callback)=>{
      const field=el('label','check'), input=el('input');input.type='checkbox';input.checked=current;
      input.addEventListener('change',()=>callback(input.checked));field.append(input,el('span','',label));settings.append(field);
    };
    addSwitch('显示小地图',mapVisible,value=>{mapVisible=value;syncHud();});
    addSwitch('隐藏参观界面',hideHud,value=>{hideHud=value;syncHud();});
    const range=el('input');range.type='range';range.min='.55';range.max='1.65';range.step='.05';range.value=String(sensitivity);
    range.addEventListener('input',()=>{sensitivity=Number(range.value);walker.sensitivity=sensitivity;});
    const label=el('label','field');label.append(el('span','','鼠标灵敏度'),range);settings.append(label);
    panel.append(settings);
  }
  const actions=el('div','dialog-actions');
  actions.append(button('继续漫游','primary',()=>resume()),button('使用拖动环视','quiet',()=>resume(true)),button('回到入口','quiet',()=>{
    setView(world.camera,layout.views[0]);catalogue.close();
  }));
  panel.append(actions);
}

let sensitivity=1;
function syncHud() {
  hud.classList.toggle('minimal',hideHud);
  $('map-panel').hidden=!mapVisible;
}

function renderMessage(message) {
  const row=el('div','message');
  row.append(el('strong','',message.name),el('p','',message.text));
  $('messages').append(row);$('messages').scrollTop=$('messages').scrollHeight;
}

chat.subscribe(renderMessage);
chat.list().then(history=>history.forEach(renderMessage));
function openChat() {
  if(!world || top || catalogue.isOpen)return;
  block();$('chat').hidden=false;$('chat-toggle').hidden=true;
  if(demo)$('chat-input').focus();else $('chat-close').focus();
}

$('chat-form').addEventListener('submit',async e=>{
  e.preventDefault();if(e.isComposing || !demo)return;
  const input=$('chat-input');
  if(input.dataset.composing==='true')return;
  const value=input.value;
  await chat.send(nickname,value);
  if(input.value===value)input.value='';
});
$('chat-input').addEventListener('compositionstart',e=>e.target.dataset.composing='true');
$('chat-input').addEventListener('compositionend',e=>e.target.dataset.composing='false');
$('chat-input').addEventListener('keydown',e=>{
  if(e.key==='Enter' && (e.isComposing || e.keyCode===229 || e.target.dataset.composing==='true')) e.preventDefault();
});
$('chat-toggle').onclick=openChat;
$('chat-close').onclick=()=>{$('chat').hidden=true;$('chat-toggle').hidden=false;refreshResume();};
$('continue').onclick=()=>resume();
$('resume-settings').onclick=()=>controls();
$('settings').onclick=()=>controls('settings');
$('help').onclick=()=>controls('help');
$('interaction').onclick=()=>activate();
$('map-button').onclick=()=>setTop(true);

const touchJoy=$('touch-joy'), touchKnob=$('touch-knob');
let joyPointerId=null;
function updateTouchJoy(e){
  const rect=touchJoy.getBoundingClientRect();
  const cx=rect.left+rect.width/2, cy=rect.top+rect.height/2;
  const maxR=rect.width*0.38;
  let dx=e.clientX-cx, dy=e.clientY-cy;
  const dist=Math.hypot(dx,dy);
  if(dist>maxR){dx=dx/dist*maxR; dy=dy/dist*maxR;}
  touchKnob.style.transform=`translate(${dx}px, ${dy}px)`;
  walker?.setJoy(-dy/maxR, dx/maxR);
}
function resetTouchJoy(){
  joyPointerId=null;
  touchKnob.style.transform='translate(0px, 0px)';
  walker?.setJoy(0,0);
}
touchJoy.addEventListener('pointerdown',e=>{
  if(joyPointerId!==null)return;
  e.stopPropagation();
  joyPointerId=e.pointerId;
  touchJoy.setPointerCapture(e.pointerId);
  updateTouchJoy(e);
});
touchJoy.addEventListener('pointermove',e=>{
  if(e.pointerId!==joyPointerId)return;
  e.stopPropagation();
  updateTouchJoy(e);
});
touchJoy.addEventListener('pointerup',e=>{ if(e.pointerId===joyPointerId) resetTouchJoy(); });
touchJoy.addEventListener('pointercancel',e=>{ if(e.pointerId===joyPointerId) resetTouchJoy(); });

const overlay=referenceImage();overlay.id='plan-reference';overlay.hidden=true;overlay.className='plan-reference';
$('app').append(overlay);
function fitReference() {
  if(!top)return;
  const fit=world.resize();
  overlay.style.width=fit.width+'%';overlay.style.height=fit.height+'%';
}
function setTop(value) {
  top=value;
  if(value)block();
  world.setTop(value);
  $('plan-toggle').textContent=value?'返回展厅':'俯视';
  $('underlay').disabled=!value;
  overlay.hidden=!value || !$('underlay').checked;
  $('debug').hidden=!(debugControls || value);
  fitReference();refreshResume();
}

$('plan-toggle').onclick=()=>setTop(!top);
$('underlay').onchange=()=>{overlay.hidden=!top || !$('underlay').checked;};
for(const view of layout.views){
  const option=el('option','',view.title);option.value=view.id;$('views').append(option);
}
$('views').onchange=e=>{
  const view=layout.views.find(v=>v.id===e.target.value);
  if(view){setView(world.camera,view);setTop(false);}
};
$('views').hidden=!debugControls;
window.addEventListener('resize',fitReference);

document.addEventListener('keydown',e=>{
  const typing=e.target.closest?.('input, textarea, select, [contenteditable]');
  if(!entered || e.isComposing || e.repeat)return;
  if(e.code==='Escape' && !$('chat').hidden){e.preventDefault();$('chat-close').click();return;}
  if(e.code==='Escape' && top){e.preventDefault();setTop(false);return;}
  if(e.code==='Escape' && catalogue.isOpen){e.preventDefault();catalogue.close();return;}
  if(e.code==='Escape' && walker.active && !walker.locked){e.preventDefault();controls();return;}
  if(typing)return;
  if(catalogue.isOpen) {
    if(e.code==='KeyE' && interactionMode) {
      e.preventDefault();
      catalogue.close();
    }
    return;
  }
  if(!$('chat').hidden || top)return;
  if(e.code==='KeyE'){e.preventDefault();activate();}
  if(e.code==='KeyI')openCollection();
  if(e.code==='KeyH'){hideHud=!hideHud;syncHud();}
  if(e.code==='KeyM'){mapVisible=!mapVisible;syncHud();}
  if(e.code==='KeyC')openChat();
});
canvas.addEventListener('click',()=>{
  if(!entered || catalogue.isOpen || top || !$('chat').hidden)return;
  if(walker.active && !walker.dragMode)activate();
  if(!walker.active && action)activate();
});
$('entrance-form').addEventListener('submit',e=>{
  e.preventDefault();nickname=$('nickname').value.trim();enter();resume();
});
function enter(){
  landing.hidden=true;entered=true;hud.hidden=worldOnly;
  $('debug').hidden=worldOnly || !debugControls;
  refreshResume();
}

async function start() {
  reportProgress(24,'正在建立展厅');
  await new Promise(requestAnimationFrame);
  world=makeWorld(canvas,params.has('white'));
  walker=createWalker(canvas,world.camera,()=>controls('pause','lock'));
  drawMap=makeMap($('map'));
  reportProgress(61,'正在布置展品');
  await new Promise(requestAnimationFrame);
  if(!params.has('white')){
    addDisplays(world);wall=createNoteWall(world);
    unit4=createUnit4Installations(world,{onToast:toast});
    notes=noteUI(catalogue,createNoteService(),wall.per,(all,page,id)=>wall.render(all,page,id));
    await notes.ready;
    unit4.populateMeadow(notes.getNotes());
  } else notes={wall(){},read(){},editor(){},getNotes:()=>[]};
  visitorLayer=createVisitorLayer(world.scene,multiplayer);
  multiplayer.connect();
  const requested=layout.views.find(v=>v.id===params.get('view'));
  if(requested)setView(world.camera,requested);
  if(debugControls || worldOnly){enter();setTop(params.has('plan')); if(worldOnly)$('debug').hidden=true;}
  if(params.has('bare'))overlay.hidden=true;
  reportProgress(100,'展厅已准备好');
  $('loading').hidden=true;
  $('enter').disabled=false;$('enter').firstChild.textContent='进入展览 ';
  let last=performance.now(),lastGaze=0,poseAt=0;
  function frame(now){
    const dt=Math.min(.045,(now-last)/1000);last=now;
    if(entered){
      walker.update(dt);visitorLayer.update(dt,now);wall?.tick(now,dt);unit4?.tick(now,dt,world.camera.position);
      if(wall){
        const prog=wall.getAwakenProgress();
        const ring=$('gaze-ring');
        if(ring){
          ring.classList.toggle('active',prog>0.02);
          ring.style.setProperty('--p',String(prog));
        }
      }
      canvas.classList.toggle('drag-mode',walker.active && walker.dragMode);
      canvas.classList.toggle('mouse-look',walker.active && !walker.dragMode);
      const showTouch=walker.isTouch && walker.active && !top && !catalogue.isOpen && $('chat').hidden && !worldOnly;
      touchJoy.hidden=!showTouch;
      $('drag-hint').hidden=!(walker.active && walker.dragMode) || walker.isTouch;
      if(now-lastGaze>65){
        lastGaze=now;
        if(debugControls)$('pose').value=[world.camera.position.x,world.camera.position.z,world.camera.rotation.y].map(n=>n.toFixed(3)).join(', ');
        const next=areaAt(world.camera.position.x,world.camera.position.z);
        if(next!==zone){
          zone=next;
          const heading=$('zone');
          if(units[zone].number){
            const title=new Image();
            title.className='chapter-title';
            title.alt=units[zone].title;
            title.src=asset('assets/visual/'+zone+'.png');
            heading.replaceChildren(title);
          }else heading.textContent=units[zone].title;
          $('zone-art').src=asset('assets/visual/'+(units[zone].motif ?? 'sprig')+'.webp');
        }
        action=top||catalogue.isOpen||!$('chat').hidden?null:world.gaze();
        wall?.setGaze(action);
        $('interaction').hidden=!action || (!walker.active && !$('resume').hidden) || top;
        if(action)$('interaction').textContent=(walker.isTouch?'点击  ·  ':'E  ·  ')+action.title;
        if(mapVisible)drawMap(world.camera);
      }
      if(walker.active && now-poseAt>100) {
        poseAt=now;multiplayer.publishPose({x:world.camera.position.x,z:world.camera.position.z,yaw:world.camera.rotation.y,walking:walker.moving});
      }
      if (!catalogue.isOpen || zone!=='unit4') world.render();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
start().catch(error=>{
  console.error(error);
  reportProgress(0,'展厅初始化失败。请确认浏览器支持 WebGL 2，再刷新页面。');
});
