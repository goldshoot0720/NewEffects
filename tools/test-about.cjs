// Run against tools/serve-local.py with Chrome and playwright installed.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = (process.argv[2] || 'http://127.0.0.1:18631') + '/about.html';

async function check(page) {
  const errors = [];
  page.on('pageerror', error=>errors.push(error.message));
  page.on('response', r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())});
  await page.goto(base);
  assert.deepEqual(await page.locator('.reels time').allTextContents(),['1:30','1:30','1:30']);
  assert.equal(await page.locator('[data-trailer]').count(),8);
  assert.equal(await page.locator('.poster').count(),2);
  const stats = require('../about-stats.json');
  await page.waitForSelector('#total:not(:empty)');
  assert.ok((await page.innerText('#catalog')).includes(stats.tracks+' 首'));
  assert.equal(await page.innerText('#total'), stats.code.toLocaleString('zh-TW'));
  assert.equal(await page.locator('.score').getAttribute('href'),'pv.html?track=169');
  assert.match(await page.innerText('.score'),/未完成婚姻論 · Dannie May/);
  async function duration(key,id) {
    await page.waitForFunction(id=>{
      const video=document.getElementById(id);
      return video.currentTime>.02 && !video.paused && video.readyState>=2;
    },id,{timeout:15000});
    const [seconds,url,portrait] = await page.locator('#'+id).evaluate(el=>[el.duration,el.currentSrc,el.videoHeight>el.videoWidth]);
    const expected = id==='film' ? 90 : {cinema:60,tv:30,dvd:15,promo:30,walkthrough:1340}[key.split('-')[1]];
    assert.ok(Math.abs(seconds-expected)<.05,key+' length '+seconds);
    if (id==='trailer') {
      const time=page.locator('[data-trailer="'+key+'"] time');
      assert.equal(await time.getAttribute('datetime'),'PT'+expected+'S');
      assert.equal(await time.textContent(),Math.floor(expected/60)+':'+String(expected%60).padStart(2,'0'));
    }
    assert.ok(new URL(url).pathname.endsWith('/'+key+'.webm'));
    assert.equal(portrait,key==='mobile');
    assert.equal(new URL(page.url()).hash,'#'+key);
    assert.equal(await page.locator('a[download]:visible').last().evaluate(el=>el.href),url);
    console.log(key, seconds);
  }
  async function checkOpening(key, id) {
    const difference=await page.locator('#'+id).evaluate(async video=>{
      video.pause();
      const poster = new Image();
      poster.src = video.poster;
      await poster.decode();
      if(video.currentTime>0) {
        const done = new Promise(resolve=>video.addEventListener('seeked',resolve,{once:true}));
        video.currentTime=0;
        await done;
      }
      const canvas=document.createElement('canvas');
      canvas.width=96;
      canvas.height=54;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.imageSmoothingQuality='high';
      const pixels=image=>{
        ctx.drawImage(image,0,0,96,54);
        return ctx.getImageData(0,0,96,54).data;
      };
      const a=pixels(video), b=pixels(poster);
      await video.play();
      return a.reduce((sum,x,i)=>sum+Math.abs(x-b[i]),0)/a.length;
    });
    assert.ok(difference<8,key+' opening differs from poster by '+difference);
  }
  for(const key of ['web','mobile','desktop']) {
    await page.locator('[data-film="'+key+'"]').click();
    await duration(key,'film');
    await checkOpening(key,'film');
  }
  for (const id of ['exam','engagement']) {
    const card=page.locator('#'+id);
    assert.match(await card.innerText(),id==='exam'?/333/:/520/);
    await card.locator('.poster').click();
    await page.waitForFunction(()=>document.querySelector('dialog[open] img')?.naturalWidth>0);
    await page.keyboard.press('Escape');
    for (const mode of ['cinema','tv','dvd']) {
      const key=id+'-'+mode;
      await page.locator('[data-trailer="'+key+'"]').click();
      await duration(key,'trailer');
      if (mode!=='dvd') await checkOpening(key,'trailer');
      if (mode==='cinema') {
        // The label is part of the image, including the downloaded video.
        const proof=await page.locator('#trailer').evaluate(async (video,id)=>{
          const art=document.querySelector('#'+id+' .poster img');
          await art.decode();
          const canvas=document.createElement('canvas');
          const ctx=canvas.getContext('2d',{willReadFrequently:true});
          ctx.drawImage(video,110,15,140,55,0,0,140,55);
          const pixels=ctx.getImageData(0,0,140,55).data;
          const marked=pixels.filter((value,i)=>i%4===0 && value>180).length>300;
          ctx.drawImage(video,400,0,480,720,0,0,48,72);
          const center=ctx.getImageData(0,0,48,72).data;
          ctx.drawImage(art,0,0,48,72);
          const original=ctx.getImageData(0,0,48,72).data;
          return {marked, error:center.reduce((sum,x,i)=>sum+Math.abs(x-original[i]),0)/center.length};
        },id);
        assert.ok(proof.marked,key+' missing movie label in the top matte');
        assert.ok(proof.error<20,key+' differs from the movie poster by '+proof.error);
      }
      assert.ok(await page.locator('#film').evaluate(el=>el.paused));
      await page.keyboard.press('Escape');
      await page.locator('dialog[open]').waitFor({state:'detached'});
      assert.ok(await page.locator('#trailer').evaluate(el=>el.paused));
    }
  }
  assert.equal(await page.locator('#adventure .watch').getAttribute('href'),'galgame.html');
  for (const key of ['galgame-promo','galgame-walkthrough']) {
    await page.locator('[data-trailer="'+key+'"]').click();
    await duration(key,'trailer');
    await checkOpening(key,'trailer');
    assert.equal(await page.locator('#routes').isVisible(),key==='galgame-walkthrough');
    if (key==='galgame-walkthrough') {
      const buttons=page.locator('#routes button');
      assert.deepEqual(await buttons.locator('span').allTextContents(),['結局 4 0:00', '結局 3 3:08', '結局 1 7:51', '結局 2 15:00']);
      assert.deepEqual(await buttons.locator('small').allTextContents(),['婉拒芷萱 → 去咖啡館', '婉拒芷萱 → 去九班', '選擇芷萱 → 守七年之約', '選擇芷萱 → 轉動戒指']);
      for (const [i,t] of [0, 188, 471, 900].entries()) {
        await buttons.nth(i).click();
        await page.waitForFunction(t=>{
          const v=document.querySelector('#trailer');
          return !v.seeking && !v.paused && v.currentTime>=t && v.currentTime<t+3;
        },t,{timeout:10000});
      }
    }
    await page.keyboard.press('Escape');
    await page.locator('dialog[open]').waitFor({state:'detached'});
  }
  for (const width of [1440,1180,1024,821,768,480,390,320]) {
    await page.setViewportSize({width,height:800});
    const over=await page.evaluate(()=>[...document.querySelectorAll('main, main article, main button, main p, main h3')].filter(el=>el.scrollWidth>el.clientWidth+2 || el.getBoundingClientRect().right>innerWidth+1).map(el=>el.outerHTML.slice(0,72)));
    assert.deepEqual(over,[],width+'px overflow '+over.join());
  }
  await page.goto(base+'#engagement-tv');
  await page.locator('#trailer').waitFor({state:'visible'});
  assert.ok(await page.locator('#trailer').evaluate(el=>el.paused && el.src.includes('engagement-tv.webm')));
  await page.locator('dialog[open] button[aria-label="關閉"]').click();
  assert.deepEqual(errors,[]);
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
  try {await check(await browser.newPage());} finally {await browser.close();}
})();
