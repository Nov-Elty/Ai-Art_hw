import {layout} from './data/layout.js';
import {step} from './spatial.js';

export function createWalker(canvas, camera, onPause) {
  const keys=new Set(), velocity={x:0,z:0}, joy={f:0,r:0};
  const isTouch=matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints>0;
  let active=false, dragMode=false, dragging=null, dragPointerId=null, sensitivity=1;
  const codes=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  const reset=()=>{keys.clear();velocity.x=0;velocity.z=0;joy.f=0;joy.r=0;dragging=null;dragPointerId=null;};
  function turn(dx,dy) {
    camera.rotation.y-=dx*.0023*sensitivity;
    camera.rotation.x=Math.max(-1.22,Math.min(1.22,camera.rotation.x-dy*.0023*sensitivity));
  }
  document.addEventListener('pointerlockchange',()=>{
    if(active && !dragMode && document.pointerLockElement!==canvas) {
      active=false; reset(); onPause();
    }
  });
  document.addEventListener('pointerlockerror',()=>{ if(active) dragMode=true; });
  document.addEventListener('mousemove',e=>{
    if(active && document.pointerLockElement===canvas) turn(e.movementX,e.movementY);
  });
  canvas.addEventListener('pointerdown',e=>{
    if(active && dragMode && dragPointerId===null && (e.pointerType==='touch' || e.button===0)) {
      dragPointerId=e.pointerId;
      dragging=[e.clientX,e.clientY]; canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener('pointermove',e=>{
    if(!dragging || e.pointerId!==dragPointerId) return;
    const mult=e.pointerType==='touch'?1.55:1;
    turn((e.clientX-dragging[0])*mult,(e.clientY-dragging[1])*mult); dragging=[e.clientX,e.clientY];
  });
  const endDrag=e=>{ if(e.pointerId===dragPointerId){dragging=null;dragPointerId=null;} };
  canvas.addEventListener('pointerup',endDrag);
  canvas.addEventListener('pointercancel',endDrag);
  document.addEventListener('keydown',e=>{
    if(!active || e.target.closest?.('input, textarea, select, [contenteditable]') || e.isComposing) return;
    if(codes.includes(e.code)){ e.preventDefault(); keys.add(e.code); }
  });
  document.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',reset);
  function pause() {
    active=false; dragMode=false; reset();
    if(document.pointerLockElement===canvas) document.exitPointerLock();
  }
  return {
    pause,
    get active(){return active;},
    get dragMode(){return dragMode;},
    get isTouch(){return isTouch;},
    get moving(){return Math.hypot(velocity.x,velocity.z)>.2;},
    setJoy(f,r){joy.f=Math.max(-1,Math.min(1,f));joy.r=Math.max(-1,Math.min(1,r));},
    start(drag=false){
      reset(); active=true; dragMode=drag || isTouch || !canvas.requestPointerLock;
      if(!dragMode){
        try { canvas.requestPointerLock()?.catch(()=>{ if(active) dragMode=true; }); }
        catch { dragMode=true; }
      }
    },
    set sensitivity(value){sensitivity=value;},
    update(dt){
      if(!active) return;
      const down=(a,b)=>Number(keys.has(a)||keys.has(b));
      const f=Math.max(-1,Math.min(1,down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+joy.f));
      const r=Math.max(-1,Math.min(1,down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+joy.r));
      const angle=camera.rotation.y, speed=layout.speed/Math.max(1,Math.hypot(f,r));
      const targetX=(r*Math.cos(angle)-f*Math.sin(angle))*speed;
      const targetZ=(-r*Math.sin(angle)-f*Math.cos(angle))*speed;
      const blend=1-Math.exp(-dt*13);
      velocity.x+=(targetX-velocity.x)*blend; velocity.z+=(targetZ-velocity.z)*blend;
      step(camera.position,velocity.x*dt,velocity.z*dt);
    }
  };
}
