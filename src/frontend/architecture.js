import * as T from 'three';
import { layout } from './data/layout.js';
import { structures } from './spatial.js';

export function box(w,h,d,material,x=0,y=0,z=0) {
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z);
  return mesh;
}

function ribbon(wall, material) {
  const points=wall.points.map(([x,z])=>new T.Vector2(x,z));
  const normals=points.slice(1).map((b,i)=>{
    const d=b.clone().sub(points[i]).normalize();
    return new T.Vector2(-d.y,d.x);
  });
  const edges=points.map((p,i)=>{
    const a=normals[Math.max(0,i-1)], b=normals[Math.min(i,normals.length-1)];
    const n=a.clone().add(b).normalize().multiplyScalar(wall.thickness/2/Math.max(.5,a.clone().add(b).normalize().dot(b)));
    return [p.clone().add(n),p.clone().sub(n)];
  });
  const outline=[...edges.map(pair=>pair[0]),...edges.map(pair=>pair[1]).reverse()];
  const mesh=new T.Mesh(new T.ExtrudeGeometry(new T.Shape(outline.map(p=>new T.Vector2(p.x,-p.y))),{
    depth:wall.height, bevelEnabled:false, curveSegments:1
  }),material);
  mesh.rotation.x=-Math.PI/2;
  mesh.name=wall.id;
  return mesh;
}

function texture(base,kind) {
  const c=document.createElement('canvas'); c.width=c.height=512;
  const ctx=c.getContext('2d');
  ctx.fillStyle=base; ctx.fillRect(0,0,512,512);
  let seed=113;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296;};
  const data=ctx.getImageData(0,0,512,512);
  for (let y=0;y<512;y++) for (let x=0;x<512;x++) {
    const value=(random()-.5)*(kind==='wood'?12:13)+Math.sin(x*.025+y*.04)*.8+(kind==='wood'?Math.sin(y*.52+Math.sin(x*.01))*7:0);
    const i=(y*512+x)*4;
    for (let ch=0;ch<3;ch++) data.data[i+ch]+=value;
  }
  ctx.putImageData(data,0,0);
  if (kind==='floor') {
    ctx.fillStyle='#857f73'; ctx.fillRect(0,0,512,1); ctx.fillRect(0,0,1,512);
  }
  const map=new T.CanvasTexture(c); map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping; map.anisotropy=8;
  return map;
}

