// Run with Node and Playwright installed. ATLAS_URL can target a published copy.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

test('人物走近桥位会出现旧照，离开会淡出，关图可回到原处', async () => {
  const browser = await chromium.launch({channel:process.env.ATLAS_BROWSER_CHANNEL || undefined});
  const home = process.env.ATLAS_URL || pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    await page.goto(new URL('#walk-H01/w0',home).href);
    await page.waitForFunction(()=>window.eightWalk?.state().loaded);
    const archive = page.locator('#nearby-history');
    await archive.waitFor({state:'visible'});
    assert.equal(await archive.innerText(),'1927 年刊');
    const slider = page.locator('input[type=range]').first();
    await slider.focus();
    await page.keyboard.press('End');
    await archive.waitFor({state:'hidden'});
    await page.goto(new URL('#walk-H08/w1000',home).href);
    await page.locator('#nearby-history[data-frame="guanqian-street-1927"]').waitFor({state:'visible'});
    assert.equal(await archive.innerText(),'1927 年刊');
    assert.match(await page.locator('#walk-caption').innerText(),/观前街/);
    assert.ok(await page.locator('#plate-image').isVisible());
    const before = await page.evaluate(()=>eightWalk.state().p);
    await archive.click();
    await page.locator('#photo-dialog[open] #dialog-image').evaluate(img=>img.decode());
    assert.equal(await page.locator('#dialog-title').innerText(),'1927 年刊');
    assert.equal(await page.locator('#dialog-caption').isVisible(),false);
    await page.locator('#photo-record summary').click();
    assert.ok(await page.locator('#dialog-source').isVisible());
    await page.keyboard.press('Escape');
    await page.locator('#photo-dialog').waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>eightWalk.state().p),before);
    await page.goto(new URL('#walk-H01/w1000',home).href);
    await slider.focus();
    await page.keyboard.press('Home');
    await page.waitForFunction(()=>document.querySelector('#nearby-history').dataset.frame==='water-city-1927');
    await page.goto(new URL('#walk-H05/w800',home).href);
    await archive.waitFor({state:'hidden'});
    await page.goto(new URL('#walk-H02/w730',home).href);
    await page.locator('#nearby-history[data-frame="huxiangshi-2012"]').waitFor({state:'visible'});
    assert.equal(await archive.innerText(),'2012 年');
    await archive.click();
    const full=page.locator('#photo-dialog[open] #dialog-image');
    assert.ok((await full.getAttribute('src')).endsWith('huxiangshi-2012.webp'));
    await full.evaluate(img=>img.decode());
    await page.locator('#close-photo').click();
    assert.equal(await slider.inputValue(),'730');
    await page.goto(new URL('#walk-H07/tw0',home).href);
    await page.locator('#nearby-history[data-frame="pan-gate-2012"]:enabled').waitFor({state:'visible'});
    await page.goto(new URL('#walk-H07/tw345',home).href);
    await page.locator('#nearby-history[data-frame="sujun-arch-2016"]:enabled').waitFor({state:'visible'});
  } finally {await browser.close();}
});

test('八桥全览保留古左今右、双向拖动和八桥定位', async () => {
  const browser = await chromium.launch({channel:process.env.ATLAS_BROWSER_CHANNEL || undefined});
  const home = process.env.ATLAS_URL || pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  try {
    for (const width of [390,1280]) {
      const page = await browser.newPage({viewport:{width,height:800}});
      await page.goto(home);
      const map = page.locator('#compare-map');
      const pane = side => map.locator('[data-compare-map="'+side+'"] .ec-viewport');
      const state = () => page.locator('.eight-compare').evaluate(el=>el.eightCompare.state());
      await pane('ancient').waitFor({state:'visible'});
      const [old,now] = await Promise.all(['ancient','modern'].map(side=>pane(side).boundingBox()));
      assert.ok(old && now && old.x+old.width<=now.x+1 && Math.abs(old.y-now.y)<5);
      assert.ok((await state()).linked);
      for (let i=1;i<=8;i++) {
        const id='H0'+i;
        await map.locator('[data-compare-pick="'+id+'"]').click();
        assert.equal((await state()).selected,id);
      }
      await map.locator('[data-compare-pick="H04"]').click();
      for(const side of ['ancient','modern']){
        const before=await state();
        const bounds=await pane(side).boundingBox();
        const x=bounds.x+bounds.width*.28,y=bounds.y+bounds.height*.70;
        await page.mouse.move(x,y);await page.mouse.down();
        await page.mouse.move(x+21,y-27,{steps:6});await page.mouse.up();
        await page.waitForFunction(({centers})=>{
          const next=document.querySelector('.eight-compare').eightCompare.state();
          return ['ancient','modern'].every((key,i)=>Math.hypot(next[key].center[0]-centers[i][0],next[key].center[1]-centers[i][1])>.1);
        },{centers:[before.ancient.center,before.modern.center]});
      }
      await page.close();
    }
  } finally { await browser.close(); }
});

test('逐站步行显示本站实拍并可返回同一进度', async () => {
  const browser = await chromium.launch({channel:process.env.ATLAS_BROWSER_CHANNEL || undefined});
  const home = process.env.ATLAS_URL || pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    for (let n=1;n<=8;n++) {
      const id='H0'+n, hash='#walk-'+id+'/w1000';
      await page.goto(new URL(hash,home).href);
      const plate = page.locator('#station-plate[data-station="'+id+'"][data-picture="scene"]');
      await plate.waitFor({state:'visible'});
      const image=plate.locator('img');
      await image.evaluate(el=>el.decode());
      const rect=await image.boundingBox();
      assert.ok(rect && rect.y>=0 && rect.y+rect.height<=844);
      await plate.locator('#plate-scroll').click();
      const scan=page.locator('#photo-dialog[open] img');
      await scan.evaluate(el=>el.decode());
      assert.ok((await scan.getAttribute('src')).endsWith('/'+id+'.jpg'));
      await page.locator('#close-photo').click();
      await page.waitForFunction(h=>!document.querySelector('#photo-dialog').open && location.hash===h,hash);
    }
  } finally {await browser.close();}
});
