import * as T from 'three';
import {asset} from './spatial.js';

// All pivots and cut lines use the 1448 × 1086 poster's top-left origin.
// Mask channels: backing paper, shadow under the inner portrait, foreground.
const W=1448,H=1086;
const oldWing=`
  M540 474 Q642 440 710 434 C756 430 770 373 840 383
  Q891 402 875 351 L882 334 L882 303 L893 277 L879 251
  Q1036 191 1200 197 C1292 197 1342 219 1348 265
  Q1350 283 1323 291 Q1304 297 1298 315 Q1293 329 1266 338
  Q1261 350 1245 370 Q1245 376 1231 385 L1215 403
  Q1208 420 1190 426 Q1186 435 1162 440 Q1137 449 1124 473
  Q1102 498 1085 507 Q1062 522 1023 522 L965 526
  Q932 530 896 551 Q787 506 540 474 Z`;
function cutLines(){
  const canvas=document.createElement('canvas');
  canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d');
  ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation='lighter';
  ctx.lineJoin='round';
  function paint(channel,path,bleed=0,blur=0){
    ctx.fillStyle=ctx.strokeStyle=channel;
    ctx.filter=blur?'blur('+blur+'px)':'none';
    const shape=new Path2D(path);
    ctx.fill(shape);
    if(bleed){ctx.lineWidth=bleed;ctx.stroke(shape);}
  }
  paint('#f00',oldWing,11,1.8);
  // Hide the former, more forward profile beneath the upright cutout.
  paint('#f00','M783 168 L834 151 L875 231 L914 274 L888 396 L700 424 L719 332 Z',5,1.5);
  // Upper flowers and the two buds peeking out from behind the wing.
  paint('#f00',`M1186 -15 L1448 -15 L1448 192 L1405 277 L1342 404
    L1225 429 L906 277 L856 225 L851 160 L942 113 L986 78 L1053 15 Z`,10,3);
  // The baked strands end inside the old wing. Lay continuous filaments
  // across the exposed black paper, all the way under the torn edge.
  paint('#f00',`M1458 120 L1458 739 L1115 962 L788 1010 L746 833
    L1012 574 L1146 384 Z`,22,7);
  // Lower wing and flowers. Keep the torn edge along the jaw and shoulder.
  paint('#f00',`M541 475 Q820 497 907 551 L1058 510 L1150 445
    L1275 432 L1295 557 L1220 625 L1163 654 L1157 798 L1032 828
    L956 848 L787 970 L602 1046 L592 928 L556 895 Q551 866 532 837 L543 784
    L604 754 L563 673 L564 605 L531 543 Z`,12,3);
  // The brow and chin share the same vertical tangent at x ≈ 814.
  // Sweep the underside of the jaw into the neck and the printed veil.
  const portrait=`M446 387 L720 136 L800 162
    C811 176 815 194 813 207 C811 221 831 242 846 254
    C856 262 847 268 835 272 C822 276 819 282 826 290
    C833 298 824 302 816 304 C824 306 828 312 820 318
    C811 324 809 327 812 335 C817 348 812 361 795 363
    C773 366 749 351 735 360 C720 370 732 407 708 425
    C686 441 618 438 552 475
    Q548 506 567 551 L515 532 L451 476 Z`;
  paint('#0f0',portrait,10,11);
  paint('#00f',portrait,0,.8);
  paint('#00f',`M466 492 Q520 550 587 562 L612 566 L650 625
    Q571 603 516 571 Z M723 850 Q811 847 886 890 L977 928
    L891 963 Q816 890 723 850 Z`,0,1);
  paint('#00f',`M477 1086 L544 1086 L615 1030 L643 1007 L692 990
    L746 972 L796 951 L825 944 L874 932 L944 926 L979 914 L1026 913
    L1068 894 L1141 903 L1198 836 L1210 831 L1228 785 L1285 757
    L1318 757 L1376 704 L1448 686 L1448 1086 Z`);
  const texture=new T.CanvasTexture(canvas);
  texture.flipY=false;
  return texture;
}

