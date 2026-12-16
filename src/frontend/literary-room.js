import * as T from 'three';
import {box} from './architecture.js';
import {loadImage} from './visual.js';

const ink='#35251e', red='#8a3024';
const brush='"PetalBrush","Kaiti SC",KaiTi,serif';
const wood=new T.MeshStandardMaterial({color:0x432f25,roughness:.66});
const gold=new T.MeshStandardMaterial({color:0xb79460,metalness:.48,roughness:.45});
const binding=new T.MeshStandardMaterial({color:0x602b24,roughness:.84});
const leaves=new T.MeshStandardMaterial({color:0xd6c29f,roughness:.93});
const typeReady=document.fonts?.load('48px PetalBrush','花').catch(()=>null);
const paper='assets/visual/paper.webp';

function line(c,str,x,y,size,face,colour=ink,max=c.canvas.width){
  // Work in whole font pixels even when the drawing units are metres.
  const scale=size<1?1000:1;
  c.save();c.scale(1/scale,1/scale);
  c.font=Math.round(size*scale)+'px '+face;c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=colour;c.fillText(str,x*scale,y*scale,max*scale);c.restore();
}
function columns(c,lines,x,y,size,colour=ink){
  lines.forEach((str,i)=>[...str].forEach((char,j)=>
    line(c,char,x-i*size*1.3,y+j*size*1.05,size,brush,colour)));
}
function fit(c,img,x,y,w,h){
  if(!img)return;
  const r=Math.min(w/img.naturalWidth,h/img.naturalHeight);
  const iw=img.naturalWidth*r,ih=img.naturalHeight*r;
  c.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);
}
function stock(c,texture,w,h){
  c.fillStyle='#f1e4cb';c.fillRect(0,0,w,h);
  if(!texture)return;
  c.save();c.globalAlpha=.42;c.drawImage(texture,0,0,w,h);c.restore();
}

// Keep the lettering separate from the asynchronously painted chapter motif.
export function addVerse(panel,{canvasMap,printPlane,serif}){
  const map=canvasMap(440,785,()=>{});
  const verse=printPlane(1.1,1.96,map,{transparent:true,depthWrite:false});
  verse.position.set(.87,.02,.006);panel.add(verse);
  Promise.resolve(typeReady).then(()=>{
    const c=map.image.getContext('2d');
    columns(c,['况是青春日将暮','桃花乱落如红雨'],340,84,79,'#f8e9cf');
    line(c,'李贺《将进酒》',231,714,31,serif,'#d6b383');
    map.needsUpdate=true;
  });
}

