import assert from 'node:assert/strict';
import { mkdir, access } from 'node:fs/promises';
import { chromium } from 'playwright';

const base=process.env.GALLERY_URL || 'http://127.0.0.1:5173/';
const output=process.env.GALLERY_SCREENSHOTS || 'docs/screenshots';
const installed='C:/Program Files/Google/Chrome/Application/chrome.exe';
const executablePath=process.env.GALLERY_CHROME || await access(installed).then(()=>installed,()=>undefined);
const browser=await chromium.launch({executablePath,headless:!process.env.GALLERY_HEADED,
  args:process.env.GALLERY_SOFTWARE==='0'?[]:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1280,height:760},reducedMotion:'reduce'});
const page=await context.newPage();
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400)errors.push(response.status()+' '+response.url());});
await mkdir(output,{recursive:true});
const path=(name)=>output+'/'+name+'.png';
const dialog=page.locator('dialog');
const close=()=>dialog.getByRole('button',{name:'关闭窗口'}).click();
const go=async query=>{
  await page.goto(base+query,{waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.getElementById('progress')?.value===100);
};
const heading=async text=>{await dialog.getByRole('heading',{name:text,exact:true}).waitFor();};
const e=async()=>{
  await page.waitForFunction(()=>document.getElementById('interaction').textContent.startsWith('E'));
  await page.locator('#world').focus();
  await page.keyboard.press('e');
};

try {
  await go('');
  assert.deepEqual(await page.locator('.landing-index strong').allTextContents(),['空梁落月','落红如雨','芳草年年']);
  await page.screenshot({path:path('02-landing')});
  await page.locator('#nickname').fill('展厅访客');
  await page.getByRole('button',{name:'进入展览'}).click();
  await page.waitForFunction(()=>document.pointerLockElement?.id==='world');
  await page.evaluate(()=>document.exitPointerLock());
  await heading('漫游已暂停');
  await dialog.getByRole('button',{name:'使用拖动环视'}).click();
  await page.locator('#drag-hint').waitFor();
  await e();await heading('在生命有限的地方');
  await page.keyboard.press('e');
  await page.locator('#drag-hint').waitFor();
  assert(!await dialog.isVisible());
  assert(await page.evaluate(()=>document.pointerLockElement===null));
  await page.keyboard.press('Escape');
  await heading('漫游已暂停');
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.activeElement?.id==='world' && !document.querySelector('dialog').open);
  assert(!await page.locator('#resume').isVisible());
  console.log('PASS entrance, pointer lock, release, drag fallback and Escape');

  await go('?debug&view=entrance');
  await page.locator('#continue').click();
  await page.waitForFunction(()=>document.pointerLockElement?.id==='world');
  await page.evaluate(()=>{
    const canvas=document.getElementById('world');
    const request=canvas.requestPointerLock.bind(canvas);
    canvas.requestPointerLock=()=>{
      canvas.requestPointerLock=request;
      return Promise.reject(new DOMException('Native Escape requires new activation','NotAllowedError'));
    };
    document.exitPointerLock();
  });
  await heading('漫游已暂停');
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.activeElement?.id==='world' &&
    getComputedStyle(document.activeElement).cursor==='none' && !document.pointerLockElement);
  assert(!await page.locator('#resume').isVisible());
  await page.mouse.move(870,520);
  const freeLook=await page.locator('#pose').textContent();
  await page.mouse.move(955,520,{steps:5});
  await page.waitForFunction(before=>document.getElementById('pose').value!==before,freeLook);
  await page.keyboard.press('w');
  await page.waitForFunction(()=>document.pointerLockElement?.id==='world');
  console.log('PASS Escape resumes hidden-cursor mouse look after lock denial; WASD reacquires native lock');

  await go('?debug&view=entrance');
  await e();await heading('在生命有限的地方');
  await close();
  await page.waitForFunction(()=>document.pointerLockElement?.id==='world');
  const before=await page.locator('#pose').textContent();
  await page.keyboard.down('w');
  await page.waitForFunction(p=>document.getElementById('pose').value!==p,before);
  await page.keyboard.up('w');
  console.log('PASS 3D poster focus, immediate pointer lock and WASD after close');

  for(const view of ['unit1','unit2']){
    await go('?debug&view='+view);
    await page.getByRole('heading',{name:'空梁落月',exact:true}).waitFor();
  }
  console.log('PASS merged unit on the landing page and both sides of the aisle');

  const navigation=await page.evaluate(async()=>{
    const {layout,point}=await import('/src/frontend/data/layout.js');
    const {canStand,step}=await import('/src/frontend/spatial.js');
    const stride=.16,queue=[],visited=new Set();
    const add=(i,j)=>{
      const key=i+','+j;
      if(!visited.has(key)&&canStand(i*stride,j*stride)){visited.add(key);queue.push([i,j]);}
    };
    const bin=([x,z])=>[Math.round(x/stride),Math.round(z/stride)];
    add(...bin(layout.views[0].at));
    for(let k=0;k<queue.length;k++){
      const [i,j]=queue[k];add(i+1,j);add(i-1,j);add(i,j+1);add(i,j-1);
    }
    const collisionProbe=(a,b)=>{
      const [x,z]=point(a),[tx,tz]=point(b),position={x,z};
      for(let i=0;i<40;i++)step(position,(tx-x)/21,(tz-z)/21);
      return Math.hypot(position.x-tx,position.z-tz)>.36&&canStand(position.x,position.z);
    };
    return {
      cells:queue.length,
      unreachable:layout.views.filter(view=>!visited.has(bin(view.at).join(','))).map(v=>v.id),
      doorStates:layout.doors.map(d=>[d.id,canStand(...d.a.map((value,i)=>(value+d.b[i])/2))]),
      arc:collisionProbe([468,185],[468,150]),
      case:collisionProbe([480,213],[480,239]),
      annexBlocked:!canStand(...point([801,243]))
    };
  });
  assert.deepEqual(navigation.unreachable,[]);
  assert(navigation.doorStates.every(([,open])=>open),JSON.stringify(navigation));
  assert(navigation.arc&&navigation.case&&navigation.annexBlocked,JSON.stringify(navigation));
  console.log('PASS collision and floor connectivity',JSON.stringify(navigation));

  const audit=await page.evaluate(async()=>{
    const {collection,displays}=await import('/src/frontend/data/collection.js');
    const copy=[...collection,...displays].flatMap(item=>[
      item.title,item.year,item.description,item.text,item.author,...(item.lines??[]),
      ...(item.media??[]).flatMap(m=>[m.label,m.credit,m.category,m.transcript])
    ]);
    const plates=new Set(collection.flatMap(item=>item.media.filter(m=>m.kind==='image').map(m=>m.url)));
    await Promise.all([...plates].map(async url=>{
      const img=new Image();img.src=url;await img.decode();
    }));
    return {
      drafts:copy.filter(value=>value && /许可|待核|候选|预留|展陈样件|展签可|建议选|待补|占位|拟选/.test(value)),
      ids:new Set(collection.map(item=>item.id)).size,
      prints:displays.filter(item=>item.printTitle).length,
      plates:plates.size
    };
  });
  assert.deepEqual(audit.drafts,[]);
  assert.equal(audit.ids,76);
  assert(audit.prints>=32 && audit.plates>=33);
  console.log('PASS visitor copy, catalogue IDs and decoded plates',audit);
  for(const [view,title] of [['portraits','查尔斯·达尔文《追忆安妮》'],['munch','《病孩》（The Sick Child）石版画']]){
    await page.selectOption('#views',view);
    await page.waitForFunction(t=>document.getElementById('interaction').textContent.includes(t),title);
    await page.screenshot({path:path(view)});
    await e();await heading(title);
    assert.equal(await dialog.locator('.metadata').count(),0);
    await close();
  }

  await go('?debug&view=catalogue');
  await page.locator('#continue').click();
  await page.waitForFunction(()=>document.pointerLockElement?.id==='world');
  await e();await heading('《莎乐美》与观看');
  await page.waitForFunction(()=>document.pointerLockElement===null);
  await page.keyboard.press('e');
  await page.waitForFunction(()=>document.pointerLockElement?.id==='world');
  assert(!await dialog.isVisible());
  await e();await heading('《莎乐美》与观看');
  await page.screenshot({path:path('09-catalogue')});
  await dialog.getByRole('button',{name:'放大查看 《孔雀裙》'}).click();
  assert.equal(await dialog.locator('.zoom-image').count(),1);
  await dialog.getByRole('button',{name:'返回图录'}).click();await heading('《莎乐美》与观看');
  await close();
  await page.waitForFunction(()=>document.pointerLockElement?.id==='world');
  assert(!await page.locator('#resume').isVisible());
  await e();await heading('《莎乐美》与观看');
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.activeElement?.id==='world' && !document.querySelector('dialog').open);
  assert(!await page.locator('#resume').isVisible());
  console.log('PASS E, close button and Escape return control to the gallery');
  await go('?debug&view=media');
  await e();await heading('CeeCee Lyles的机上语音留言');
  assert.equal(await dialog.getByRole('link').count(),0);
  await dialog.getByRole('button',{name:'继续查看'}).click();
  await dialog.getByRole('link',{name:/语音留言英文转录/}).waitFor();await close();
  await go('?debug&view=audio');await e();await heading('在细节里记住一个人');
  await dialog.locator('audio').evaluate(audio=>audio.play());
  await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
  await close();
  assert(await dialog.locator('audio').evaluate(audio=>audio.paused));
  await go('?debug&view=video');await e();await heading('一束光经过纸面');
  await dialog.locator('video').evaluate(video=>video.play());
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.1);
  await close();
  assert(await dialog.locator('video').evaluate(video=>video.paused));
  console.log('PASS exhibit raycast, catalogue, zoom, warning gate and manual audio/video playback');

  await go('?debug&view=wall-close');
  await e();
  if(await dialog.getByRole('button',{name:'返回留言墙'}).count())await dialog.getByRole('button',{name:'返回留言墙'}).click();
  await heading('你希望自己被怎样记住？');
  await dialog.getByRole('button',{name:'留下一句话'}).click();await heading('留下一句话');
  const noteText=dialog.getByRole('textbox',{name:'留言'});
  await noteText.press('e');
  assert.equal(await noteText.inputValue(),'e');
  await noteText.fill('我希望你记得，窗边总有一盏灯。');
  await dialog.getByRole('button',{name:'浅绿'}).click();
  await dialog.getByLabel('字体').selectOption('script');
  await dialog.getByLabel('装饰').selectOption('sprig');
  await dialog.getByLabel('匿名').uncheck();
  await dialog.getByRole('textbox',{name:'昵称'}).fill('灯下访客');
  await page.screenshot({path:path('10-note-editor')});
  await dialog.getByRole('button',{name:'贴到墙上'}).click();
  await page.getByText('便签已贴到墙上').waitFor();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('finite-gallery.notes.v1')));
  assert.equal(saved[0].name,'灯下访客');assert.equal(saved[0].color,'sage');
  await go('?debug&view=wall-close');
  await e();
  if(await dialog.getByRole('button',{name:'返回留言墙'}).count())await dialog.getByRole('button',{name:'返回留言墙'}).click();
  await dialog.getByRole('button',{name:'查看海报 我希望你记得，窗边总有一盏灯。',exact:true}).click();
  await heading('墙上的一句话');
  assert(await dialog.locator('.poster-full-canvas').isVisible());
  await page.screenshot({path:path('11-saved-note')});
  await page.evaluate(()=>{
    const key='finite-gallery.notes.v1';
    const [sample]=JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key,JSON.stringify([sample,...Array.from({length:27},(_,i)=>({...sample,id:'test-history-'+i,text:'分页验收 '+i}))]));
  });
  await go('?debug&view=wall-close');await e();
  if(await dialog.getByRole('button',{name:'返回留言墙'}).count())await dialog.getByRole('button',{name:'返回留言墙'}).click();
  await dialog.getByRole('button',{name:'下一页'}).click();
  await dialog.getByText('第 2 / 2 页').waitFor();
  await dialog.getByRole('button',{name:'上一页'}).click();
  await dialog.getByText('第 1 / 2 页').waitFor();
  await page.evaluate(()=>{
    const key='finite-gallery.notes.v1';
    localStorage.setItem(key,JSON.stringify(JSON.parse(localStorage.getItem(key)).filter(n=>!n.id.startsWith('test-history-'))));
  });
  console.log('PASS note editor, 3D note after page reload, local persistence and pagination');

  await go('?debug&demo&view=third');await page.keyboard.press('c');
  const chat=page.getByRole('complementary',{name:'聊天室'});
  await chat.waitFor();
  await page.waitForFunction(()=>document.getElementById('pose').value.length>0);
  const frozen=await page.locator('#pose').textContent();
  await chat.getByRole('textbox').fill('中文输入测试');
  await chat.getByRole('textbox').press('w');
  await chat.getByRole('textbox').dispatchEvent('compositionstart');
  await chat.getByRole('textbox').press('Enter');
  assert.equal(await chat.getByRole('log').locator('.message').count(),0);
  await chat.getByRole('textbox').dispatchEvent('compositionend');
  await chat.getByRole('textbox').press('Enter');
  await chat.getByRole('log').getByText('中文输入测试w').waitFor();
  assert.equal(await page.locator('#pose').textContent(),frozen);
  await page.screenshot({path:path('12-chat-demo')});
  await go('?debug&view=third');await page.keyboard.press('c');
  await chat.getByText('多人联机尚未接入。').waitFor();
  assert(await chat.getByRole('textbox').isDisabled());
  console.log('PASS local demo chat, focus isolation, offline state');

  await page.setViewportSize({width:1440,height:650});
  for(const [query,name] of [['?white&plan&capture','00-white-model-overlay'],['?white&plan&capture&bare','01-white-model']]) {
    await go(query);await page.locator('#plan-reference').evaluate(img=>img.decode());await page.screenshot({path:path(name)});
  }
  await page.setViewportSize({width:1280,height:760});
  for(const [view,name] of [['entrance','03-entrance'],['shared','04-shared-aisle'],['curve','05-curved-wall'],['third','06-third-unit'],['wall','07-note-wall'],['exit','08-original-corridor'],['unit1','14-unit-one'],['unit2','15-unit-two']]) {
    await go('?capture&view='+view);
    await page.screenshot({path:path(name)});
  }
  await page.setViewportSize({width:375,height:812});
  await go('');
  assert(await page.getByRole('button',{name:'进入展览'}).isVisible());
  assert(await page.evaluate(()=>document.querySelector('.landing').scrollWidth===innerWidth));
  await page.screenshot({path:path('13-mobile-landing')});
  await page.getByRole('button',{name:'浏览展品图录'}).click();
  assert.deepEqual(await dialog.locator('.collection-part .caption').filter({hasText:/件$/}).allTextContents(),
    ['空梁落月 · 13 件','空梁落月 · 27 件','22 件','14 件']);
  const second=dialog.locator('.collection-part').nth(1);
  await second.locator('summary').click();
  const longEntry=second.getByRole('button',{name:/罗斯在洛杉矶的肖像/});
  await longEntry.scrollIntoViewIfNeeded();
  const scroller=dialog.locator('.dialog-content');
  const scroll=await scroller.evaluate(node=>node.scrollTop);
  assert(scroll>0);
  await longEntry.click();
  await heading('费利克斯·冈萨雷斯-托雷斯《无题》（罗斯在洛杉矶的肖像）');
  assert(await scroller.evaluate(node=>node.scrollWidth===node.clientWidth));
  await dialog.getByRole('button',{name:'返回展品图录'}).click();
  assert.equal(await scroller.evaluate(node=>node.scrollTop),scroll);
  assert(await second.evaluate(node=>node.open));
  await close();
  const hasReviewImage=await access('exhibit-review/part-4-13.jpg').then(()=>true,()=>false);
  const imagePart=hasReviewImage?3:2;
  await go(hasReviewImage?'?review':'');
  await page.getByRole('button',{name:'浏览展品图录'}).click();
  await dialog.locator('.collection-part').nth(imagePart).locator('summary').click();
  await dialog.getByRole('button',{name:hasReviewImage?/当代观众手绘花环英文墓志铭/:/The Peacock Skirt/}).click();
  const plate=dialog.locator('.media-item img');
  assert(await plate.evaluate(async img=>{
    await img.decode();
    return Math.abs(img.clientWidth/img.clientHeight - img.naturalWidth/img.naturalHeight)<.02;
  }));
  await dialog.getByRole('button',{name:/放大查看/}).click();
  await dialog.getByRole('button',{name:'放大细节'}).click();
  assert(await dialog.locator('.zoom-viewport').evaluate(node=>node.scrollWidth>node.clientWidth));
  await dialog.getByRole('button',{name:'返回图录'}).click();
  await dialog.getByRole('button',{name:'返回展品图录'}).click();
  assert(await dialog.locator('.collection-part').nth(imagePart).evaluate(node=>node.open));
  assert.deepEqual(errors,[]);
  console.log('PASS plan and region screenshots, 375 px catalogue, counts, natural proportions, zoom and scroll restoration, no page or HTTP errors');
} finally {
  await browser.close();
}
