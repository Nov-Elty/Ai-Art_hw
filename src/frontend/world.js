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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.55));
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
    scene.fog=new T.FogExp2('#d4cebf',0.0105);
  }
  const camera=new T.PerspectiveCamera(normalFov,1,.055,76);
  const architecture=makeArchitecture(scene,white);
  const topCamera=new T.OrthographicCamera(-1,1,1,-1,.1,50);
  const look=new T.Vector3(), ray=new T.Raycaster(), center=new T.Vector2();
  let top=false, width=0,height=0, valid=layout.views[0].at;
  setView(camera,layout.views[0]);
  function resize() {
    width=canvas.clientWidth || innerWidth; height=canvas.clientHeight || innerHeight;
    renderer.setSize(width,height,false);
    camera.aspect=width/height; camera.updateProjectionMatrix();
    const [x,z]=point([calibration.imageWidth/2,calibration.imageHeight/2]);
    const w=calibration.imageWidth/calibration.pixelsPerX, d=calibration.imageHeight/calibration.pixelsPerZ;
    const h=Math.max(d,w*height/width), a=h*width/height;
    topCamera.left=-a/2; topCamera.right=a/2; topCamera.top=h/2; topCamera.bottom=-h/2;
    topCamera.up.set(0,0,-1); topCamera.position.set(x,22,z); topCamera.lookAt(x,0,z); topCamera.updateProjectionMatrix();
  }
  function gaze(max=4.8,point=center) {
    if(top) return null;
    ray.setFromCamera(point,camera); ray.far=max;
    const hits=ray.intersectObjects([architecture.arch,architecture.fittings,...targets],true);
    for(const hit of hits) {
      let mesh=hit.object;
      while(mesh && !mesh.userData.action) mesh=mesh.parent;
      if(mesh) return mesh.userData.action;
      if(hit.object.material?.transparent) continue;
      return null;
    }
    return null;
  }
  const targets=[];
  return {renderer,scene,camera,architecture,targets,resize,gaze,look,
    setTop(value){top=value; architecture.setPlan(value);},
    render(){
      if(width!==canvas.clientWidth || height!==canvas.clientHeight) resize();
      if(canStand(camera.position.x,camera.position.z)) valid=[camera.position.x,camera.position.z];
      else if(!top) camera.position.set(valid[0],layout.eye,valid[1]);
      fitOpeningView(camera);
      renderer.render(scene,top?topCamera:camera);
    }
  };
}
