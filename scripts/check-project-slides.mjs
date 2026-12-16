import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const output=process.env.PROJECT_SCREENSHOTS || 'test-results/project-slides';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.GALLERY_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400 && response.url().startsWith('http://127.0.0.1'))errors.push(`${response.status()} ${response.url()}`);});
// The project uses local type fallbacks; external font availability should not block verification.
await page.route('https://fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:''}));
try {
  await page.goto(process.env.GALLERY_URL || 'http://127.0.0.1:5173/',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.getElementById('progress')?.value===100);
  await page.getByRole('link',{name:'项目介绍'}).click();
  await page.waitForFunction(()=>document.querySelector('.ps-deck')===document.activeElement);
  const count=await page.locator('.ps-slide').count();
  assert(count>=10);
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.ps-slide:not([hidden])').getAttribute('id'),'ps-background');
  await page.keyboard.press('End');
  assert(await page.locator('.ps-next').isDisabled());
  await page.keyboard.press('Home');
  assert(await page.locator('.ps-previous').isDisabled());
  await page.locator('.ps-fullscreen').click();
  assert.equal(await page.evaluate(()=>document.fullscreenElement?.className),'ps-deck');
  await page.locator('.ps-fullscreen').click();
  assert.equal(await page.evaluate(()=>document.fullscreenElement),null);
  for(const [width,height] of [[1440,900],[1280,720],[1024,768],[768,900],[390,844],[320,844]]) {
    await page.setViewportSize({width,height});
    for(let i=0;i<count;i++) {
      await page.locator('#ps-jump').selectOption(String(i));
      await page.locator('.ps-slide:not([hidden]) img').evaluateAll(async images=>Promise.all(images.map(async img=>{
        img.loading='eager';
        try { await img.decode(); } catch { throw new Error(`Image failed: ${img.src}`); }
      })));
      const issues=await page.locator('.ps-slide:not([hidden])').evaluate(slide=>{
        const issues=[];
        for(const element of slide.querySelectorAll('*')) {
          if(!element.getClientRects().length)continue;
          if([...element.childNodes].some(node=>node.nodeType===Node.TEXT_NODE && node.textContent.trim()) && parseFloat(getComputedStyle(element).fontSize)<20)issues.push(`small type: ${element.className}`);
        }
        if(slide.scrollWidth>slide.clientWidth+2)issues.push(`horizontal overflow: ${slide.scrollWidth}/${slide.clientWidth}`);
        // On desktop the entire slide should fit without internal scrolling.
        if(innerWidth>1000 && slide.scrollHeight>slide.clientHeight+2)issues.push(`vertical overflow: ${slide.scrollHeight}/${slide.clientHeight}`);
        return issues;
      });
      assert.deepEqual(issues,[],`width=${width}, page=${i+1}`);
      assert.equal(await page.locator('.ps-slide:not([hidden])').count(),1);
      if(width===1440)await page.locator('.ps-deck').screenshot({path:`${output}/${String(i+1).padStart(2,'0')}.png`});
      if(width===390 && [0,2,7].includes(i))await page.locator('.ps-deck').screenshot({path:`${output}/mobile-${i+1}.png`});
    }
    assert(await page.locator('.ps-deck').evaluate(node=>node.scrollWidth<=node.clientWidth+2),`deck width ${width}`);
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator('#ps-jump').selectOption('0');
  await page.locator('.ps-stage').dispatchEvent('pointerdown',{pointerType:'touch',isPrimary:true,pointerId:1,clientX:280,clientY:300});
  await page.locator('.ps-stage').dispatchEvent('pointerup',{pointerType:'touch',isPrimary:true,pointerId:1,clientX:120,clientY:305});
  assert.equal(await page.locator('.ps-slide:not([hidden])').getAttribute('id'),'ps-background');
  await page.getByRole('link',{name:'返回顶部'}).click();
  assert.equal(await page.locator('#landing').evaluate(node=>node.scrollTop),0);
  const before=await page.locator('.ps-status').textContent();
  await page.locator('#nickname').focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.ps-status').textContent(),before);
  assert.deepEqual(errors,[]);
  console.log(`PASS: ${count} slides; six viewport sizes; >=20px type; no overflow; buttons, keyboard, touch and fullscreen; existing home anchor; no runtime/local HTTP errors.`);
} finally { await browser.close(); }
