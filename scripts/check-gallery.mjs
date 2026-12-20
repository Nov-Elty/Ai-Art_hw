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
if(process.env.GALLERY_OFFLINE==='1'){
  // Local runs should not wait for third-party font servers.
  await page.route('https://fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:''}));
}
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
async function checkEntranceDrag(){
  // The preface prompt occupies the drag hint's place on the entrance wall.
  await page.locator('#world.drag-mode').waitFor();
  await page.locator('#interaction.preface-prompt').waitFor();
  assert(!await page.locator('#drag-hint').isVisible());
}
const e=async()=>{
  await page.waitForFunction(()=>document.getElementById('interaction').textContent.startsWith('E'));
  await page.locator('#world').focus();
  await page.keyboard.press('e');
};

try {
  await go('');
  assert.deepEqual(await page.locator('.landing-index strong').allTextContents(),['空梁落月','落红如雨','芳草年年']);
  await page.screenshot({path:path('02-landing')});
  await page.getByRole('link',{name:'项目介绍'}).click();
  await page.waitForFunction(()=>Math.abs(document.querySelector('#project').getBoundingClientRect().top)<1);
  assert.equal(await page.locator('#project .ps-slide:not([hidden])').count(),1);
  await page.locator('.ps-next').click();
  await page.locator('.ps-deck').focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('.ps-status').textContent(),'01 / 15');
  await page.getByRole('link',{name:'返回顶部'}).click();
  await page.waitForFunction(()=>document.getElementById('landing').scrollTop===0);
  await page.locator('#nickname').fill('展厅访客');
  await page.getByRole('button',{name:'进入展览'}).click();
  await page.waitForFunction(()=>document.pointerLockElement?.id==='world');
  await page.evaluate(()=>document.exitPointerLock());
  await heading('漫游已暂停');
  await dialog.getByRole('button',{name:'使用拖动环视'}).click();
  await checkEntranceDrag();
  await e();await heading('展览前言');
  assert.equal(await dialog.locator('.preface-copy').count(),2);
  await page.keyboard.press('e');
  await checkEntranceDrag();
  assert(!await dialog.isVisible());
  assert(await page.evaluate(()=>document.pointerLockElement===null));
  await page.keyboard.press('Escape');
  await heading('漫游已暂停');
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.activeElement?.id==='world' && !document.querySelector('dialog').open);
  assert(!await page.locator('#resume').isVisible());
  console.log('PASS entrance, pointer lock, release, drag fallback and Escape');

  await page.getByRole('button',{name:'展厅介绍',exact:true}).click();
  await heading('展厅介绍');
  assert.equal(await dialog.locator('.ps-slide').count(),15);
  await page.keyboard.press('End');
  assert.equal(await dialog.locator('.ps-status').textContent(),'15 / 15');
  await close();
  await checkEntranceDrag();
  await e();await heading('展览前言');
  await dialog.getByRole('button',{name:/打开介绍用的 PPT/}).click();
  assert.equal(await dialog.locator('.ps-status').textContent(),'01 / 15');
  await close();
  assert.equal(await page.locator('#project .ps-deck').count(),1);
  await go('?debug&view=epilogue');
  await e();await heading('结语');
  assert.match(await dialog.locator('.epilogue-quote').textContent(),/照我思索，能理解我\n照我思索，可认识人/);
  assert.equal(await dialog.locator('.epilogue-ending').textContent(),'知死而珍惜，知生而热烈');
  await close();
  console.log('PASS gallery introduction and closing inscription');

  await go('?debug&view=workshop');
  await e();await heading('留下一句话');
  const writing=dialog.getByRole('textbox',{name:'留言'});
  assert(await writing.evaluate(node=>node===document.activeElement));
  assert.equal(await writing.inputValue(),'');
  await page.keyboard.press('e');
  assert.equal(await writing.inputValue(),'e');
  await writing.fill('窗边的一盏灯');
  await dialog.getByRole('button',{name:'意象与 Prompt'}).click();
  const generate=dialog.getByRole('button',{name:/全链路生成/});
  await generate.click();
  await dialog.getByText(/请先粘贴硅基流动/).waitFor();
  await dialog.locator('summary').filter({hasText:'免 Key'}).click();
  assert.equal(await dialog.locator('.aigc-thumb img').count(),9);
  await dialog.getByRole('button',{name:'纯文字版'}).click();
  assert(await dialog.locator('.text-only.selected').isVisible());
  console.log('PASS workshop E does not leak, text input, missing key and local artwork options');

  // Exercise both AI steps entirely on the test origin, without a real key or a paid request.
  const mock=new URL('siliconflow-test/v1/',base).href;
  const calls=[];
  await page.route(mock+'**',async route=>{
    const request=route.request();
    calls.push(request.postDataJSON());
    const json=request.url().endsWith('/chat/completions')
      ? {choices:[{message:{content:JSON.stringify({imagery:'窗前灯火',prompt:'A warm lamp by a window'})}}]}
      : {images:[{url:new URL('assets/visual/moon.webp',base).href}]};
    await route.fulfill({json});
  });
  await dialog.locator('summary').filter({hasText:'接口与模型配置'}).click();
  await dialog.getByLabel('API Endpoint').fill(mock+'images/generations');
  await dialog.locator('input[type=password]').fill('local-test-only');
  await generate.click();
  await dialog.getByText(/全链路生成完成/).waitFor();
  assert.equal(calls.length,2);
  assert(calls[0].messages.at(-1).content.includes('窗边的一盏灯'));
  assert.equal(calls[1].prompt,'A warm lamp by a window');
  assert.equal(calls[1].image_size,'768x1024');
  const prompt=dialog.getByLabel('可编辑生图 Prompt');
  await prompt.fill('A lamp in the rain');
  await dialog.getByRole('button',{name:'仅按当前 Prompt 绘图'}).click();
  await dialog.getByText(/绘图完成/).waitFor();
  assert.equal(calls.length,3);
  assert.equal(calls[2].prompt,'A lamp in the rain');
  await dialog.locator('input[type=password]').fill('');
  await page.unroute(mock+'**');
  console.log('PASS mock prompt generation, illustration and manual prompt redraw');

  await go('?debug&view=entrance');
  await page.locator('#continue').click();
  await page.waitForFunction(()=>document.pointerLockElement?.id==='world');
  await page.keyboard.press('ControlLeft');
  await page.getByRole('button',{name:'Ctrl · 恢复环视'}).waitFor();
  await page.waitForFunction(()=>!document.pointerLockElement);
  const fixedPose=await page.locator('#pose').textContent();
  await page.mouse.move(165,350);
  await page.mouse.move(450,480,{steps:5});
  await page.keyboard.press('Control+c');
  await page.mouse.click(450,480);
  await heading('展览前言');
  await close();
  await page.getByRole('button',{name:'Ctrl · 恢复环视'}).waitFor();
  assert.equal(await page.locator('#pose').textContent(),fixedPose);
  assert(await page.evaluate(()=>!document.pointerLockElement));
  await page.keyboard.press('ControlRight');
  await page.getByRole('button',{name:'Ctrl · 释放鼠标'}).waitFor();
  await page.keyboard.press('w');
  await page.waitForFunction(()=>document.pointerLockElement?.id==='world');
  console.log('PASS Ctrl cursor toggle, shortcuts, off-centre picking and return from preface');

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
  await e();await heading('展览前言');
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
    const {collection,displays,readingGroups}=await import('/src/frontend/data/collection.js');
    const firstRoom=collection.filter(item=>item.part<=2);
    const copy=[...collection,...displays].flatMap(item=>[
      item.title,item.year,item.description,item.text,item.author,...(item.voice?.excerpt??[]),
      ...(item.media??[]).flatMap(m=>[m.label,m.credit,m.category,m.transcript])
    ]);
    const plates=new Set(collection.flatMap(item=>item.media.filter(m=>m.kind==='image').map(m=>m.url)));
    await Promise.all([...plates].map(async url=>{
      const img=new Image();img.src=url;await img.decode();
    }));
    return {
      drafts:copy.filter(value=>value && /许可|待核|候选|预留|展陈样件|展签可|建议选|待补|占位|拟选/.test(value)),
      ids:new Set(collection.map(item=>item.id)).size,
      numbers:[1,2,3,4].map(part=>collection.filter(item=>item.part===part).map(item=>Number(item.number.split('-')[1]))),
      splitRecords:firstRoom.filter(item=>displays.filter(d=>d.id===item.id).length!==1 ||
        readingGroups.filter(g=>g.items.includes(item)).length!==1).map(item=>item.title),
      missingMounts:collection.filter(item=>!displays.some(display=>
        display.id===item.id || display.panels?.includes(item))).map(item=>item.title),
      offList:displays.filter(display=>display.part && !collection.some(item=>item.id===display.id)).map(item=>item.title),
      unillustrated:collection.filter(i=>!i.media.some(m=>m.kind==='image')).map(i=>i.number),
      plates:plates.size
    };
  });
  assert.deepEqual(audit.drafts,[]);
  assert.equal(audit.ids,52);
  assert.deepEqual(audit.numbers,[
    [1,2,3,4,5,6,7,8,11,12,13],
    [1,3,5,8,10,11,14,15,18,19,20,21,24,25],
    Array.from({length:14},(_,i)=>i+1),
    Array.from({length:13},(_,i)=>i+1)
  ]);
  assert.deepEqual(audit.splitRecords,[]);
  assert.deepEqual(audit.missingMounts,[]);
  assert.deepEqual(audit.offList,[]);
  assert.deepEqual(audit.unillustrated,[]);
  assert(audit.plates>=32);
  console.log('PASS worksheet selection, order, display coverage and decoded plates');
  for(const [view,title] of [['portraits','查尔斯·达尔文《追忆安妮》'],['munch','《病孩》（The Sick Child）石版画']]){
    await page.selectOption('#views',view);
    await page.waitForFunction(t=>document.getElementById('interaction').textContent.includes(t),title);
    await page.screenshot({path:path(view)});
    await e();await heading(title);
    assert.equal(await dialog.locator('.metadata').count(),0);
    await close();
  }

  for(const [view,first] of [['blossom','《葬花吟》末段'],['hamlet','王后讲述奥菲莉娅之死'],
    ['camellia','《茶花女遗事》扉页'],['manuscript','蒙克谈《病孩》']]){
    await go('?debug&view='+view);
    await e();
    await dialog.locator('.literary-passage cite').waitFor();
    const plate=dialog.locator('.image-button').first();
    assert.equal(await plate.getAttribute('aria-label'),'放大查看 '+first);
    await plate.click();
    assert.equal(await dialog.locator('.zoom-image').getAttribute('alt'),first);
    await close();
  }
  await go('?debug&view=catalogue');
  await e();await heading('林黛玉焚稿剧照');
  await dialog.getByRole('link',{name:/央视网.*第33集/}).waitFor();
  await go('?debug&view=ophelia');
  await page.locator('#continue').click();
  await page.waitForFunction(()=>document.pointerLockElement?.id==='world');
  await e();await heading('《奥菲莉娅》（Ophelia）');
  await page.waitForFunction(()=>document.pointerLockElement===null);
  await page.keyboard.press('e');
  await page.waitForFunction(()=>document.pointerLockElement?.id==='world');
  assert(!await dialog.isVisible());
  await e();await heading('《奥菲莉娅》（Ophelia）');
  await page.screenshot({path:path('09-catalogue')});
  await dialog.getByRole('button',{name:'放大查看 《奥菲莉娅》全图'}).click();
  assert.equal(await dialog.locator('.zoom-image').count(),1);
  await dialog.getByRole('button',{name:'返回图录'}).click();await heading('《奥菲莉娅》（Ophelia）');
  await close();
  await page.waitForFunction(()=>document.pointerLockElement?.id==='world');
  assert(!await page.locator('#resume').isVisible());
  await e();await heading('《奥菲莉娅》（Ophelia）');
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.activeElement?.id==='world' && !document.querySelector('dialog').open);
  assert(!await page.locator('#resume').isVisible());
  console.log('PASS E, close button and Escape return control to the gallery');
  await go('?debug&view=media');
  await e();await heading('CeeCee Lyles 的机上语音留言');
  async function revealVoice(){
    assert.equal(await dialog.locator('audio,a').count(),0);
    await dialog.getByRole('button',{name:'查看原声与译文'}).click();
    await dialog.locator('.voice-original').waitFor();
  }
  for(const file of ['lyles.mp3','doi.mp3']){
    await revealVoice();
    const state=await dialog.locator('audio').evaluate(a=>[a.paused,a.autoplay,a.preload,a.src.split('/').pop()]);
    assert.deepEqual(state,[true,false,'none',file]);
    if(file==='lyles.mp3'){
      await dialog.getByRole('link',{name:/语音留言英文转录/}).waitFor();
      await dialog.getByRole('button',{name:/Melissa Doi/}).click();
    }
  }
  await dialog.getByRole('button',{name:/Donald Low/}).click();
  await revealVoice();
  await dialog.getByRole('link',{name:/观看访谈原片/}).waitFor();
  await close();
  console.log('PASS exhibit raycast, catalogue, zoom and opt-in recordings');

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
  await go('?white&plan&capture');
  assert.equal(await page.locator('#plan-reference').count(),0);
  await page.screenshot({path:path('01-white-model')});
  await page.setViewportSize({width:1600,height:900});
  for(const view of ['guide','guide-desk']){
    await go('?capture&view='+view);
    await page.screenshot({path:path(view)});
  }
  await page.keyboard.press('e');
  await heading('展厅导览');
  assert.equal(await dialog.locator('.guide-chapter').count(),3);
  await page.screenshot({path:path('guide-reading')});
  await dialog.getByRole('button',{name:'展开参观折页 →'}).click();
  assert.equal(await dialog.locator('.brochure-leaf').count(),3);
  await dialog.locator('.brochure-leaf img').evaluateAll(items=>Promise.all(items.map(img=>img.decode())));
  await page.screenshot({path:path('brochure')});
  await dialog.getByRole('button',{name:'查看展厅导览 →'}).click();
  await heading('展厅导览');
  await page.keyboard.press('Escape');
  await go('?view=guide');
  await page.locator('#map-button').click();
  await heading('展厅平面图');
  await dialog.getByRole('button',{name:'俯视展厅'}).click();
  await page.getByRole('button',{name:'返回展厅',exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('reference-plan.png'))),false);
  await page.screenshot({path:path('00-current-plan')});
  console.log('PASS visitor guide, three dialogues, live map and 3D plan without the old overlay');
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
    ['空梁落月 · 11 件','空梁落月 · 14 件','14 件','13 件']);
  const second=dialog.locator('.collection-part').nth(1);
  await second.locator('summary').click();
  const longEntry=second.getByRole('button',{name:/纪念徐晓宏/});
  await longEntry.scrollIntoViewIfNeeded();
  const scroller=dialog.locator('.dialog-content');
  const scroll=await scroller.evaluate(node=>node.scrollTop);
  assert(scroll>0);
  await longEntry.click();
  await heading('密歇根大学社会学系《纪念徐晓宏》');
  assert(await scroller.evaluate(node=>node.scrollWidth===node.clientWidth));
  await dialog.getByRole('button',{name:'返回展品图录'}).click();
  assert.equal(await scroller.evaluate(node=>node.scrollTop),scroll);
  assert(await second.evaluate(node=>node.open));
  await close();
  const imagePart=3;
  await go('');
  await page.getByRole('button',{name:'浏览展品图录'}).click();
  await dialog.locator('.collection-part').nth(imagePart).locator('summary').click();
  await dialog.getByRole('button',{name:/当代观众手绘花环英文墓志铭/}).click();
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
