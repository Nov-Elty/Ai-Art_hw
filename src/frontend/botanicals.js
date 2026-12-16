import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// A cut branch on the low case, and one potted loquat. The same leaves,
// twigs and petals seen by the visitor are seen by the shadow cameras.
export function botanicals(group,style,mat,solid,dimensions){
  const bark=new T.MeshStandardMaterial({color:'#5c412c',roughness:.9});
  const twigParts=[];
  const v=(...a)=>new T.Vector3(...a);
  function mesh(geo,m,x=0,y=0,z=0){
    const part=new T.Mesh(geo,m);part.position.set(x,y,z);
    part.castShadow=part.receiveShadow=true;group.add(part);
    return part;
  }
  function vessel(shape,m,x=0,y=0,z=0){
    mesh(new T.LatheGeometry(shape.map(([r,h])=>new T.Vector2(r,h)),48),m,x,y,z);
  }
  function branch(points,r,tip){
    const path=new T.CatmullRomCurve3(points.map(p=>v(...p)));
    const tube=new T.TubeGeometry(path,16,1,8,false);
    const pos=tube.attributes.position;
    for(let i=0;i<=16;i++){
      const pt=path.getPointAt(i/16),radius=T.MathUtils.lerp(r,tip,i/16);
      for(let j=0;j<=8;j++){
        const k=i*9+j,p=v().fromBufferAttribute(pos,k).sub(pt).multiplyScalar(radius).add(pt);
        pos.setXYZ(k,p.x,p.y,p.z);
      }
    }
    tube.computeVertexNormals();twigParts.push(tube);
    return path;
  }
  const surface=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.74});
  let seed=460;
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
  const pieces=[];
  function piece(shape,color,at,rot,scale=1){
    const geo=shape.clone(),tint=new T.Color(color);
    const count=geo.attributes.position.count,colors=new Float32Array(count*3);
    for(let i=0;i<count;i++)tint.toArray(colors,3*i);
    geo.setAttribute('color',new T.BufferAttribute(colors,3));
    geo.applyMatrix4(new T.Matrix4().compose(at,new T.Quaternion().setFromEuler(rot),v(scale,scale,scale)));
    pieces.push(geo);
  }
  if(style==='loquat'){
    vessel([[.001,0],[.174,0],[.176,.035],[.158,.06],[.217,.294],[.22,.39],[.231,.425],
      [.222,.441],[.207,.44],[.201,.38],[.16,.07],[.001,.065]],mat.vessel);
    mesh(new T.CylinderGeometry(.205,.19,.018,36),mat.soil,0,.396);
    const main=branch([[0,.37,0],[-.018,.7,.02],[.005,1.07,-.013],[-.082,1.49,-.11],
      [-.073,1.72,-.18],[-.21,2.08,-.36],[-.17,2.29,-.46]],.035,.006);
    const leaf=new T.PlaneGeometry(1,1,6,18);
    const pos=leaf.attributes.position;
    for(let i=0;i<pos.count;i++){
      const t=pos.getY(i)+.5,s=pos.getX(i)*2;
      const w=.048*Math.sin(Math.PI*t**1.38)**.72;
      pos.setXYZ(i,s*w,.043*Math.sin(t*Math.PI)-.088*t*t+.012*Math.abs(s)*w/.048,.255*t);
    }
    leaf.computeVertexNormals();
    function fan(point){
      for(let i=0;i<8;i++){
        const a=i*2.4+rnd()*.25;
        piece(leaf,['#425831','#5c6e35','#6e793f','#384f32'][i%4],point,
          new T.Euler(-.75+rnd()*1.08,a,rnd()*.68-.34,'YXZ'),.7+rnd()*.44);
      }
    }
    fan(main.getPoint(1));
    for(const [t,x,y,z] of [[.39,-.29,1.55,.055],[.42,.195,1.72,.046],[.58,-.4,1.91,-.16],
      [.65,-.075,1.97,.15],[.73,-.32,2.16,-.54],[.77,-.18,2.02,-.5],[.84,.068,2.23,-.16],
      [.87,-.45,2.235,-.27],[.51,.08,1.82,-.19]]){
      const b=main.getPoint(t),end=v(x,y,z);
      const bend=b.clone().lerp(end,.57);bend.y-=.08;
      const shoot=branch([b.toArray(),bend.toArray(),end.toArray()],.014,.004);
      fan(end);
      if(t<.7)fan(shoot.getPoint(.71));
    }
  }else{
    // A lipped tray keeps the shed petals within the footprint of the work.
    const [w,h,d]=dimensions;
    solid(w-.14,.052,d-.11,mat.bronze,0,.026,0);
    solid(w-.055,h-.094,d-.04,mat.walnut,0,(h-.094)/2+.052,0);
    solid(w,.042,d,mat.limestone,0,h-.021,0);
    for(const side of [-1,1]){
      solid(w,.018,.009,mat.brass,0,h+.004,side*(d-.009)/2);
      solid(.009,.018,d,mat.brass,side*(w-.009)/2,h+.004,0);
    }
    const glaze=new T.MeshStandardMaterial({color:'#62817c',roughness:.24,metalness:.06});
    const x=-w*.365;
    vessel([[0,0],[.084,0],[.082,.021],[.104,.07],[.11,.126],[.093,.178],[.05,.216],
      [.034,.267],[.032,.335],[.041,.354],[.029,.357],[.022,.33],[.024,.24],[0,.16]],glaze,x,h);
    const petal=new T.PlaneGeometry(1,1,6,8);
    const pos=petal.attributes.position;
    for(let i=0;i<pos.count;i++){
      const t=pos.getY(i)+.5,s=pos.getX(i)*2;
      pos.setXYZ(i,s*.015*Math.sin(Math.PI*t**1.45)**.56,.037*t-.005*(1-Math.abs(s))*t**8,.008*(t*t+s*s));
    }
    petal.computeVertexNormals();
    const colors=['#bd4c55','#de7780','#f0a09a','#f4bfb2'];
    const bud=new T.SphereGeometry(.012,8,6);
    for(const [dx,dy,dz,bow] of [[.54,.553,-.11,.025],[.23,.631,.006,-.09],[-.23,.56,.045,-.035],[.72,.49,.13,.035]]){
      const stem=branch([[x,h+.335,0],[x,h+.365,0],[x+dx*.36+bow,h+.365+(dy-.365)*.49,dz*.48],[x+dx,h+dy,dz]],.009,.002);
      for(let i=0;i<9;i++){
        const start=stem.getPoint(.51+i*.059),pt=start.clone().add(v((rnd()-.5)*.105,.025+rnd()*.09,(rnd()-.5)*.09));
        branch([start.toArray(),pt.toArray()],.003,.0016);
        const tone=colors[Math.floor(rnd()*4)];
        if(i%4===0){piece(bud,tone,pt,new T.Euler(),.7+rnd()*.5);continue;}
        const face=new T.Quaternion().setFromEuler(new T.Euler(-rnd()*1.45,rnd()*2-1,rnd()*6));
        for(let j=0;j<5;j++){
          const turn=new T.Quaternion().setFromEuler(new T.Euler(.22+rnd()*.33,0,1.257*j,'ZXY'));
          piece(petal,tone,pt,new T.Euler().setFromQuaternion(turn.premultiply(face)),.73+rnd()*.46);
        }
        piece(bud,'#d28a2a',pt,new T.Euler(),.57);
      }
    }
    for(let i=0;i<23;i++){
      const px=x+.135+rnd()**1.7*1.23;
      piece(petal,colors[i%4],v(px,h+.002,(rnd()-.5)*.31),new T.Euler(-Math.PI/2,rnd()*6,0,'YXZ'),.7+rnd()*.47);
    }
  }
  mesh(mergeGeometries(twigParts),bark);
  mesh(mergeGeometries(pieces),surface);
}
