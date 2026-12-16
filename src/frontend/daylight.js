import * as T from 'three';
import {layout} from './data/layout.js';

// Openings between the existing structural beams, in metres. All the wells
// share one sky. The outer lip, reveals, bars and furniture block its light.
const sunVector = new T.Vector3(.68,1,.48);
const wells = [
  // west, east, north, south, columns, rows
  [2.48,6.40,2.14,4.24,4,2],
  [12.08,15.41,3.23,5.29,3,2],
  [10.42,12.88,7.98,8.78,3,1],
  [20.34,23.98,3.04,4.76,4,2],
  [29.25,33.98,1.57,3.86,4,2],
  [39.41,42.92,3.60,6.28,4,2]
];

export function buildDaylight(scene,lid,materials,box){
  const [[x0,z0],[x1,z1]]=layout.bounds;
  const h=layout.ceiling;
  const rim=new T.MeshStandardMaterial({color:'#756858',roughness:.58});
  const reveal=new T.MeshStandardMaterial({color:'#f5f1e7',roughness:.94});
  const sky=new T.MeshBasicMaterial({color:'#eff5fa',toneMapped:false});
  function solid(w,d,y,t,x,z,mat){
    const m=box(w,t,d,mat,x,y,z);
    m.castShadow=m.receiveShadow=true;lid.add(m);
  }
  // One continuous slab with real voids. No screen-space window texture.
  const edges=[...new Set([x0,x1,...wells.flatMap(w=>w.slice(0,2))])].sort((a,b)=>a-b);
  for(let i=1;i<edges.length;i++){
    const a=edges[i-1],b=edges[i];
    let cursor=z0;
    function slab(end){
      if(end>cursor)solid(b-a,end-cursor,h+.055,.11,(a+b)/2,(cursor+end)/2,materials.ceiling);
    }
    for(const [,,n,s] of wells.filter(w=>w[0]<=a && w[1]>=b).sort((a,b)=>a[2]-b[2])){
      slab(n);cursor=s;
    }
    slab(z1);
  }
  for(const [l,r,n,s,nx,nz] of wells){
    const w=r-l,d=s-n,x=(l+r)/2,z=(n+s)/2;
    for(const side of [-1,1]){
      solid(w+.18,.085,h+.14,.31,x,z+side*(d+.085)/2,reveal);
      solid(.085,d,h+.14,.31,x+side*(w+.085)/2,z,reveal);
      solid(w+.12,.055,h-.02,.05,x,z+side*d/2,rim);
      solid(.055,d,h-.02,.05,x+side*w/2,z,rim);
    }
    for(let i=1;i<nx;i++)solid(.044,d,h+.024,.063,l+w*i/nx,z,rim);
    for(let j=1;j<nz;j++)solid(w,.042,h+.024,.063,x,n+d*j/nz,rim);
    // Glazing admits the sun. Opaque metalwork above is in the shadow pass.
    const pane=new T.Mesh(new T.PlaneGeometry(w,d),sky);
    pane.rotation.x=Math.PI/2;pane.position.set(x,h+.29,z);lid.add(pane);
    const fill=new T.PointLight(x<24?'#a8cafe':x<35?'#ffdbac':'#fff2d6',w*d*.83,6.4,2);
    fill.position.set(x,h-.08,z);lid.add(fill);
  }
  const sun=new T.DirectionalLight('#ffefd6',3.35);
  sun.target.position.set((x0+x1)/2,h/2,(z0+z1)/2);
  sun.position.copy(sun.target.position).addScaledVector(sunVector,38);
  sun.castShadow=true;
  const shadow=sun.shadow;
  shadow.mapSize.set(4096,2048);
  shadow.camera.up.set(0,0,-1);
  Object.assign(shadow.camera,{left:-21,right:21,bottom:-12,top:12,near:18,far:82});
  shadow.camera.updateProjectionMatrix();
  shadow.bias=-.00012;shadow.normalBias=.011;shadow.radius=2.5;
  scene.add(sun,sun.target);
}