const cardVertex=`
  varying vec2 st;
  void main(){
    st=vec2(uv.x,1.-uv.y);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;

const printFragment=`
  uniform sampler2D artwork,mask;
  uniform float time;
  varying vec2 st;
  void main(){
    vec3 color=texture2D(artwork,st).rgb;
    vec3 cuts=texture2D(mask,st).rgb;
    #ifdef BACK
      // Unprinted black and vermilion paper sampled from the same print.
      vec3 paper=texture2D(artwork,vec2(.771,.845)+st*vec2(.214,.144)).rgb;
      vec2 p=st*vec2(1448.,1086.);
      float neck=1.-smoothstep(570.,798.,p.x);
      float red=neck*smoothstep(685.,864.,p.y);
      red+=1.-smoothstep(1094.,1240.,p.x+1.12*p.y);
      vec3 vermilion=texture2D(artwork,vec2(.416,.846)+st*vec2(.038,.033)).rgb;
      paper=mix(paper,vermilion,clamp(red,0.,1.)*.84);
      // Preserve the original red paper under the fine, pale stamens.
      float keepRed=smoothstep(.044,.16,color.r-color.g)
                    *(1.-smoothstep(660.,717.,p.x))*smoothstep(682.,745.,p.y);
      color=mix(color,paper,cuts.r*(1.-keepRed));
      vec2 moon=(st-vec2(.404,.213))*vec2(1.333,1.);
      color+=vec3(.024,.019,.014)*(1.-smoothstep(.08,.225,length(moon)))*sin(time*.87);
      gl_FragColor=vec4(color,1.);
    #else
      // The small contact shadow belongs to the paper, not the moving wing.
      // Continue the light paper down the neck and into the shaded collar.
      vec2 p=st*vec2(1448.,1086.);
      float collar=smoothstep(674.,803.,p.x)*(1.-smoothstep(363.,419.,p.y))
                   *smoothstep(298.,352.,p.y)*(1.-smoothstep(853.,875.,p.x));
      vec2 paperUV=(vec2(793.,265.)+.36*(p-vec2(777.,335.)))/vec2(1448.,1086.);
      color=mix(color,texture2D(artwork,paperUV).rgb,collar);
      float shadow=.29*cuts.g*(1.-cuts.b);
      float alpha=cuts.b+shadow;
      gl_FragColor=vec4(mix(vec3(.105,.074,.059),color,cuts.b/max(.001,alpha)),alpha);
    #endif
  }
`;

const cutoutFragment=`
  uniform sampler2D artwork;
  uniform float fold;
  varying vec2 st;
  void main(){
    vec4 texel=texture2D(artwork,st);
    if(texel.a<.003)discard;
    #ifdef WINGS
      // Keep the uninterrupted right wing pair of the transparent specimen.
      // The other wing and the antennae are already in the print.
      vec2 p=st*vec2(1576.,1214.);
      if(p.x<390. || p.y<max(475.,1015.-.81*p.x) && p.x<661.)discard;
      float gray=dot(texel.rgb,vec3(.30,.59,.11));
      float glint=1.-smoothstep(.0,.18,abs(st.x-.91+.53*fold-.06*st.y));
      texel.rgb=mix(vec3(gray),texel.rgb,.67)*(.98+fold*(.20*glint-.12));
      texel.rgb+=vec3(.065,.05,.034)*glint*fold;
    #elif defined(BLOOM)
      float gray=dot(texel.rgb,vec3(.30,.59,.11));
      texel.rgb=mix(vec3(gray),texel.rgb,.82)*vec3(.94,.925,.92);
    #endif
    gl_FragColor=texel;
  }
