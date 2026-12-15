import {layout} from './data/layout.js';
import {step} from './spatial.js';

export function createWalker(canvas, camera, onPause) {
  const keys=new Set(), velocity={x:0,z:0}, joy={f:0,r:0};
  const coarseTouch=matchMedia('(pointer: coarse) and (hover: none)').matches;
  let touchUsed=coarseTouch;
  let active=false, dragMode=false, requestingLock=false, releasingLock=false;
  let freeCursor=false, ctrlPending=false;
  let dragging=null, dragPointerId=null, sensitivity=1, bobPhase=0;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const codes=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  const reset=()=>{keys.clear();velocity.x=0;velocity.z=0;joy.f=0;joy.r=0;dragging=null;dragPointerId=null;ctrlPending=false;};
  window.addEventListener('pointerdown',e=>{ if(e.pointerType==='touch') touchUsed=true; },{passive:true});
  function turn(dx,dy) {
    camera.rotation.y-=dx*.0023*sensitivity;
    camera.rotation.x=Math.max(-1.22,Math.min(1.22,camera.rotation.x-dy*.0023*sensitivity));
  }
  const lockFailed=()=>{requestingLock=false;};
  const hasLock=()=>document.pointerLockElement===canvas;
  const mouseLook=()=>active && !freeCursor && !dragMode;
  function toggleCursor(){
    if(!active)return;
    freeCursor=!freeCursor;
    if(freeCursor){
      if(dragPointerId!==null && canvas.hasPointerCapture(dragPointerId))canvas.releasePointerCapture(dragPointerId);
      dragging=null;dragPointerId=null;
      releaseLock();
    }else requestLock();
  }
  function releaseLock(){
    if(!hasLock())return;
    releasingLock=true;
    document.exitPointerLock();
  }
  function requestLock(){
    if(!mouseLook() || hasLock() || requestingLock || !canvas.requestPointerLock)return;
    requestingLock=true;
    try { canvas.requestPointerLock()?.catch(lockFailed); }
    catch { lockFailed(); }
  }
  document.addEventListener('pointerlockchange',()=>{
    requestingLock=false;
    if(hasLock()){
      if(mouseLook())releasingLock=false;
      else releaseLock();
      return;
    }
    if(releasingLock){releasingLock=false;return;}
    if(mouseLook()){active=false;reset();onPause();}
  });
  document.addEventListener('pointerlockerror',lockFailed);
  document.addEventListener('mousemove',e=>{
    // After native Escape, the browser needs another activation before it will lock again.
    if(mouseLook() && (hasLock() || e.target===canvas))turn(e.movementX,e.movementY);
  });
  canvas.addEventListener('pointerdown',e=>{
    if(freeCursor)return;
    if(e.pointerType==='mouse' && e.button===0)requestLock();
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
    // Decide on keyup so Ctrl+C, Ctrl+W and other shortcuts keep their meaning.
    if(!e.repeat)ctrlPending=e.key==='Control' && !e.altKey && !e.metaKey && !e.shiftKey;
    if(e.ctrlKey || e.metaKey || e.altKey)return;
    if(codes.includes(e.code)){
      if(!e.repeat && e.isTrusted)requestLock();
      e.preventDefault();keys.add(e.code);
    }
  });
  document.addEventListener('keyup',e=>{
    keys.delete(e.code);
    if(e.key==='Control' && ctrlPending){
      ctrlPending=false;
      toggleCursor();
    }
  });
  window.addEventListener('pointerdown',()=>{ctrlPending=false;});
  window.addEventListener('wheel',()=>{ctrlPending=false;},{passive:true});
  window.addEventListener('blur',reset);
  function pause() {
    active=false;dragMode=false;reset();releaseLock();
  }
  return {
    pause,toggleCursor,
    get freeCursor(){return freeCursor;},
    get active(){return active;},
    get dragMode(){return dragMode;},
    get locked(){return hasLock();},
    get isTouch(){return touchUsed;},
    get moving(){return Math.hypot(velocity.x,velocity.z)>.2;},
    setJoy(f,r){joy.f=Math.max(-1,Math.min(1,f));joy.r=Math.max(-1,Math.min(1,r));},
    start(drag=false){
      reset();active=true;dragMode=drag || touchUsed;requestLock();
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
      if(!reducedMotion){
        const spd=Math.hypot(velocity.x,velocity.z);
        if(spd>0.18){
          bobPhase+=dt*Math.min(1.15,spd/layout.speed)*8.2;
          const targetY=layout.eye+Math.sin(bobPhase)*0.015;
          camera.position.y+=(targetY-camera.position.y)*Math.min(1,dt*12);
        } else {
          camera.position.y+=(layout.eye-camera.position.y)*Math.min(1,dt*8);
        }
      }
    }
  };
}