// Each spotlight has a physical head, bracket and a track or canopy mount.
export function focusLight(lid,materials,at,aim,tint,power,angle,shadow=false){
  const spot=new T.SpotLight(tint,power,6.3,angle,.79,2);
  spot.position.fromArray(at);spot.target.position.fromArray(aim);
  const axis=spot.target.position.clone().sub(spot.position).normalize();
  const mount=new T.Mesh(new T.CylinderGeometry(.05,.05,.046,18),materials.bronze);
  mount.name='spot-mount';
  mount.position.set(at[0],layout.ceiling-.1,at[2]);
  const anchor=new T.Mesh(new T.CylinderGeometry(.014,.014,.106,10),materials.bronze);
  anchor.position.copy(mount.position);anchor.position.y+=.05;
  const stem=new T.Mesh(new T.CylinderGeometry(.009,.009,.112,10),materials.bronze);
  stem.position.copy(mount.position);stem.position.y-=.073;
  const head=new T.Group();
  head.position.copy(spot.position);
  head.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),axis);
  const casing=new T.Mesh(new T.CylinderGeometry(.049,.056,.153,24),materials.bronze);
  const ring=new T.Mesh(new T.CylinderGeometry(.057,.057,.011,24),materials.brass);
  ring.position.y=-.069;
  const lens=new T.Mesh(new T.CircleGeometry(.043,24),new T.MeshBasicMaterial({color:tint,toneMapped:false}));
  lens.rotation.x=Math.PI/2;lens.position.y=-.077;
  head.add(casing,ring,lens);
  spot.position.addScaledVector(axis,.079);
  if(shadow){
    spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);
    spot.shadow.camera.near=.12;spot.shadow.bias=-.00024;
    spot.shadow.normalBias=.004;spot.shadow.radius=3.25;
  }
  lid.add(spot,spot.target,head,mount,stem,anchor);
}

// Three's forward renderer loops over every visible light at every shaded
// pixel, even in other rooms. Keep the shader size fixed as the visitor walks.
// The sun and the two shadow projectors keep their cached maps throughout.
export function localLighting(scene,camera){
  const spots=[],fills=[];
  scene.updateMatrixWorld(true);
  scene.traverse(light=>{
    if(light.castShadow || !(light.isSpotLight || light.isPointLight))return;
    const at=(light.target || light).getWorldPosition(new T.Vector3());
    (light.isSpotLight?spots:fills).push({light,at,power:light.intensity,range:0});
  });
  function select(pool,count,x,z){
    if(pool.length<=count)return;
    for(const lamp of pool){
      lamp.range=Math.hypot(lamp.at.x-x,lamp.at.z-z);
    }
    pool.sort((a,b)=>a.range-b.range);
    // Cross the selection boundary at zero intensity in either direction.
    const cutoff=pool[count].range;
    for(let i=0;i<pool.length;i++){
      const {light,power,range}=pool[i];
      light.visible=i<count;
      if(light.visible)light.intensity=power*T.MathUtils.smoothstep(cutoff-range,0,.95);
    }
  }
  return ()=>{
    // Bias towards the works being viewed, while retaining nearby desk lamps.
    const yaw=camera.rotation.y, {x,z}=camera.position;
    const ahead=1.65*Math.cos(camera.rotation.x);
    const fx=x-ahead*Math.sin(yaw),fz=z-ahead*Math.cos(yaw);
    select(spots,6,fx,fz);
    select(fills,2,fx,fz);
  };
}

// Printed matter and book pages now respond to the same luminaires and
// occluders as their mountings. Keep the high-resolution facsimile colour true.
export function prepareGallery(world){
  const {scene}=world;
  scene.traverse(m=>{
    if(!m.isMesh)return;
    if(m.name==='writing-page'||m.name==='reading-page'||m.name==='meadow-ground'){
      const old=m.material;
      m.material=new T.MeshLambertMaterial({map:old.map,side:old.side,
        transparent:old.transparent,depthWrite:old.depthWrite});
      old.dispose();
    }
    if(m.material?.isMeshStandardMaterial||m.material?.isMeshLambertMaterial)m.receiveShadow=true;
  });
  const grass=scene.getObjectByName('meadow-grass');
  const illuminate=localLighting(scene,world.camera);
  if(!grass)return illuminate;
  const time={value:0},still=matchMedia('(prefers-reduced-motion: reduce)');
  grass.material.onBeforeCompile=shader=>{
    shader.uniforms.breeze=time;
    shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      float gust=sin(root.x*2.1+root.z*.76+breeze*1.17)+.32*sin(breeze*2.12+root.z*3.1);
      transformed.xz+=vec2(.24,.12)*gust*position.y*position.y;
    `);
  };
  return now=>{
    illuminate();
    time.value=still.matches?0:now*.001;
  };
}