`;

// Add blossoms to the two cut ends. The attachment points are in the
// original print's coordinates, in the same local frame as each branch.
function finishBranch(ctx,upper,parts){
  const paths=upper
    ? ['M1301 317 C1291 336 1286 353 1264 362 C1222 386 1172 364 1117 396 S930 485 770 472']
    : ['M594 1033 C566 1055 562 1099 518 1140',
       'M932 843 Q945 845 954 848 C997 866 1046 863 1092 824'];
  ctx.lineCap='round';
  for(const path of paths){
    const curve=new Path2D(path);
    for(const [width,ink] of [[6,'#4d4033'],[4.3,'#ad9782'],[1.6,'#e9d6bc']]){
      ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke(curve);
    }
  }
  function flower(img,outline,x,y,stemX,stemY,angle,scale,mirror){
    ctx.save();
    ctx.translate(x,y);ctx.rotate(angle);ctx.scale(mirror?-scale:scale,scale);
    ctx.translate(-stemX,-stemY);
    ctx.clip(new Path2D(outline));
    ctx.filter='saturate(.72) brightness(.84)';
    ctx.drawImage(img,0,0);
    ctx.restore();
  }
  const ivory='M36 289 L168 243 L285 244 L330 270 L329 332 L322 349 Q375 349 383 422 L352 444 L313 439 L303 458 L284 458 L281 449 L262 456 Q247 514 184 510 L38 456 Z';
  if(upper){
    const crimson='M572 205 L578 172 L567 130 L657 28 L865 37 L848 231 L708 245 L625 213 L553 246 L541 246 Z';
    flower(parts.sprig,crimson,1117,396,548,243,-.13,.55,false);
    flower(parts.lilies,ivory,1264,362,297,455,.52,.49,true);
  }else{
    flower(parts.lilies,ivory,1092,824,297,455,.33,.5,true);
  }
}

function backThreads(ctx){
  // Every bundle starts under the butterfly or flowers and runs off the
  // print. Vary the tangents, not the visible end points.
  function bundle(count,points){
    for(let i=0;i<count;i++){
      const path=new Path2D();
      const spread=i/(count-1)-.5;
      const pairs=points.map(([x,y,s],j)=>[
        x+Math.sin(i*1.8+j)*s*.27,y+spread*s+Math.cos(i*2.9+j)*s*.23
      ]);
      path.moveTo(...pairs[0]);
      for(let j=1;j<pairs.length;j+=3){
        path.bezierCurveTo(...pairs[j],...pairs[j+1],...pairs[j+2]);
      }
      ctx.strokeStyle=i%3===0?'#f5dfc3':'#d7c2ae';
      ctx.globalAlpha=.33+.47*(.5+.5*Math.cos(i*3.4));
      ctx.lineWidth=.6+(i%4)*.43;
      ctx.stroke(path);
    }
  }
  bundle(7,[[785,474,10],[1071,464,90],[1107,611,60],[1268,430,29],
    [1368,316,125],[1387,331,40],[1490,174,54]]);
  bundle(12,[[812,591,20],[1039,492,80],[1101,727,62],[1257,620,50],
    [1389,530,160],[1337,406,152],[1490,350,37]]);
  bundle(9,[[751,1016,46],[923,693,99],[989,996,66],[1214,821,76],
    [1318,740,75],[1433,781,100],[1486,665,65]]);
  bundle(5,[[754,631,20],[1066,531,130],[1229,849,62],[1492,683,94]]);
}

function paperLayers(scene,image,parts,uniforms){
  function texture(img){
    const map=new T.Texture(img);
    map.flipY=false;map.needsUpdate=true;
    return map;
  }
  const print=texture(image),mask=cutLines();
  // Geometry is offset once, leaving the object's local origin at its joint.
  function card(kind,map,order,x=0,y=0,w=W,h=H,cx=0,cy=0){
    const geometry=new T.PlaneGeometry(w,h).translate(x+w/2-cx,cy-y-h/2,0);
    const material=new T.ShaderMaterial({
      uniforms:{...uniforms,artwork:{value:map},mask:{value:mask}},
      defines:{[kind]:1},
      vertexShader:cardVertex,fragmentShader:map===print?printFragment:cutoutFragment,
      transparent:true,depthWrite:false,depthTest:false
    });
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(cx,-cy,0);
    mesh.renderOrder=order;scene.add(mesh);
    return mesh;
  }
  const inkMaps=[];
  function ink(draw,order,x,y,w,h,cx=0,cy=0,density=2){
    const surface=document.createElement('canvas');
    surface.width=w*density;surface.height=h*density;
    const ctx=surface.getContext('2d');
    ctx.scale(density,density);ctx.translate(-x,-y);draw(ctx);
    const map=texture(surface);inkMaps.push(map);
    return card('INK',map,order,x,y,w,h,cx,cy);
  }
  card('BACK',print,-8);
  ink(backThreads,-7.8,710,60,738,1026,0,0,1);
  const upperStem=ink(ctx=>finishBranch(ctx,true,parts),-7.5,748,196,712,318,897,356);
  const lowerStem=ink(ctx=>finishBranch(ctx,false,parts),-4.5,490,695,790,451,590,1022);
  const upper=card('BLOOM',texture(parts.lilies),-7,808,-34,650,437,897,356);
  // Align the wing roots (420,712 in the specimen) with the thorax
  // in the poster. Both wings now share one rigid transform at that point.
  const wingScale=.717;
  const wings=card('WINGS',texture(parts.wings),-5,
    541-420*wingScale,475-712*wingScale,
    parts.wings.naturalWidth*wingScale,parts.wings.naturalHeight*wingScale,541,475);
  wings.geometry.rotateZ(-.115);
  const lower=card('BLOOM',texture(parts.sprig),-4,460,414,878,669,590,1022);
  card('FRONT',print,-3);
  const axis=new T.Vector3(-.19,-1,0).normalize();
  const center=new T.Vector3(W/2,-H/2,0);
  const rotatedCenter=new T.Vector3();
  return {
    pose(t,fold,lag,gaze){
      wings.quaternion.setFromAxisAngle(axis,fold);
      upper.rotation.z=.049*Math.sin(1.34*t+.32)+.048*gaze.y+.05*lag;
      lower.rotation.z=.055*Math.sin(1.34*t-.88)+.054*gaze.x-.074*lag;
      upperStem.rotation.copy(upper.rotation);lowerStem.rotation.copy(lower.rotation);
      // A small shared nod rotates the entire collage about its center.
      scene.rotation.z=.005*Math.sin(1.1*t)+.008*gaze.x;
      rotatedCenter.copy(center).multiply(scene.scale).applyQuaternion(scene.quaternion);
      scene.position.copy(center).sub(rotatedCenter);
      scene.position.x+=10*gaze.x;
      scene.position.y+=5*gaze.y+3*Math.sin(1.1*t);
    },
    dispose(){
      mask.dispose();
      for(const map of [...inkMaps,print,upper.material.uniforms.artwork.value,
        wings.material.uniforms.artwork.value,lower.material.uniforms.artwork.value])map.dispose();
    }
  };
}

// Fine strands pass in front of the butterfly. Each pair shares its endpoints
// but has a slightly different length and response to the breeze.
function silk(scene,uniforms){
  const positions=[],indices=[];
  for(let line=0;line<6;line++){
    for(let i=0;i<=112;i++){
      const n=positions.length/3;
      positions.push(i/112,line,-1,i/112,line,1);
      if(i)indices.push(n-2,n-1,n,n,n-1,n+1);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      uniform float time,breeze;
      uniform vec2 gaze;
      varying float light;
      void main(){
        float t=position.x,k=mod(position.y,3.);
        float curve=sin(t*3.14159);
        float flutter=sin(6.*t-1.3*time+k*.35)*(8.+breeze*14.)+21.*gaze.y;
        vec2 p;
        if(position.y<3.){
          p=vec2(499.+962.*t,479.-283.*t+curve*(55.*sin(5.9*t)+flutter+9.*k));
        }else{
          p=vec2(695.+770.*t,846.-287.*t+curve*(101.*sin(5.3*t)+flutter+14.*k));
        }
        p.x+=curve*(19.*gaze.x+8.*k);
        p.y+=position.z*(.84-k*.19);
        light=curve*(.30+.22*sin(t*17.-time*1.65+k));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,-p.y,320.,1.);
      }`,
    fragmentShader:`
      varying float light;
      void main(){gl_FragColor=vec4(1.,.886,.704,light);}`
  });
  const ribbons=new T.Mesh(geometry,material);
  ribbons.renderOrder=1;ribbons.frustumCulled=false;
  scene.add(ribbons);
}

