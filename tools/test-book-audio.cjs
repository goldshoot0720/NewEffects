// Run with Playwright, Chrome and a running site. Check scripts and every individual recording in reading order.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { createHash } = require('node:crypto')
const { chromium } = require('playwright')
const scripts = require('./book-script.cjs')
require('../theater/book-audio.js')
const site = process.argv[2] || 'http://127.0.0.1:18631'
const languages = ['zh-TW', 'en', 'ja', 'yue']
const digest = data => createHash('sha256').update(data).digest('hex').slice(0, 16)

async function verify(page, original, index) {
  const {format, id, lang} = original
  const edition = BookAudio[format][id][lang]
  assert.equal(edition.script, original.hash, 'Narration text changed. Rebuild the affected page.')
  assert.equal(edition.pages.length, original.pages.length)
  const first = site + '/theater.html?version=' + format + '&page=1&lang=' + lang + '#' + id
  const clip = edition.pages[index]
  const lines = original.pages[index].split('\n')
  assert.equal(clip.cues.length, lines.length)
  const times = clip.cues.flat().map(([,time])=>time)
  assert.ok(times.every((t, i) => t >= 0 && t < clip.duration && (!i || t > times[i-1])))
  const name = 'theater/' + id + '/reading/' + format + '/' + lang + '/' + String(index + 1).padStart(2,'0') + '.mp3'
  assert.equal(digest(fs.readFileSync(name)), clip.hash, name)
  const result = page.waitForResponse(r=>new URL(r.url()).pathname === '/' + name, {timeout:15000})
  if (index === 0) await page.goto(first,{waitUntil:'domcontentloaded'})
  else await page.locator('#nextPage').click()
  const response = await result
  assert.ok(response.ok(), name)
  assert.equal(digest(await response.body()), clip.hash, name)
  await page.waitForSelector('#play:enabled',{timeout:8000})
  const info = await page.evaluate(() => {
    const audio = document.querySelector('#audio')
    return {
      title:document.querySelector('#readTitle').textContent,
      blocks:Array.from(document.querySelectorAll('#bookPage :is(.readTitle, .prose p, figcaption, .readEnding)'),
        el=>Array.from(el.querySelectorAll('.readSentence'),s=>s.textContent)),
      lang:document.querySelector('#bookPage').lang,
      options:Array.from(document.querySelector('#language').options, el=>el.value),
      page:Number(new URL(location.href).searchParams.get('page')),
      seconds:audio.duration, position:audio.currentTime, paused:audio.paused,
    }
  })
  assert.equal(info.page, index+1)
  assert.equal(info.blocks.length, clip.cues.length, name + ' timing count')
  info.blocks.forEach((sentences, i) => {
    assert.equal(sentences.length,clip.cues[i].length,name)
    const text = sentences.join('')
    assert.ok(lines[i]===text || lines[i]===text+'。' || lines[i]===text+'.', name+' visible words')
    let offset=0
    sentences.forEach((s,j)=>{
      assert.equal(offset,clip.cues[i][j][0])
      assert.ok(s.trim().length>0,name)
      offset+=s.length
    })
  })
  assert.equal(info.lang, lang)
  assert.equal(info.paused,true)
  assert.equal(info.position,0)
  assert.ok(original.pages[index].startsWith(info.title),name)
  assert.deepEqual(info.options, languages)
  assert.ok(Math.abs(clip.duration-info.seconds)<.1,name+' seconds')
  // Start from a clicked picture (comic) or spoken sentence (novel), not the play button.
  const pictures = page.locator('#bookPage .illustration')
  const target = format === 'comic' ? pictures.last() : page.locator('.prose .readSentence').last()
  const block = format === 'comic' ? await pictures.count() : await page.locator('.prose p').count()
  const expected = clip.cues[block].at(format === 'comic' ? 0 : -1)[1]
  await target.click()
  await page.waitForFunction(t=>{
    const audio=document.querySelector('#audio')
    return !audio.paused && audio.currentTime > t + .05 && audio.currentTime < t + 1
  },expected,{timeout:5000})
  await page.locator('#play').click()
}

;(async()=>{
  const browser = await chromium.launch({channel:'chrome',args:['--mute-audio']})
  try {
    const errors = []
    const context = await browser.newContext()
    context.on('weberror', error=>errors.push(error.error().message))
    for (const lang of languages) {
      const editions = scripts.filter(s=>s.lang===lang)
      const titles = ['exam','engagement','yearbook-talk']
      assert.deepEqual(editions.map(b=>b.format+'/'+b.id),
        ['novel','comic'].flatMap(format => titles.map(title => format+'/'+title)))
      const tabs = await Promise.all(editions.map(()=>context.newPage()))
      const pages = Math.max(...editions.map(b=>b.pages.length))
      for (let i=0; i<pages; i++) {
        let count = 0
        for (const [j,script] of editions.entries()) {
          if (i >= script.pages.length) continue
          await verify(tabs[j],script,i)
          count++
        }
        console.log(lang,'page',i+1,count,'recordings played')
      }
      await Promise.all(tabs.map(t=>t.close()))
    }
    assert.deepEqual(errors,[])
  } finally { await browser.close() }
})().catch(error=>{ console.error(error); process.exitCode=1 })
