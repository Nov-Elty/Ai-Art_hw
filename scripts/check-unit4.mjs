import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const installed = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const executablePath = process.env.GALLERY_CHROME || await access(installed).then(() => installed, () => undefined);
const browser = await chromium.launch({ executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({viewport:{width:1000,height:720}});
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const base = process.env.GALLERY_URL || 'http://127.0.0.1:5173/';
  const line = '我一直在窗边留着一盏灯。';
  const fixture = await readFile(new URL('../public/assets/unit4/aigc/borges_fjord_library.jpg', import.meta.url));
  let request;
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin === new URL(base).origin) return route.continue();
    if (url.host !== 'image.invalid') return route.abort();
    request = route.request().postDataJSON();
    return route.fulfill({json:{data:[{b64_json:fixture.toString('base64')}]}});
  });
  await page.goto(base+'?debug&view=workshop');
  const interact = async () => {
    await page.locator('#world').focus();
    await page.keyboard.press('e');
  };
  await page.waitForFunction(()=>document.querySelector('#interaction').textContent.includes('留下一句话'));
  await interact();
  const input = page.getByRole('textbox',{name:'留言'});
  await input.fill(line);
  await page.getByText('一顿饭',{exact:true}).click();
  assert.equal(await input.inputValue(),line);
  await page.setViewportSize({width:375,height:780});
  await page.getByText('意象与 Prompt',{exact:true}).click();
  assert.match(await page.getByLabel('可编辑生图 Prompt').inputValue(), /窗边/);
  assert.equal(await page.locator('.aigc-thumb.selected').getAttribute('data-url'),'assets/unit4/aigc/dickinson_called_back.jpg');
  assert(await page.locator('.dialog-content').evaluate(el=>el.scrollWidth===el.clientWidth));
  assert.equal(request,undefined);
  console.log('PASS offline selection, writing prompts, mobile layout');
  await page.locator('.api-hook summary').click();
  await page.getByLabel('API Endpoint').fill('https://image.invalid/generate');
  await page.getByLabel('API Key').fill('dummy-test-key');
  await page.getByRole('button',{name:'调用自定义 API 生图'}).click();
  await page.getByText(/生成成功/).waitFor();
  assert(request.prompt.includes(line));
  await page.setViewportSize({width:1000,height:720});
  await page.locator('.workshop-grid button[type=submit]').click();
  await page.waitForFunction(()=>document.querySelector('#interaction').textContent.includes('我一直在窗边'));
  const saved = await page.evaluate(()=>localStorage.getItem('finite-gallery.notes.v1'));
  assert(!saved.includes('dummy-test-key'));
  assert.match(JSON.parse(saved)[0].image.url,/^data:image\/jpeg;base64,/);
  await interact();
  await page.getByText('把这句话翻到明天').click();
  await page.getByText('今晚，你想为谁留一盏灯？').waitFor();
  await page.goto(base+'?debug&view=first-note');
  await page.waitForFunction(()=>document.querySelector('#interaction').textContent.includes('我一直在窗边'));
  await interact();
  await page.locator('dialog').getByText(line,{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS mocked API, flower focus, tomorrow question and local reload');
} finally {
  await browser.close();
}