// Fixed points on the dark paper. The wing and flowers pass in front
// of the upper stars. The lower group sits on the torn paper itself.
function addStarlight(scene,uniforms){
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`
      uniform float time,scale;
      varying float light,ray;
      void main(){
        float seed=position.z;
        float phase=fract(seed*.618+time*(.13+.14*fract(seed*.327)));
        light=.2+.72*pow(.5-.5*cos(6.283185*phase),2.5);
        ray=step(.56,fract(seed*.39));
        gl_PointSize=scale*(10.+11.*ray+12.*light);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      varying float light,ray;
      void main(){
        vec2 q=abs(gl_PointCoord-.5);
        float r=length(q);
        float core=exp(-460.*r*r);
        float crossLight=exp(-75.*min(q.x,q.y)-7.*r);
        float glow=.22*exp(-18.*r*r);
        float a=light*(core+glow+ray*crossLight*1.55);
        gl_FragColor=vec4(1.,.89,.68,a*(1.-smoothstep(.36,.5,r)));
      }`
  });
  function group(coords,order){
    const geometry=new T.BufferGeometry();
    const points=coords.flatMap(([x,y],i)=>[x,-y,i+x*.007]);
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
    const stars=new T.Points(geometry,material);
    stars.renderOrder=order;scene.add(stars);
  }
  group([[554,234],[613,190],[707,142],[758,118],[842,64],[919,89],[941,31],[1014,127],
    [1186,61],[1343,134],[1420,219],[1370,338],[1298,407],[1234,425],[1372,386],[1223,315],
    [1418,470],[1345,523],[1278,619],[1388,651],[1187,731],[1105,794],
    [915,599],[794,737],[958,845]],-7.7);
  group([[1088,995],[1179,961],[1243,887],[1298,1037],[1341,823],
    [1410,943],[1386,883]],-.5);
}

