import * as T from 'three';
import {canvasMap,sans} from './displays.js';

function person(name) {
  const group=new T.Group();
  const coat=new T.MeshStandardMaterial({color:'#706d61',roughness:1,flatShading:true});
  const pants=new T.MeshStandardMaterial({color:'#4f5149',roughness:1,flatShading:true});
  const skin=new T.MeshStandardMaterial({color:'#b99c7c',roughness:1});
  const geometry=new T.IcosahedronGeometry(1,1);
  function oval(material,x,y,z,sx,sy,sz,parent=group) {
    const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz); parent.add(mesh);
  }
  oval(skin,0,1.61,0,.102,.13,.103);
  oval(coat,0,1.21,0,.225,.35,.123);
  const legs=[], arms=[];
  for(const side of [-1,1]){
    const leg=new T.Group();leg.position.set(side*.105,.85,0);group.add(leg);legs.push(leg);
    oval(pants,0,-.36,0,.095,.37,.09,leg);
    oval(pants,0,-.75,-.04,.097,.08,.15,leg);
    const arm=new T.Group();arm.position.set(side*.203,1.40,0);group.add(arm);arms.push(arm);
    oval(coat,side*.028,-.225,0,.069,.247,.068,arm);
    oval(skin,side*.03,-.49,0,.049,.076,.05,arm);
  }
  const map=canvasMap(460,89,(ctx,w,h)=>{
    ctx.fillStyle='#f6f1e7eb';ctx.fillRect(0,0,w,h);ctx.fillStyle='#363b31';
    ctx.font='40px '+sans;ctx.textAlign='center';ctx.fillText(name.slice(0,16),w/2,58,w-30);
  });
  const sign=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));sign.position.y=1.98;sign.scale.set(.87,.17,1);group.add(sign);
  return {group,legs,arms,geometry,coat,pants,skin,map,sign,state:null};
}

export function createVisitorLayer(scene,service) {
  const visitors=new Map();
  function destroy(id) {
    const entry=visitors.get(id);if(!entry)return;
    entry.group.removeFromParent();
    for(const resource of [entry.geometry,entry.coat,entry.pants,entry.skin,entry.map,entry.sign.material]) resource.dispose();
    visitors.delete(id);
  }
  const unsubscribe=service.onVisitors(states=>{
    const ids=new Set(states.map(state=>state.id));
    for(const id of visitors.keys()) if(!ids.has(id)) destroy(id);
    for(const state of states){
      if(!visitors.has(state.id)) {
        const entry=person(state.name||'访客');entry.group.position.set(state.x,0,state.z);scene.add(entry.group);visitors.set(state.id,entry);
      }
      visitors.get(state.id).state=state;
    }
  });
  return {update(dt,t){
    const alpha=1-Math.exp(-dt*10);
    for(const {group,state,arms,legs} of visitors.values()){
      group.position.x+=(state.x-group.position.x)*alpha;
      group.position.z+=(state.z-group.position.z)*alpha;
      group.rotation.y=state.yaw;
      const gait=state.walking?Math.sin(t*.008)*.49:Math.sin(t*.0015)*.025;
      for(let i=0;i<2;i++){legs[i].rotation.x=gait*(i?1:-1);arms[i].rotation.x=-legs[i].rotation.x*.74;}
    }
  },dispose(){unsubscribe();for(const id of visitors.keys())destroy(id);}};
}
