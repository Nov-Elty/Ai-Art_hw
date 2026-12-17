import * as T from 'three';
import {layout,calibration,point} from './data/layout.js';
import {makeArchitecture} from './architecture.js';
import {createMuseumEnvironment} from './gallery-pbr.js';
import {canStand} from './spatial.js';

const normalFov=64;

// In a narrow preview, keep both edges of the manuscript in view. Blend back
// to the regular walking lens as the visitor leaves the opening viewpoint.
function fitOpeningView(camera){
  const view=camera.userData.openingView;
  if(!view)return;
  const distance=Math.hypot(camera.position.x-view.at[0],camera.position.z-view.at[1]);
  const angle=T.MathUtils.degToRad(view.minHorizontalFov/2);
  const wide=T.MathUtils.radToDeg(2*Math.atan(Math.tan(angle)/camera.aspect));
  const fov=T.MathUtils.lerp(T.MathUtils.clamp(wide,normalFov,106),normalFov,T.MathUtils.smoothstep(distance,.25,2));
  if(distance>=2)delete camera.userData.openingView;
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
}

export function setView(camera,view) {
  camera.userData.openingView=view.minHorizontalFov?view:null;
  if(camera.fov!==normalFov){camera.fov=normalFov;camera.updateProjectionMatrix();}
  const [x,z]=view.at, [tx,tz]=view.towards;
  const yaw=Math.atan2(x-tx,z-tz);
  camera.position.set(x,layout.eye,z);
  camera.rotation.set(view.pitch ?? 0,yaw,0,'YXZ');
  return {yaw,pitch:view.pitch ?? 0};
}

export function makeWorld(canvas,white=false) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});

  renderer.shadowMap.enabled=!white;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=0.94;
  const scene=new T.Scene();
  scene.background=new T.Color(white?'#cfcfc9':'#d2cbbd');
  if(!white) {
    scene.environment=createMuseumEnvironment(renderer);
    scene.environmentIntensity=.39;
    scene.fog=new T.FogExp2('#d4cebf',0.0105);
  }
  const camera=new T.PerspectiveCamera(normalFov,1,.055,76);
  const architecture=makeArchitecture(scene,white);
  const topCamera=new T.OrthographicCamera(-1,1,1,-1,.1,50);
  const look=new T.Vector3(), ray=new T.Raycaster(), center=new T.Vector2();
  let top=false, width=0,height=0, valid=layout.views[0].at;
  setView(camera,layout.views[0]);
  // Cap total pixels on high-DPI desktops. During sustained slow motion
  // lower the 3D buffer only. HUD, catalogue and reading UI stay native.
  let fullScale=1,movingScale=1,lastMotion=-Infinity,lastFrame=-Infinity;
  let samples=0,slow=0,fast=0;
  function resolution(now,moving){
    if(moving)lastMotion=now;
    const walking=now-lastMotion<350;
    const elapsed=now-lastFrame;
    lastFrame=now;
    // Count slow frames, not average time. A single shader compile or
    // texture upload should not lower quality for an entire walk.
    if(!walking || elapsed>500){
      samples=slow=fast=0;
    }else{
      if(elapsed>34)slow++;
      if(elapsed<21)fast++;
      if(++samples===20){
        const floor=Math.min(fullScale,Math.sqrt(640000/(width*height)));
        if(slow>=10)movingScale=Math.max(floor,movingScale*.8);
        else if(fast>=17)movingScale=Math.min(fullScale,movingScale*1.1);
        samples=slow=fast=0;
      }
    }
    const scale=walking?movingScale:fullScale;
    if(scale!==renderer.getPixelRatio())renderer.setDrawingBufferSize(width,height,scale);
  }
  function resize() {
    width=canvas.clientWidth || innerWidth; height=canvas.clientHeight || innerHeight;
    fullScale=Math.min(window.devicePixelRatio,1.55,Math.sqrt(2400000/(width*height)));
    movingScale=fullScale;lastFrame=-Infinity;
    renderer.setDrawingBufferSize(width,height,fullScale);
    camera.aspect=width/height; camera.updateProjectionMatrix();
    const [x,z]=point([calibration.imageWidth/2,calibration.imageHeight/2]);
    const w=calibration.imageWidth/calibration.pixelsPerX, d=calibration.imageHeight/calibration.pixelsPerZ;
    const h=Math.max(d,w*height/width), a=h*width/height;
    topCamera.left=-a/2; topCamera.right=a/2; topCamera.top=h/2; topCamera.bottom=-h/2;
    topCamera.up.set(0,0,-1); topCamera.position.set(x,22,z); topCamera.lookAt(x,0,z); topCamera.updateProjectionMatrix();
  }
  function gaze(max=4.8,point=center) {
    if(top) return null;
    camera.updateMatrixWorld();
    // The entrance screen can be viewed from across the foyer.
    ray.setFromCamera(point,camera); ray.far=Math.max(max,10);
    const hits=ray.intersectObjects([architecture.arch,architecture.fittings,...targets],true);
    for(const hit of hits) {
      let mesh=hit.object;
      while(mesh && !mesh.userData.action) mesh=mesh.parent;
      if(mesh) {
        const action=mesh.userData.action;
        return hit.distance<=max || action.kind==='promo' ? action : null;
      }
      if(hit.object.material?.transparent) continue;
      return null;
    }
    return null;
  }
  const targets=[];
  return {renderer,scene,camera,architecture,targets,resize,gaze,look,
    setTop(value){top=value; architecture.setPlan(value);renderer.shadowMap.needsUpdate=true;},
    render(now=performance.now(),moving=false){
      if(width!==canvas.clientWidth || height!==canvas.clientHeight) resize();
      resolution(now,moving);
      if(canStand(camera.position.x,camera.position.z)) valid=[camera.position.x,camera.position.z];
      else if(!top) camera.position.set(valid[0],layout.eye,valid[1]);
      fitOpeningView(camera);
      renderer.render(scene,top?topCamera:camera);
    }
  };
}