function pollen(scene,uniforms){
  const seeds=[];
  for(let i=0;i<32;i++){
    const x=(i*.618034)%1, y=(i*.38117+i*i*.043)%1;
    seeds.push(565+x*900,110+y*885,i*.713);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(seeds,3));
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`
      uniform float time,breeze,scale;
      uniform vec2 gaze;
      varying float light;
      void main(){
        float seed=position.z;
        float age=fract(seed+time*(.055+.037*fract(seed*7.)));
        float depth=fract(seed*3.74);
        vec2 p=position.xy+vec2(50.*age,-147.*age);
        p+=vec2(sin(seed+time*.83)*(20.+breeze*18.),cos(seed+time*.61)*13.);
        p+=gaze*depth*32.;
        light=sin(age*3.14159)*(.68+.28*sin(2.9*time+seed));
        gl_PointSize=scale*(4.+depth*10.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,-p.y,350.,1.);
      }`,
    fragmentShader:`
      varying float light;
      void main(){
        float d=length(gl_PointCoord-.5);
        float a=exp(-140.*d*d)+.28*exp(-18.*d*d);
        gl_FragColor=vec4(1.,.849,.592,light*a);
      }`
  });
  const points=new T.Points(geometry,material);
  points.renderOrder=2;points.frustumCulled=false;
  scene.add(points);
}

