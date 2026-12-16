import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {asset} from './spatial.js';

// Two separate footprints leave the chair unoccupied and keep the open book at hand.
export function furnishReadingCorner(group,style,materials){
  const {wood,walnut,brass}=materials;
  const hardwood=new T.MeshStandardMaterial({color:'#7d4a29',roughness:.62});
  const chair=style==='chair';
  function piece(geometry,material,x,y,z){
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);return mesh;
  }
  function rail(a,b,r,top=r){
    const start=new T.Vector3(...a),end=new T.Vector3(...b);
    const rod=piece(new T.CylinderGeometry(top,r,start.distanceTo(end),12),hardwood,0,0,0);
    rod.position.lerpVectors(start,end,.5);
    rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize());
  }
  const block=(w,h,d,m,x,y,z,r=.007)=>piece(new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z);
  const dx=chair ? .21 : .177,dz=chair ? .191 : .134,y=chair ? .434 : .457;
  for(const i of [-1,1]){
    for(const j of [-1,1]){
      rail([i*(dx+.04),.006,j*(dz+.038)],[i*dx,y,j*dz],.015,.023);
      piece(new T.CylinderGeometry(.016,.016,.017,12),brass,i*(dx+.04),.013,j*(dz+.038));
    }
    block(.025,.058,dz*2,walnut,i*dx,y-.044,0);
    block(dx*2,.058,.024,walnut,0,y-.044,i*dz);
    rail([i*(dx+.025),.161,-dz-.025],[i*(dx+.025),.161,dz+.025],.012);
  }
  rail([-dx-.023,.18,0],[dx+.023,.18,0],.014);
  if(chair){
    block(.528,.041,.488,wood,0,y,0,.017);
    // Woven cane inset with a dark binding.
    const weave=document.createElement('canvas');weave.width=weave.height=64;
    const ctx=weave.getContext('2d');
    ctx.fillStyle='#63442d';ctx.fillRect(0,0,64,64);
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      ctx.fillStyle=(i+j)%2?'#bd8f58':'#e3b879';
      ctx.fillRect(i*8,j*8,(i+j)%2?7:8,(i+j)%2?8:6);
    }
    const cane=new T.CanvasTexture(weave);cane.colorSpace=T.SRGBColorSpace;
    cane.wrapS=cane.wrapT=T.RepeatWrapping;cane.repeat.set(10,9);
    block(.46,.009,.42,walnut,0,y+.022,0);
    block(.432,.008,.391,new T.MeshStandardMaterial({map:cane}),0,y+.026,0);
    for(const i of [-1,1])rail([i*.216,y,-.197],[i*.241,.964,-.277],.02,.017);
    for(let i=-3;i<=3;i++){
      const x=i*.052;
      rail([x,.451,-.21],[x*1.1,.943,-.311+.04*i*i/9],.009,.008);
    }
    const back=new RoundedBoxGeometry(.52,.082,.042,4,.008);
    const pos=back.attributes.position;
    for(let i=0;i<pos.count;i++){
      const t=(pos.getX(i)/.26)**2;
      pos.setY(i,pos.getY(i)-.029*t);pos.setZ(i,pos.getZ(i)+.033*t);
    }
    back.computeVertexNormals();
    piece(back,hardwood,0,.984,-.309);
  }else{
    block(.47,.036,.385,wood,0,y,0,.014);
    const linen=new T.MeshStandardMaterial({color:'#73382b',roughness:.96});
    const paper=new T.MeshStandardMaterial({color:'#f0dfbc',roughness:1});
    const scan=new T.TextureLoader().load(asset('assets/collection/lin.jpg'));
    scan.colorSpace=T.SRGBColorSpace;scan.anisotropy=4;
    for(const side of [-1,1]){
      block(.185,.01,.266,linen,.093*side,.483,0);
      block(.178,.018,.251,paper,.091*side,.497,0);
      const page=new T.PlaneGeometry(.179,.251,22,1);
      const pos=page.attributes.position;
      for(let i=0;i<pos.count;i++){
        const u=T.MathUtils.clamp(.5+side*pos.getX(i)/.179,0,1);
        pos.setZ(i,.016*Math.sin(Math.PI*Math.pow(u,.66)));
      }
      page.computeVertexNormals();
      const leaf=piece(page,new T.MeshStandardMaterial({map:side===1?scan:null,color:'#fff5da',roughness:1,side:T.DoubleSide}),.09*side,.507,0);
      leaf.rotation.x=-Math.PI/2;
    }
    block(.006,.002,.176,linen,-.011,.519,.073).rotation.x=.05;
    block(.006,.075,.002,linen,-.011,.48,.163).rotation.x=-.08;
  }
}
