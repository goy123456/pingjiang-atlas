// Run with Node and Playwright installed. ATLAS_URL can target a published copy.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

test('四处老照片随步行出现，右栏保留本站实拍，关图回到原处', async () => {
  const browser = await chromium.launch({channel:process.env.ATLAS_BROWSER_CHANNEL || undefined});
  const home = process.env.ATLAS_URL || pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  const stops = [
    {station:'H02', direct:730, tour:730, frame:'huxiangshi-1980s', date:'1980 年代', colour:'huxiangshi-2012.webp'},
    {station:'H04', direct:200, tour:730, frame:'lujia-1950s', date:'1950 年代', colour:'approach-H04.webp'},
    {station:'H06', direct:840, tour:160, frame:'gujia-1990s', date:'1990 年代', colour:'approach-H06.webp'},
    {station:'H08', direct:840, tour:840, frame:'daru-1950s', date:'1950 年代', colour:'approach-H08.webp'}
  ];
  try {
    for(const width of [320,390,1280]){
      const page = await browser.newPage({viewport:{width,height:844},reducedMotion:width===390?'reduce':'no-preference'});
      const dialog = page.locator('#photo-dialog');
      const full = dialog.locator('#dialog-image');
      for(const stop of stops){
        const archive = page.locator('#nearby-history[data-frame="'+stop.frame+'"]:enabled');
        const direct = '#walk-'+stop.station+'/w'+stop.direct;
        await page.goto(new URL(direct,home).href);
        await archive.waitFor({state:'visible'});
        assert.equal(await archive.innerText(),stop.date);
        const right = page.locator('#station-plate[data-picture="scene"] #plate-image');
        await right.evaluate(im=>im.decode());
        assert.ok((await right.getAttribute('src')).endsWith(stop.colour));
        const before = await page.evaluate(()=>eightWalk.state().p);
        await archive.click();
        await dialog.waitFor({state:'visible'});
        await full.evaluate(im=>im.decode());
        assert.equal((await full.getAttribute('src')).split('/').pop(),'archive-'+stop.frame+'.webp');
        assert.equal(await dialog.locator('#dialog-title').innerText(),stop.date);
        assert.equal(await dialog.locator('#dialog-caption').isVisible(),false);
        await dialog.locator('#photo-record summary').click();
        assert.match(await dialog.locator('#dialog-source').getAttribute('href'),/^https:\/\//);
        await page.keyboard.press('Escape');
        await dialog.waitFor({state:'hidden'});
        assert.equal(await page.evaluate(()=>eightWalk.state().p),before);
        assert.equal(new URL(page.url()).hash,direct);
        await page.locator('#plate-expand').click();
        await full.evaluate(im=>im.decode());
        assert.ok((await full.getAttribute('src')).endsWith(stop.colour));
        await page.locator('#close-photo').click();
        await dialog.waitFor({state:'hidden'});
        await page.goto(new URL('#walk-'+stop.station+'/tw'+stop.tour,home).href);
        await archive.waitFor({state:'visible'});
        assert.equal(await page.evaluate(()=>eightWalk.state().tour),true);
      }
      await page.goto(new URL('#walk-H08/tw1000',home).href);
      await page.locator('#nearby-history[data-frame="daru-1950s"]:enabled').waitFor({state:'visible'});
      for(const route of ['w1000','tw0']){
        await page.goto(new URL('#walk-H04/'+route,home).href);
        if(await page.locator('#walk-options').isHidden())await page.locator('#more-walk').click();
        await page.locator('#visit-archive').click();
        await page.locator('#nearby-history[data-frame="lujia-1950s"]:enabled').waitFor({state:'visible'});
        const position=Number(await page.locator('#progress').inputValue());
        assert.ok(route==='w1000'?position<500:position>500);
      }
      if(width===320){
        await page.goto(new URL('#walk-H04/tw441',home).href);
        const date=page.locator('#nearby-history[data-frame="lujia-1950s"]:enabled .archive-date');
        await date.waitFor({state:'visible'});
        const label=await date.boundingBox(),map=await page.locator('#mapbox').boundingBox();
        assert.ok(label.x>=map.x && label.x+label.width<=map.x+map.width,'菉葭巷显影初入画时年代应完整可见');
        for(const [route,key] of [['H04/tw445','lujia'],['H04/tl365','lujia'],['H06/tw0','gujia'],['H08/w750','daru']]){
          await page.goto(new URL('#walk-'+route,home).href);
          await page.locator('#nearby-history[data-frame^="'+key+'-"]:enabled').waitFor({state:'visible'});
          const clearance=await page.evaluate(key=>{
            const map=document.getElementById('map'),w=map.clientWidth,h=map.clientHeight;
            const {camera,foot}=eightWalk.state().view,scale=w/camera.span;
            const contacts=eightWatersideFrames.joins(key).map(([x,y])=>[w/2+(x-camera.x)*scale,h/2+(y-camera.y)*scale]);
            return Math.min(...[foot,...contacts].map(([x,y])=>Math.min(x,y,w-x,h-y)));
          },key);
          assert.ok(clearance>=8,route+' 走近旧照时应同时看到人物及照片与地图的接点');
        }
      }
      await page.goto(new URL('#walk-H02/w0',home).href);
      if(await page.locator('#walk-options').isHidden())await page.locator('#more-walk').click();
      await page.locator('#expose').uncheck();
      await page.locator('#visit-archive').click();
      assert.ok(await page.locator('#expose').isChecked());
      await page.locator('#nearby-history[data-frame="huxiangshi-1980s"]:enabled').waitFor({state:'visible'});
      await page.close();
    }
  } finally {await browser.close();}
});

test('离开显影地点会淡出，沿途彩色实景仍可打开', async () => {
  const browser = await chromium.launch({channel:process.env.ATLAS_BROWSER_CHANNEL || undefined});
  const home = process.env.ATLAS_URL || pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    await page.goto(new URL('#walk-H01/w0',home).href);
    const archive = page.locator('#nearby-history');
    await archive.waitFor({state:'visible'});
    assert.equal(await archive.innerText(),'1927 年刊');
    const slider = page.locator('#progress');
    await slider.focus();
    await page.keyboard.press('End');
    await archive.waitFor({state:'hidden'});
    await page.keyboard.press('Home');
    await page.locator('#nearby-history[data-frame="water-city-1927"]').waitFor({state:'visible'});
    await page.goto(new URL('#walk-H05/w800',home).href);
    await archive.waitFor({state:'hidden'});
    await page.goto(new URL('#walk-H07/tw0',home).href);
    await page.locator('#nearby-history[data-frame="pan-gate-2012"]:enabled').waitFor({state:'visible'});
    await page.goto(new URL('#walk-H07/tw345',home).href);
    await page.locator('#nearby-history[data-frame="sujun-arch-2016"]:enabled').waitFor({state:'visible'});
  } finally {await browser.close();}
});

