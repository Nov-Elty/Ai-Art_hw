import {layout} from './data/layout.js';
import {step} from './spatial.js';

export function createWalker(canvas, camera, onPause) {
  const keys=new Set(), velocity={x:0,z:0};
  let active=false, dragMode=false, dragging=null, sensitivity=1;
  const codes=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  const reset=()=>{keys.clear();velocity.x=0;velocity.z=0;dragging=null;};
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
    if(active && dragMode && e.button===0) {
      dragging=[e.clientX,e.clientY]; canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener('pointermove',e=>{
    if(!dragging) return;
    turn(e.clientX-dragging[0],e.clientY-dragging[1]); dragging=[e.clientX,e.clientY];
  });
  canvas.addEventListener('pointerup',()=>{dragging=null;});
  canvas.addEventListener('pointercancel',()=>{dragging=null;});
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
    get moving(){return Math.hypot(velocity.x,velocity.z)>.2;},
    start(drag=false){
      reset(); active=true; dragMode=drag || !canvas.requestPointerLock;
      if(!dragMode){
        try { canvas.requestPointerLock()?.catch(()=>{ if(active) dragMode=true; }); }
        catch { dragMode=true; }
      }
    },
    set sensitivity(value){sensitivity=value;},
    update(dt){
      if(!active) return;
      const down=(a,b)=>Number(keys.has(a)||keys.has(b));
      const f=down('KeyW','ArrowUp')-down('KeyS','ArrowDown');
      const r=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
      const angle=camera.rotation.y, speed=layout.speed/Math.max(1,Math.hypot(f,r));
      const targetX=(r*Math.cos(angle)-f*Math.sin(angle))*speed;
      const targetZ=(-r*Math.sin(angle)-f*Math.cos(angle))*speed;
      const blend=1-Math.exp(-dt*13);
      velocity.x+=(targetX-velocity.x)*blend; velocity.z+=(targetZ-velocity.z)*blend;
      step(camera.position,velocity.x*dt,velocity.z*dt);
    }
  };
}
