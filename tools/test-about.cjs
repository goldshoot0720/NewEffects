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
  assert.equal(await page.locator('[data-trailer]').count(),6);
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
    assert.ok(Math.abs(seconds-(key.endsWith('dvd')?30:90))<.05,key+' length '+seconds);
    assert.ok(new URL(url).pathname.endsWith('/'+key+'.webm'));
    assert.equal(portrait,key==='mobile');
    assert.equal(new URL(page.url()).hash,'#'+key);
    assert.equal(await page.locator('a[download]:visible').last().evaluate(el=>el.href),url);
    console.log(key, seconds);
  }
  for(const key of ['web','mobile','desktop']) {
    await page.locator('[data-film="'+key+'"]').click();
    await duration(key,'film');
    // The same opening stage must be present inside the video and on its cover.
    const difference=await page.locator('#film').evaluate(async video=>{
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
      assert.ok(await page.locator('#film').evaluate(el=>el.paused));
      await page.keyboard.press('Escape');
      await page.locator('dialog[open]').waitFor({state:'detached'});
      assert.ok(await page.locator('#trailer').evaluate(el=>el.paused));
    }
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
