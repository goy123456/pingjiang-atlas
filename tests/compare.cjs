// Run with Node and Playwright installed. ATLAS_URL can target a published copy.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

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