export function mountLiterature(world,item,action,{mounted,canvasMap,printPlane,serif,sans}){
  const {display:d,arrangement,reading,number}=item;
  const {width:w,height:h}=d;
  const group=d.fixture?new T.Group():mounted(d);
  group.name=item.id+'-'+(arrangement || 'picture');group.userData.action=action;
  const images=item.media.filter(m=>m.kind==='image');
  const source=images[0].url;
  const plate=name=>images.find(m=>m.url.endsWith('/'+name+'.jpg'));
  const scan=name=>{
    const image=plate(name);
    return image.preview || image.url;
  };
  // A visitor targeting a page sees the page first. Keep the catalogue's order intact.
  const pageTitle={
    hamlet:'《哈姆雷特》与奥菲莉娅',honglou:'《葬花吟》与黛玉葬花',
    camellia:'《茶花女遗事》与玛丽',manuscript:'蒙克谈《病孩》手稿',
    scroll:number==='3-11'?'《项脊轩志》与枇杷树':'《江城子》与松阴玩月图'
  }[arrangement];
  if(pageTitle){
    action.title=pageTitle;
    if(arrangement!=='scroll'){
      const first={hamlet:'hamlet-willow',honglou:'honglou-27',
        camellia:'camellia-title',manuscript:'munch-notes'}[arrangement];
      const opening=plate(first);
      const rest=item.media.filter(m=>m!==opening && m!==images[0]);
      action.item={...item,media:[opening,...rest,images[0]]};
    }
  }
  if(d.fixture){
    const fixture=world.architecture.fixtures.get(d.fixture);
    fixture.group.add(group);
    group.position.set(0,fixture.item.dimensions[1]-.209,0);
    group.rotation.x=-Math.PI/2+.38;
  }else{
    world.scene.add(group);world.targets.push(group);
  }

  // Draw once after decoding. All text and scans share the exhibit's pick target.
  function surface(width,height,x,y,z,paths,paint,clear=false,density=660){
    const pw=Math.ceil(width*density),ph=Math.ceil(height*density);
    const map=canvasMap(pw,ph,()=>{});
    const mesh=printPlane(width,height,map,{transparent:clear,depthWrite:!clear});
    mesh.position.set(x,y,z);group.add(mesh);
    Promise.all([typeReady,...paths.map(loadImage)]).then(([, ...pics])=>{
      const c=map.image.getContext('2d');
      c.save();c.scale(pw/width,ph/height);
      paint(c,...pics);c.restore();map.needsUpdate=true;
    });
    return mesh;
  }
  function words(width,height,x,y,rows,z=.012){
    surface(width,height,x,y,z,[],c=>{
      for(const [value,top,size,colour,face] of rows)
        line(c,value,width/2,top,size,face || serif,colour,width*.98);
    },true,840);
  }
  function frame(path,width,height,x=0,y=0){
    group.add(box(width+.062,height+.062,.042,wood,x,y,.022),
      box(width+.019,height+.019,.007,gold,x,y,.046));
    surface(width,height,x,y,.051,[path],(c,img)=>{
      c.fillStyle='#37261c';c.fillRect(0,0,width,height);
      fit(c,img,0,0,width,height);
    });
  }
  // Signed side controls the gutter and bow, also when two records share a book.
  function leaf(path,side,width,height,x,y=0){
    group.add(box(width+.013,height+.056,.026,binding,x+side*.0065,y,.016),
      box(width-.008,height+.014,.036,leaves,x,y,.047));
    const page=surface(width,height,x,y,.066,[path,paper],(c,img,grain)=>{
      stock(c,grain,width,height);
      c.globalCompositeOperation='multiply';
      fit(c,img,.008,.008,width-.016,height-.016);
      c.globalCompositeOperation='source-over';
      const gradient=c.createLinearGradient(side===1?0:width,0,side===1?width:0,0);
      for(const [stop,colour] of [[0,'#3e25199c'],[.085,'#70472925'],[.32,'#fffdf108'],[.8,'#8b69330c'],[1,'#5c362628']])
        gradient.addColorStop(stop,colour);
      c.fillStyle=gradient;c.fillRect(0,0,width,height);
    },false,1000);
    page.geometry.dispose();
    page.geometry=new T.PlaneGeometry(width,height,24,1);
    const {position,uv}=page.geometry.attributes;
    for(let i=0;i<position.count;i++){
      const u=side===1?uv.getX(i):1-uv.getX(i);
      position.setZ(i,.059*width*Math.sin(u*Math.PI)*(1.45-u));
    }
    page.geometry.computeVertexNormals();
  }

  if(arrangement==='hamlet'){
    frame(scan('hamlet-willow'),1.03,1.66,-.98,.015);
    words(1.91,1.93,.63,0,[
      ['莎士比亚　《哈姆雷特》　第四幕第七场',.19,.069,red,sans],
      ['她落水时，谁在说话？',.49,.159],
      ['她的衣裙铺展开来，',.83,.106],
      ['托着她浮了一会儿。',.99,.106],
      ['……衣裳吸饱了水，',1.15,.106],
      ['把她从歌声里拖进泥淖。',1.31,.106],
      ['王后的讲述　·　节译',1.66,.068,red,sans]
    ]);
  }else if(arrangement==='honglou'){
    frame(scan('honglou-27'),1.24,1.06,-.22,.14);
    surface(.39,1.4,.65,.15,.018,[],c=>{
      columns(c,['侬今葬花人笑痴','他年葬侬知是谁'],.29,.17,.142);
    },true,980);
    words(1.68,.39,0,.923,[
      ['《红楼梦》　第二十七回　·　葬花吟',.085,.078,red,sans],
      ['「举笔再四，不能下批。」　甲戌本批语',.265,.071]
    ]);
  }else if(arrangement==='camellia'){
    leaf(scan('camellia-title'),-1,w/2,h,-w/4);
    leaf(scan('camellia-letter'),1,w/2,h,w/4);
    words(1.42,.47,0,.824,[
      ['今日为十二月十五日。',.114,.098],
      ['余已病三四日矣。',.276,.098]
    ]);
    words(1.48,.41,0,-.84,[
      ['《茶花女遗事》　林纾、王寿昌合译',.078,.059,red,sans],
      ['小说里，玛格丽特写下病中的一天。',.225,.068]
    ]);
  }else if(arrangement==='left' || arrangement==='right'){
    const left=arrangement==='left';
    leaf(source,left?-1:1,w,h,0);
    if(left){
      words(1.69,.29,w/2,.851,[['波德莱尔　《恶之花》　·　《腐尸》',.142,.077,red,sans]]);
      words(1.68,.42,w/2,-.904,[
        ['我留住了我那已分解的爱情的',.085,.093],['形状和神髓。',.218,.093],['诗末节译',.363,.051,red,sans]
      ]);
    }
  }else if(arrangement==='manuscript'){
    frame(scan('munch-notes'),.292,.44,-.274,0);
    group.add(box(.567,.39,.016,leaves,.211,0,.012));
    words(.54,.37,.211,0,[
      ['蒙克手稿　·　MM N 415，6v',.062,.024,red,sans],
      ['我想重新找回',.154,.049],['最初的印象。',.219,.049],
      ['谈《病孩》　节译',.31,.023,red,sans]
    ],.027);
  }else if(arrangement==='scroll'){
    const tree=number==='3-11';
    const verses=tree?['庭有枇杷树','吾妻死之年','所手植也','今已亭亭如盖矣']:['料得年年肠断处','明月夜','短松冈'];
    surface(w,h,0,0,.032,[paper,source],(c,grain,img)=>{
      stock(c,grain,w,h);
      c.fillStyle=tree?'#827250':'#68716b';c.fillRect(0,0,w,h);
      if(grain){c.globalAlpha=.16;c.drawImage(grain,0,0,w,h);c.globalAlpha=1;}
      c.save();c.translate(.058,.13);stock(c,grain,w-.116,h-.286);c.restore();
      fit(c,img,.091,.167,w-.182,.86);
      columns(c,verses,.91,1.142,.104);
      const name=tree?'归有光　项脊轩志':'苏轼　江城子';
      [...name].forEach((ch,j)=>line(c,ch,.212,1.25+j*.063,.048,serif,red));
      c.strokeStyle=red;c.lineWidth=.006;c.strokeRect(.165,1.826,.095,.095);
      line(c,'落红',.212,1.852,.037,serif,red);
      line(c,'如雨',.212,1.895,.037,serif,red);
    },false,790);
    for(const sign of [-1,1]){
      const rod=new T.Mesh(new T.CylinderGeometry(.027,.027,w+.106,16),wood);
      rod.rotation.z=Math.PI/2;rod.position.set(0,sign*h/2,.036);group.add(rod);
      for(const end of [-1,1]){
        const cap=new T.Mesh(new T.CylinderGeometry(.032,.032,.032,16),gold);
        cap.rotation.z=Math.PI/2;cap.position.set(end*(w/2+.051),sign*h/2,.036);group.add(cap);
      }
    }
  }else if(arrangement==='brackets'){
    frame(source,.58,.793,0,.562);
    words(w,1.10,0,-.53,[
      ['［ 拉姆齐先生伸出双臂。',.144,.084],
      ['妻子已在前一夜突然离世。',.293,.084],
      ['他的双臂依然空着。］',.442,.084],
      ['伍尔夫　《到灯塔去》',.722,.066,red,sans],
      ['第二部　·　节译',.84,.052,red,sans]
    ]);
  }else{
    const lithograph=number==='3-09';
    const height=lithograph?w*962/1280:number==='3-08'||number==='3-10'?w:h;
    frame(source,w,height);
    const captions={
      '3-01':'沃特豪斯　《玫瑰之魂》','3-02':'米莱　《奥菲莉娅》',
      '3-03':'葬花　·　黛玉吟诗','3-04':'焚稿　·　诗稿成灰',
      '3-05':'玛丽·杜普莱西','3-14':'哈默修伊　《阳光下飞舞的尘埃》'
    };
    words(w+.02,.16,0,-height/2-.126,[[captions[number] || item.printTitle,.08,w<.7?.046:.062,red,sans]]);
    if(number==='3-05')words(1.06,.44,0,.875,[
      ['记得茶花女的人，',.136,.089],['还记得玛丽吗？',.278,.089]
    ]);
    if(lithograph)words(3.5,.44,0,1.032,[
      [reading.excerpt,.129,.134],['蒙克谈《病孩》　·　手稿节译',.337,.06,red,sans]
    ]);
  }
}