export function makeArchitecture(scene,white=false) {
  const make=(color, options={})=>new T.MeshStandardMaterial({color:white?'#efeeeb':color,roughness:.85,...(white?{}:options)});
  const floorMap=texture('#b8ae9b','floor');
  const [a,b]=layout.bounds, w=b[0]-a[0], d=b[1]-a[1];
  floorMap.repeat.set(w/1.75,d/1.75);
  const materials={
    chalk:make('#e4dfd3',{map:texture('#f4f2ee','wall')}),
    slate:make('#424b40',{map:texture('#efeee8','wall')}),
    edge:make('#8b8372'), door:make('#a79c86'),
    wood:make('#c6a77b',{map:texture('#ece6dc','wood')}),
    metal:make('#403e35',{metalness:.3}),
    glass:make('#c6d4cb',{transparent:true,opacity:.19,depthWrite:false,roughness:.22}),
    soil:make('#635746'), leaves:make('#59705a',{side:T.DoubleSide}),
    floor:make('#ffffff',{map:floorMap}), ceiling:make('#c7c3b7',{emissive:'#b2ac9c',emissiveIntensity:.67})
  };
  const arch=new T.Group(), fittings=new T.Group(), lid=new T.Group(), caps=[];
  const floor=new T.Mesh(new T.PlaneGeometry(w,d),materials.floor);
  floor.position.set((a[0]+b[0])/2,-.008,(a[1]+b[1])/2);
  floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; arch.add(floor);
  for (const wall of layout.walls) {
    const face=materials[wall.finish] ?? materials.chalk;
    const mesh=ribbon(wall,[face,face]);
    caps.push(mesh);
    mesh.castShadow=true; mesh.receiveShadow=true; arch.add(mesh);
    if (!white && wall.finish!=='door') arch.add(ribbon({...wall,height:.035,thickness:wall.thickness+.011},materials.edge));
  }
  const fixtures=new Map();
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
  const shadowContext=shadowCanvas.getContext('2d');
  const gradient=shadowContext.createRadialGradient(32,32,3,32,32,31);
  gradient.addColorStop(0,'#46392963');gradient.addColorStop(1,'#46392900');
  shadowContext.fillStyle=gradient;shadowContext.fillRect(0,0,64,64);
  const contact=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false,toneMapped:false});
  for (const item of structures) {
    const [w,h,d]=item.dimensions;
    const group=new T.Group();
    group.position.set(item.at[0],0,item.at[1]); group.rotation.y=item.angle ?? 0;
    const solid=(w,h,d,m,x,y,z)=>{
      const mesh=box(w,h,d,m,x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; group.add(mesh);
    };
    if (item.style==='column') {
      solid(w,h,d,materials.chalk,0,h/2,0);
      group.children[0].material=Array(6).fill(materials.chalk);
      caps.push(group.children[0]);
    }
    if (item.style==='reading') {
      solid(w,.09,d,materials.wood,0,h-.045,0);
      solid(w*.64,h-.09,d*.53,materials.wood,0,(h-.09)/2,0);
    }
    if (item.style==='glass') {
      const base=h-.34;
      solid(w,base,d,materials.wood,0,base/2,0);
      solid(w-.025,.33,d-.025,materials.glass,0,base+.166,0);
      for(const x of [-1,1]) for(const z of [-1,1]) solid(.016,.344,.016,materials.edge,x*(w/2-.02),base+.166,z*(d/2-.02));
    }
    if (item.style==='bench') {
      solid(w,.095,d,materials.wood,0,h-.048,0);
      for (const side of [-1,1]) solid(.085,h-.095,d*.81,materials.metal,side*w*.39,(h-.095)/2,0);
    }
    if (item.style==='plant') {
      const pot=new T.Mesh(new T.CylinderGeometry(w/2,w*.37,h,24),materials.wood);
      pot.position.y=h/2; group.add(pot);
      for (let i=0;i<14;i++) {
        const angle=i*2.4, length=.25+(i%7)*.075;
        const leaf=new T.Mesh(new T.SphereGeometry(1,9,6),materials.leaves);
        leaf.scale.set(.041,length*.48,.012);
        leaf.position.set(Math.cos(angle)*length*.27,h+length*.4,Math.sin(angle)*length*.27);
        leaf.rotation.set(Math.sin(angle)*.65,angle,Math.cos(angle)*.65);
        group.add(leaf);
      }
    }
    if(!white && item.style!=='column') {
      const shadow=new T.Mesh(new T.PlaneGeometry(w*1.42,d*1.69),contact);
      shadow.rotation.x=-Math.PI/2;shadow.position.y=.003;group.add(shadow);
    }
    (item.style==='column'?arch:fittings).add(group);
    fixtures.set(item.id,{item,group});
  }
  lid.add(box(w,.06,d,materials.ceiling,(a[0]+b[0])/2,layout.ceiling+.02,(a[1]+b[1])/2));
  const light=new T.HemisphereLight('#fff3dc','#827764',white?2.3:1.79);
  scene.add(light);
  const fill=new T.DirectionalLight('#f3f4ff',white?1:.77); fill.position.set(-9,14,-8); scene.add(fill);
  if(!white) {
    const track= new T.MeshStandardMaterial({color:'#3e3b33',roughness:.79});
    const glowing=new T.MeshBasicMaterial({color:'#fff0cc'});
    for(const row of layout.trackRows) {
      lid.add(box(w-.8,.035,.045,track,(a[0]+b[0])/2,layout.ceiling-.09,row));
      for(let x=1.65;x<b[0]-.7;x+=2.8) {
        const spot=box(.12,.11,.16,track,x,layout.ceiling-.17,row);
        spot.rotation.x=.28; lid.add(spot);
        lid.add(box(.092,.011,.13,glowing,x,layout.ceiling-.23,row));
      }
    }
  }
  scene.add(arch,fittings,lid);
  const cut=new T.MeshBasicMaterial({color:'#4a5248'});
  function setPlan(value) {
    lid.visible=!value;
    for(const mesh of caps) {
      const capIndex=mesh.material.length===6 ? 2 : 0;
      mesh.material[capIndex]=value?cut:mesh.material[1];
    }
  }
  return {arch,fittings,lid,materials,fixtures,setPlan};
}
