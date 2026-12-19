// Capture the site itself for the three device demonstrations, with no audio playing.
const { chromium } = require('playwright');
const { tmp, fps } = require('./promo-video.cjs');
const site = process.argv[2] || 'http://127.0.0.1:18631';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
  try {
    for(const [device,width,height] of [['web',1440,900],['desktop',1420,830],['mobile',390,844]]){
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:device==='mobile'?2:1});
      for(const [id,route] of [['pv','pv.html?track=169'],['music','theater.html?version=art#duet'],['story','theater.html?version=art#exam']]){
        await page.goto(site+'/'+route,{waitUntil:'load'});
        if(id==='pv') {
          await page.locator('#msg').waitFor({state:'hidden'});
          await page.locator('#songText:not(:empty)').waitFor();
        }else{
          await page.locator('#playlist [aria-current]').first().waitFor();
        }
        await page.evaluate(()=>document.fonts.ready);
        await page.waitForTimeout(850);
        if (id==='pv') {
          const selected=await page.locator('#songText').innerText();
          if (!selected.includes('未完成婚姻論')) throw Error('Unexpected PV: '+selected);
          if (device==='web') {
            await page.waitForFunction(()=>window.PV?.ready);
            // Export the actual stage performance while the player is in its cover view.
            for (let frame=0;frame<Math.ceil(3.58*fps);frame++) {
              const data = await page.locator('#pv').evaluate((canvas,t)=>{
                window.PV.render(t);
                const scaled=document.createElement('canvas');
                scaled.width=1280; scaled.height=720;
                scaled.getContext('2d').drawImage(canvas,0,0,1280,720);
                return scaled.toDataURL('image/jpeg',.96);
              },frame/fps);
              require('node:fs').writeFileSync(tmp+'/stage-169-'+frame+'.jpg',Buffer.from(data.split(',')[1],'base64'));
            }
            await page.evaluate(()=>window.PV.render(2.2));
          }
        }
        await page.screenshot({path:tmp+'/'+device+'-'+id+'.png'});
      }
      await page.close();
    }
  }finally{await browser.close();}
})();