// Borrow the gallery's renderer only while on the invitation. This keeps one
// WebGL context and leaves the static print in place until the first frame.
export function createLivingCover(landing,world){
  const figure=landing.querySelector('.cover'), image=figure.querySelector('img');
  const {renderer}=world,canvas=renderer.domElement;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const target=new T.Vector2();
  const uniforms={
    time:{value:0},fold:{value:0},gaze:{value:new T.Vector2()},
    breeze:{value:0},scale:{value:1}
  };
  const camera=new T.OrthographicCamera(0,W,0,-H,1,2000);
  camera.position.z=1000;
  let scene,rig,elapsed=0,beat=0,velocity=0,pulse=0,visible=true;
  const parts={};
  for(const name of ['lilies','sprig','wings']){
    const img=parts[name]=new Image();
    img.src=asset('assets/visual/'+name+(name==='wings'?'.png':'.webp'));
  }
  const controls=new AbortController();
  const events={passive:true,signal:controls.signal};
  const rest=()=>target.set(0,0);
  function follow(e){
    target.set(2*e.clientX/innerWidth-1,2*e.clientY/innerHeight-1);
  }
  landing.addEventListener('pointermove',follow,events);
  landing.addEventListener('pointerleave',rest,events);
  landing.addEventListener('pointerup',e=>{if(e.pointerType==='touch')rest();},events);
  landing.addEventListener('pointercancel',rest,events);
  figure.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    follow(e);pulse=1;
  },events);
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;});
  observer.observe(figure);

  function resize(){
    if(!scene)return;
    const fit=Math.max(figure.clientWidth/W,figure.clientHeight/H);
    const scale=Math.min(1.25,fit*renderer.getPixelRatio());
    uniforms.scale.value=scale;
    renderer.setSize(W*scale/renderer.getPixelRatio(),H*scale/renderer.getPixelRatio(),false);
  }
  const size=new ResizeObserver(resize);
  size.observe(figure);
  function release(){
    if(!scene)return;
    landing.before(canvas);
    scene.children.forEach(mesh=>{mesh.geometry.dispose();mesh.material.dispose();});
    rig.dispose();rig=null;
    scene=null;
    renderer.shadowMap.needsUpdate=true;
    world.resize();
  }
  motion.addEventListener('change',()=>{if(motion.matches)release();},events);

  function update(dt){
    if(motion.matches || !visible || !image.complete || !image.naturalWidth)return;
    if(!scene){
      if(Object.values(parts).some(img=>!img.complete || !img.naturalWidth))return;
      scene=new T.Scene();
      scene.scale.setScalar(1.035);
      rig=paperLayers(scene,image,parts,uniforms);
      addStarlight(scene,uniforms);silk(scene,uniforms);pollen(scene,uniforms);
      resize();
    }
    elapsed+=dt;
    const gaze=uniforms.gaze.value;
    gaze.lerp(target,1-Math.exp(-4.6*dt));
    // A slow resting wingbeat, a short second beat, and a damped response
    // to touch. Branches settle more slowly than the wing.
    const phase=elapsed%5.4;
    const lift=.50*Math.exp(-(((phase-1.24)/.62)**2))
              +.33*Math.exp(-(((phase-2.64)/.45)**2))
              +.17*Math.exp(-(((phase-4.15)/.63)**2));
    const goal=.065+lift+.046*gaze.x+.8*pulse;
    velocity+=((goal-beat)*84-14*velocity)*dt;
    beat+=velocity*dt;
    uniforms.fold.value=Math.min(.67,Math.max(0,beat));
    uniforms.breeze.value=T.MathUtils.damp(uniforms.breeze.value,beat,2.55,dt);
    uniforms.time.value=elapsed;
    pulse*=Math.exp(-2.9*dt);
    rig.pose(elapsed,uniforms.fold.value,uniforms.breeze.value,gaze);
    renderer.render(scene,camera);
    if(canvas.parentNode!==figure)figure.append(canvas);
  }
  return {update,dispose(){
    controls.abort();observer.disconnect();size.disconnect();release();
  }};
}
