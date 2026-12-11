import * as T from 'three';
import {box} from './architecture.js';
import {layout} from './data/layout.js';
import {exhibition} from './data/exhibition.js';
import {wallMount} from './spatial.js';
import {canvasMap,paragraph,printPlane,sans,serif} from './displays.js';
import {colors,ornaments} from './services.js';

export const noteFont={serif, sans, script:'KaiTi, "Kaiti SC", '+serif};

function noteMap(note) {
  return canvasMap(540,465,(ctx,w,h)=>{
    ctx.fillStyle=colors[note.color];ctx.fillRect(0,0,w,h);
    for(let i=0;i<2600;i++){
      ctx.fillStyle=i%3?'#ffffff12':'#54463516';
      ctx.fillRect((i*29771)%w,(i*9967)%h,1+(i%4),1);
    }
    const shadow=ctx.createLinearGradient(0,0,0,h);
    shadow.addColorStop(0,'#00000015');shadow.addColorStop(.25,'#ffffff05');shadow.addColorStop(1,'#ffffff44');
    ctx.fillStyle=shadow;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#302d22';ctx.textBaseline='top';
    ctx.font='51px '+noteFont[note.font];
    paragraph(ctx,note.text,40,91,w-80,61,4);
    ctx.font='26px '+sans;
    ctx.fillText(note.demo?'演示便签':note.name||'匿名',39,389);
    ctx.font='48px '+serif;ctx.textAlign='right';ctx.fillText(ornaments[note.ornament],w-30,29);
  });
}

export function createNoteWall(world) {
  const config=layout.memory,{width:w,height:h,columns,rows}=config;
  const {position,yaw}=wallMount(config);
  const group=new T.Group();group.position.fromArray(position);group.rotation.y=yaw;
  group.userData.action={kind:'wall',title:'留下一句话'};
  const oak=new T.MeshStandardMaterial({color:'#b59367',roughness:.86});
  const linen=canvasMap(1340,510,(ctx,w,h)=>{
    ctx.fillStyle='#d9c8a8';ctx.fillRect(0,0,w,h);
    for(let i=0;i<48000;i++){
      ctx.fillStyle=i%2?'#6b51391a':'#fff6e13d';ctx.fillRect((i*1621)%w,(i*4729)%h,3,1);
    }
  });
  group.add(box(w+.10,h+.10,.085,oak,0,0,.059));
  const backing=printPlane(w,h,linen);backing.position.z=.107;group.add(backing);
  const header=printPlane(w-.48,.45,canvasMap(1400,108,(ctx,w)=>{
    ctx.fillStyle='#464437';ctx.font='49px '+serif;ctx.fillText(exhibition.question,12,64);
    ctx.textAlign='right';ctx.font='23px '+sans;ctx.fillText('芳草年年  /  留下一句话',w-12,61);
    ctx.globalAlpha=.36;ctx.fillRect(12,98,w-24,1);
  }),{transparent:true,depthWrite:false});
  header.position.set(0,h/2-.286,.111);group.add(header);

  const list=new T.Group();
  group.add(list);world.scene.add(group);world.targets.push(group);
  const per=columns*rows, slotW=(w-.47)/columns, slotH=(h-.59)/rows;
  const order=[0,1,2,3,4,5,6,7,8,11,12,13,14,15,16,17,9,10,20,21,22,23,24,25,26,18,19];
  let animated=null;
  function render(notes,page,newId) {
    for(const note of [...list.children]) {
      for(const mesh of note.children) {mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose();}
      note.removeFromParent();
    }
    animated=null;
    notes.slice(page*per,(page+1)*per).forEach((note,i)=>{
      const slot=order[i] ?? i, col=slot%columns, row=Math.floor(slot/columns);
      const proxy=new T.Group();proxy.position.set((col-(columns-1)/2)*slotW+.019*Math.sin(slot*12),.365-row*slotH+.021*Math.cos(slot),.137);
      proxy.rotation.z=((slot*17%13)-6)*.013;
      const shadow=printPlane(slotW*.86,slotH*.88,canvasMap(48,48,(ctx)=>{
        ctx.filter='blur(2px)';ctx.fillStyle='#3928154c';ctx.fillRect(4,4,41,40);
      }),{transparent:true,depthWrite:false});
      shadow.position.set(.018,-.024,-.006);proxy.add(shadow);
      const mesh=printPlane(slotW*.84,slotH*.85,noteMap(note));
      proxy.userData.action={kind:'note',note,title:'阅读便签'};proxy.add(mesh);list.add(proxy);
      if(note.id===newId && !matchMedia('(prefers-reduced-motion: reduce)').matches){
        animated={proxy,start:performance.now()};
      }
    });
  }
  return {per,render,tick(t){
    if(!animated) return;
    const u=Math.min(1,(t-animated.start)/520);
    animated.proxy.position.z=.137+.22*(1-u)**3;
    animated.proxy.scale.setScalar(.86+.14*u);
    if(u===1) animated=null;
  }};
}
