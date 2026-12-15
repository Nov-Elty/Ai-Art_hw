import {layout,pixel} from './data/layout.js';
import {units} from './data/exhibition.js';
import {structures} from './spatial.js';

export function makeMap(canvas) {
  const ctx=canvas.getContext('2d'), source=document.createElement('canvas');
  source.width=1078; source.height=307;
  const plan=source.getContext('2d');
  const transform=point=>{const [x,y]=pixel(point);return [x,y-46];};
  const draw=(c,points)=>{
    c.beginPath();
    for(const [i,p] of points.entries()) c[i?'lineTo':'moveTo'](...transform(p));
  };
  const colors=['#dccebc','#e9dfce','#e5c7b8','#d6c7b8'];
  for(const [i,area] of layout.areas.entries()) {
    const [x,y]=transform(area.a), [a,b]=transform(area.b);
    plan.fillStyle=colors[i];plan.fillRect(x,y,a-x,b-y);
  }
  plan.font='24px "Microsoft YaHei", sans-serif';
  plan.fillStyle='#625f53'; plan.fillText('原建筑过道',478,280);
  for(const room of layout.enclosed) {
    draw(plan,room);plan.closePath();plan.fillStyle='#b7b3a7';plan.fill();
  }
  for(const wall of layout.walls){
    draw(plan,wall.points);plan.lineWidth=Math.max(3,wall.thickness*26);
    plan.strokeStyle='#423932';plan.lineJoin='round';plan.lineCap='round';plan.stroke();
  }
  for(const fixture of structures) {
    const [x,y]=transform(fixture.at), [w,,d]=fixture.dimensions;
    plan.fillStyle=fixture.style==='column'?'#423932':'#948776';
    plan.fillRect(x-w*11,y-d*10,w*22,d*20);
  }
  plan.font='32px "Microsoft YaHei", sans-serif';
  plan.textAlign='center';plan.textBaseline='middle';
  plan.lineWidth=6;plan.strokeStyle='#f1eee1';plan.fillStyle='#34382e';
  for(const area of layout.areas) {
    const label=area.id==='entrance'?'入口':units[area.id].title;
    const [x,y]=transform(area.label);
    plan.strokeText(label,x,y);plan.fillText(label,x,y);
  }
  const memory=layout.walls.find(w=>w.id===layout.memory.wall);
  const [a,b]=memory.points;
  const [x,y]=transform([a[0]+(b[0]-a[0])*layout.memory.along,a[1]]);
  plan.fillStyle='#924234';plan.fillRect(x-70,y-8,140,10);
  canvas.width=source.width;canvas.height=source.height;
  return camera=>{
    ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(source,0,0);
    const [x,y]=transform([camera.position.x,camera.position.z]);
    ctx.save();ctx.translate(x,y);ctx.rotate(-camera.rotation.y);
    ctx.fillStyle='#b12112';ctx.strokeStyle='#fffdf3';ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(11,10);ctx.lineTo(0,5);ctx.lineTo(-11,10);ctx.closePath();
    ctx.fill();ctx.stroke();ctx.restore();
  };
}