test('连续步行经过相邻拍摄点时，每次显影都能清楚看满一秒半', async () => {
  const browser = await chromium.launch({channel:process.env.ATLAS_BROWSER_CHANNEL || undefined});
  const home = process.env.ATLAS_URL || pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  async function follow(start,stop,expected){
    const page=await browser.newPage({viewport:{width:390,height:844}});
    try{
      await page.goto(new URL('#walk-'+start,home).href);
      await page.waitForFunction(()=>window.eightWalk?.state().loaded);
      await page.evaluate(()=>{
        const button=document.querySelector('#nearby-history'), date=button.querySelector('.archive-date');
        const ended=[];
        let shot=null;
        function sample(now){
          const frame=button.hidden?'':button.dataset.frame;
          if(shot && frame!==shot.frame){
            if(shot.since!==null)shot.longest=Math.max(shot.longest,now-shot.since);
            ended.push({frame:shot.frame,clear:Math.round(shot.longest)});
            shot=null;
          }
          if(frame && !shot)shot={frame,since:null,longest:0};
          if(shot){
            const readable=!button.disabled && Number(getComputedStyle(date).opacity)>=.7;
            if(readable && shot.since===null)shot.since=now;
            if(!readable && shot.since!==null){
              shot.longest=Math.max(shot.longest,now-shot.since);
              shot.since=null;
            }
          }
          requestAnimationFrame(sample);
        }
        window.endedExposures=ended;
        requestAnimationFrame(sample);
      });
      await page.locator('#play').click();
      await page.waitForFunction(id=>{
        const s=eightWalk.state();
        return s.id===id && s.phase==='walk' && s.p>.97;
      },stop,{timeout:90000});
      const ended=await page.evaluate(()=>window.endedExposures);
      assert.ok(ended.some(e=>e.frame===expected),start+' → '+stop+' '+JSON.stringify(ended));
      const oldPhotos=ended.filter(e=>['huxiangshi-1980s','gujia-1990s'].includes(e.frame));
      if(oldPhotos.length)assert.equal(oldPhotos.length,1,'折返时不应重复显影 '+JSON.stringify(oldPhotos));
      for(const e of ended)assert.ok(e.clear>=1500,start+' '+e.frame+' 清晰可读 '+e.clear+' ms');
    }finally{await page.close();}
  }
  try{
    await Promise.all([
      follow('H01/l740','H03','huxiangshi-1980s'),
      follow('H06/tw0','H07','gujia-1990s'),
      follow('H06/tl720','H07','sujun-arch-2016')
    ]);
  }finally{await browser.close();}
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
      // The rotated modern sheet must cover every corner, even after zooming
      // all the way out, dragging to a limit and resizing the paired view.
      const covered=async()=>assert.ok(await pane('modern').evaluate(async viewport=>{
        await new Promise(requestAnimationFrame);
        const stage=viewport.querySelector('.ec-stage');
        const inv=new DOMMatrix(getComputedStyle(stage).transform).inverse();
        return [0,viewport.clientWidth].every(x=>[0,viewport.clientHeight].every(y=>{
          const pt=inv.transformPoint({x,y});
          return pt.x>=0 && pt.y>=0 && pt.x<=stage.offsetWidth && pt.y<=stage.offsetHeight;
        }));
      }),'今图四角不得露底');
      const minus=map.locator('[data-compare-map="modern"] [data-compare-zoom="out"]');
      for(let i=0;i<12 && await minus.isEnabled();i++){
        await minus.click();
        await covered();
      }
      assert.ok(await minus.isDisabled());
      const whole=()=>page.waitForFunction(()=>{
        const viewport=document.querySelector('[data-compare-map="ancient"] .ec-viewport');
        const image=viewport.querySelector('img').getBoundingClientRect();
        const box=viewport.getBoundingClientRect();
        return image.width>0 && image.left>=box.left-.5 && image.top>=box.top-.5 &&
          image.right<=box.right+.5 && image.bottom<=box.bottom+.5;
      },null,{timeout:4000});
      await whole();
      await map.locator('[aria-label="查看宋图全幅"]').click();
      await whole();
      await pane('modern').press('ArrowRight');
      await covered();
      await page.setViewportSize({width:1650,height:720});
      await whole();
      await covered();
      await page.setViewportSize({width,height:800});
      await map.locator('[data-compare-reset]').click();
      await covered();
      assert.equal(await pane('modern').locator('.ec-pin:visible').count(),8);
      for (let i=1;i<=8;i++) {
        const id='H0'+i;
        await map.locator('[data-compare-pick="'+id+'"]').click();
        assert.equal((await state()).selected,id);
        assert.equal(await page.locator('#reader-body .plate-button img').getAttribute('src'),
          await page.evaluate(id=>eightWalkPictures.scenes[id].src,id));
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
      const previous=await state();
      await page.locator('#reader-body .plate-button').click();
      await page.locator('#photo-dialog[open] #dialog-image').evaluate(img=>img.decode());
      assert.equal(await page.locator('#dialog-image').getAttribute('src'),
        await page.locator('#reader-body .plate-button img').getAttribute('src'));
      await page.locator('#station-archive').click();
      assert.match(await page.locator('#dialog-image').getAttribute('src'),/lujia-1950s/);
      await page.locator('#station-choices [data-photo="scroll"]').click();
      assert.match(await page.locator('#dialog-image').getAttribute('src'),/H04\.jpg$/);
      await page.locator('#dialog-source').click();
      await page.locator('#photo-dialog').waitFor({state:'hidden'});
      assert.deepEqual(await state(),previous);
      await page.locator('#walk-overview').click();
      await page.locator('#mapbox').waitFor({state:'visible'});
      assert.equal(new URL(page.url()).searchParams.get('layout'),'walk');
      await page.locator('#back').click();
      await pane('ancient').waitFor({state:'visible'});
      assert.deepEqual(await state(),previous);
      await page.close();
    }
  } finally { await browser.close(); }
});

