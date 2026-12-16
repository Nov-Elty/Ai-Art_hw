// Run with node scripts/check-installation.mjs. No browser or WebGL needed.
import assert from 'node:assert/strict';
import * as T from 'three';
import {box,ribbon} from '../src/frontend/architecture.js';
import {buildDaylight,localLighting} from '../src/frontend/daylight.js';
import {layout} from '../src/frontend/data/layout.js';
import {canStand} from '../src/frontend/spatial.js';

const scene=new T.Scene(),roof=new T.Group();
scene.add(roof);
const plaster=new T.MeshBasicMaterial({side:T.DoubleSide});
buildDaylight(scene,roof,{ceiling:plaster},box);
for(const w of layout.walls)scene.add(ribbon(w,plaster,plaster));
scene.updateMatrixWorld(true);
const blockers=scene.children.filter(o=>o.isMesh);
for(const part of roof.children){
  if(part.castShadow){
    part.material.side=T.DoubleSide;
    blockers.push(part);
  }
}
const sun=scene.children.find(o=>o.isDirectionalLight);
const ray=new T.Raycaster();
ray.ray.direction.subVectors(sun.position,sun.target.position).normalize();
const seat=layout.fixtures.find(f=>f.id==='portrait-bench');
const [w,h,d]=seat.dimensions;
let lit=0;
for(let i=0;i<50;i++)for(let j=0;j<20;j++){
  const x=((i+.5)/50-.5)*(w-.08),z=((j+.5)/20-.5)*(d-.07);
  ray.ray.origin.set(x,h+.004,z).applyAxisAngle(new T.Vector3(0,1,0),seat.angle);
  ray.ray.origin.x+=seat.at[0];ray.ray.origin.z+=seat.at[1];
  if(!ray.intersectObjects(blockers,false).length)lit++;
}
console.log('Direct sun on bench:',lit+'/1000');
assert(lit>420 && lit<580,'Recheck the upper rim, bars and the lower arc before moving the bench');

for(const f of layout.fixtures)assert(!canStand(...f.at),'Missing footprint: '+f.id);
const step=.12,queue=[],visited=new Set();
function check(i,j){
  const key=i+','+j;
  if(!visited.has(key)&&canStand(i*step,j*step)){
    visited.add(key);queue.push([i,j]);
  }
}
const cell=p=>p.map(x=>Math.round(x/step));
check(...cell(layout.views[0].at));
for(const [x,z] of queue){
  check(x+1,z);check(x-1,z);check(x,z+1);check(x,z-1);
}
for(const v of layout.views){
  assert(canStand(...v.at)&&visited.has(cell(v.at).join(',')),'Unreachable: '+v.id);
}
console.log('Reachable viewpoints:',layout.views.length);


// Keep shader light counts stable across the full walk, including turns.
// A light that leaves the active set must already have faded to near zero.
const camera=new T.PerspectiveCamera();
const spots=[];
for(let x=0;x<44;x+=2){
  const lamp=new T.SpotLight(0xffffff,8);
  lamp.position.set(x,3,1);
  lamp.target.position.set(x,1.5,0);
  lamp.castShadow=x===16 || x===28;
  scene.add(lamp,lamp.target);spots.push(lamp);
}
const select=localLighting(scene,camera);
const fills=roof.children.filter(o=>o.isPointLight);
const visible=lamp=>lamp.visible;
let prior;
for(let i=0;i<=2200;i++){
  camera.position.set(.02*i,1.64,2);
  camera.rotation.y=Math.sin(i/120);
  select();
  assert.equal(spots.filter(visible).length,8);
  assert.equal(fills.filter(visible).length,2);
  assert(spots.every(lamp=>!lamp.castShadow || (lamp.visible && lamp.intensity===8)));
  const powers=spots.map(lamp=>lamp.visible?lamp.intensity:0);
  if(prior)assert(powers.every((power,j)=>Math.abs(power-prior[j])<1));
  prior=powers;
}
console.log('Local light budget and falloff verified');
