import {drawEntrancePrint,entranceArtwork,printSerif} from './entrance-print.js';
import {initial,exhibitionLayout,layers,layerTransform,posterKey,draftKey,printHeight,printWidth,printInset,readLayout} from './entrance-layout.js';

const $=id=>document.getElementById(id);
const canvas=$('art'),ctx=canvas.getContext('2d'),outline=$('outline');
const undo=[],redo=[];
let images,drag,historyTimer,queued=false,selected='moon',showOutline=true;
let layout=readLayout(draftKey);
const fields=[
  ['scale','大小',10,300,'%'],
  ['x','左右位置',-printWidth,printWidth,'px'],
  ['y','上下位置',-printHeight,printHeight,'px']
];
const settings=()=>layout[selected]??initial();
const parentTransform=()=>layers[selected].parent?layerTransform(layout,layers[selected].parent):{s:1,tx:0,ty:0};

function store(key){
  try{localStorage.setItem(key,JSON.stringify(layout));return true;}
  catch{$('status').textContent='浏览器未允许保存';return false;}
}
function refresh(){
  const values=settings();
  for(const [key] of fields){
    $(key).value=values[key];
    if(document.activeElement!==$(key+'-value'))$(key+'-value').value=values[key];
  }
  $('undo').disabled=!undo.length;
  $('redo').disabled=!redo.length;
  const [x,y,w,h]=layers[selected].box;
  const {s,tx,ty}=layerTransform(layout,selected),parent=parentTransform();
  outline.hidden=!showOutline;
  Object.assign(outline.style,{
    left:((x*s+tx)*parent.s+parent.tx)/printWidth*100+'%',
    top:((y*s+ty)*parent.s+parent.ty+printInset)/printHeight*100+'%',
    width:w*s*parent.s/printWidth*100+'%',height:h*s*parent.s/printHeight*100+'%',
    borderRadius:selected==='moon'?'50%':'0'
  });
  if(!queued){
    queued=true;
    requestAnimationFrame(()=>{
      queued=false;
      drawEntrancePrint(ctx,images,printSerif,layout);
    });
  }
}
function saveDraft(){
  refresh();
  if(store(draftKey))$('status').textContent='草稿已保存';
}
function endGroup(){
  clearTimeout(historyTimer);historyTimer=null;
}
function commit(next,group=false){
  if(JSON.stringify(next)===JSON.stringify(layout))return;
  if(!group || !historyTimer){
    undo.push(layout);
    if(undo.length>80)undo.shift();
    redo.length=0;
  }
  endGroup();
  if(group)historyTimer=setTimeout(endGroup,600);
  layout=next;saveDraft();
}
function adjust(change,group=false){
  const values={...settings(),...change};
  for(const [key,,min,max] of fields)values[key]=Math.round(Math.max(min,Math.min(max,values[key])));
  commit({...layout,[selected]:values},group);
}
function stepHistory(from,to){
  if(!from.length)return;
  endGroup();to.push(layout);layout=from.pop();saveDraft();
}
for(const [id,layer] of Object.entries(layers)){
  $('layer').add(new Option((layer.parent?'　'+ '↳ ':'')+layer.name,id));
}
$('layer').onchange=e=>{endGroup();selected=e.target.value;refresh();};
for(const [key,name,min,max,unit] of fields){
  const field=document.createElement('div');
  field.innerHTML='<div class="row"><label for="'+key+'">'+name+'</label><div class="value"><input type="number" aria-label="'+name+'数值" id="'+key+'-value"><span>'+unit+'</span></div></div><input type="range" id="'+key+'">';
  $('fields').append(field);
  const slider=$(key),number=$(key+'-value');
  for(const input of [slider,number]){input.min=min;input.max=max;input.step=1;}
  slider.oninput=()=>adjust({[key]:slider.valueAsNumber},true);
  slider.onchange=endGroup;
  number.oninput=()=>{
    if(number.validity.valid && Number.isFinite(number.valueAsNumber))adjust({[key]:number.valueAsNumber},true);
  };
  number.onchange=()=>{
    if(Number.isFinite(number.valueAsNumber))adjust({[key]:number.valueAsNumber},true);
    number.value=settings()[key];endGroup();
  };
  number.onblur=()=>{number.value=settings()[key];endGroup();};
  number.onkeydown=e=>{if(e.key==='Enter')number.blur();};
}
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0 || drag)return;
  endGroup();canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:settings(),
    pixels:printWidth/canvas.getBoundingClientRect().width/parentTransform().s};
});
canvas.addEventListener('pointermove',e=>{
  if(!drag || drag.id!==e.pointerId)return;
  adjust({x:drag.start.x+(e.clientX-drag.x)*drag.pixels,
    y:drag.start.y+(e.clientY-drag.y)*drag.pixels},true);
});
canvas.addEventListener('lostpointercapture',()=>{drag=null;endGroup();});
canvas.addEventListener('wheel',e=>{
  if(e.ctrlKey || e.metaKey || !e.deltaY)return;
  e.preventDefault();
  adjust({scale:settings().scale-Math.sign(e.deltaY)*(e.shiftKey?1:3)},true);
},{passive:false});
document.addEventListener('keydown',e=>{
  if(!images || e.target.matches('input,select') || e.isComposing)return;
  if(e.ctrlKey || e.metaKey){
    if(e.code==='KeyZ' || e.code==='KeyY'){
      e.preventDefault();$(e.shiftKey || e.code==='KeyY'?'redo':'undo').click();
    }
    return;
  }
  const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
  if(!arrows[e.key])return;
  e.preventDefault();
  const [dx,dy]=arrows[e.key],delta=e.shiftKey?10:1;
  adjust({x:settings().x+delta*dx,y:settings().y+delta*dy},true);
});
$('undo').onclick=()=>stepHistory(undo,redo);
$('redo').onclick=()=>stepHistory(redo,undo);
$('reset').onclick=()=>adjust(exhibitionLayout()[selected]??initial());
$('reset-all').onclick=()=>commit(exhibitionLayout());
$('preview').onclick=()=>{
  showOutline=!showOutline;
  $('preview').textContent=showOutline?'隐藏选框':'显示选框';
  $('preview').setAttribute('aria-pressed',String(!showOutline));
  refresh();
};
$('apply').onclick=()=>{
  if(store(posterKey))$('status').textContent='已应用到本机展厅';
};
entranceArtwork().then(art=>{
  if(!art.every(Boolean))throw new Error('Missing entrance artwork');
  images=art;
  $('controls').disabled=$('apply').disabled=false;
  $('status').textContent=JSON.stringify(layout)===JSON.stringify(readLayout())?'与展厅一致':'已恢复草稿';
  refresh();
}).catch(()=>{$('status').textContent='素材加载失败，请刷新';});