test('独立水巷对照可切换两张原图，返回后保留地图和四处旧影', async () => {
  const browser=await chromium.launch({channel:process.env.ATLAS_BROWSER_CHANNEL || undefined});
  const home=process.env.ATLAS_URL || pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  try {
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.goto(home);
    await page.locator('[data-compare-pick="H04"]').click();
    const state=()=>page.locator('.eight-compare').evaluate(el=>el.eightCompare.state());
    const before=await state();
    assert.equal(await page.locator('#old-places a').count(),4);
    await page.locator('.lane-prints').click();
    const dialog=page.locator('#lane-dialog[open]');
    await dialog.waitFor();
    for(const [id,width] of [['lane-left',1024],['lane-right',1821]]){
      assert.equal(await dialog.locator('#'+id).evaluate(async img=>{await img.decode();return img.naturalWidth;}),width);
    }
    assert.equal(new URL(page.url()).searchParams.get('photo'),'waterlane');
    const slider=dialog.locator('#lane-split');
    await slider.press('ArrowRight');
    assert.equal(await slider.inputValue(),'51');
    for(const amount of ['0','100','50']){
      await dialog.locator('[data-split="'+amount+'"]').click();
      assert.equal(await slider.inputValue(),amount);
    }
    await dialog.locator('#close-lane').click();
    await dialog.waitFor({state:'hidden'});
    assert.deepEqual(await state(),before);
  } finally {await browser.close();}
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
      assert.ok(await page.locator('#walk-caption').isHidden());
      assert.ok(await page.locator('.reader-tools').isHidden());
      assert.ok(await page.locator('#walk-options').isHidden());
      assert.equal(await page.locator('#reader-body > *').count(),1);
      assert.ok(await page.locator('#plate-scroll').isHidden());
      await page.locator('#sources summary').click();
      await page.locator('#station-history .eight-history').waitFor({state:'visible'});
      await page.locator('#plate-scroll').click();
      const scan=page.locator('#photo-dialog[open] img');
      await scan.evaluate(el=>el.decode());
      assert.ok((await scan.getAttribute('src')).endsWith('/'+id+'.jpg'));
      await page.locator('#close-photo').click();
      await page.waitForFunction(h=>!document.querySelector('#photo-dialog').open && location.hash===h,hash);
      await page.locator('#sources summary').click();
      await page.waitForFunction(()=>!new URLSearchParams(location.search).has('view'));
    }
  } finally {await browser.close();}
});
