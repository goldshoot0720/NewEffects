// Run against tools/serve-local.py with Playwright and Chrome.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const url = (process.argv[2] || 'http://127.0.0.1:18631') + '/galgame.html'
const titles = ['小企鵝繼母芷萱', '小企鵝媽媽芷萱', '初戀江同學', '另一個女人（印尼籍）']

async function check(page, mobile) {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
  page.setDefaultTimeout(10000)
  const press = selector => mobile ? page.tap(selector) : page.click(selector)
  const checkLayout = async () => {
    const clipped = await page.evaluate(() =>
      [...document.querySelectorAll('#game button, #result, #line, #menu p, #chapter, #theater')]
        .filter(node => {
          const r = node.getBoundingClientRect()
          return r.width && (r.left < -1 || r.top < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1)
        }).map(node => node.id || node.textContent))
    assert.deepEqual(clipped, [])
  }
  await page.goto(url)
  await checkLayout()
  await press('#album')
  assert.equal(await page.locator('#photos button:disabled').count(), 4)
  await press('#dismiss')
  await press('#start')
  await page.waitForFunction(() => [...document.querySelectorAll('audio')].every(e => e.currentTime > 0 && !e.paused && !e.muted && e.volume > 0))
  await press('#audio')
  assert.ok(await page.locator('#music').evaluate(e => e.paused))
  await press('#audio')
  const first = await page.innerText('#line')
  await press('#advance')
  const second = await page.innerText('#line')
  assert.notEqual(first, second)
  await page.reload()
  await checkLayout()
  await press('#resume')
  assert.equal(await page.innerText('#line'), second)
  if (mobile) await press('#back')
  else await page.keyboard.press('ArrowLeft')
  assert.equal(await page.innerText('#line'), first)
  await press('#home')
  let count = 0
  for (const [ending, firstChoice, secondChoice] of [[4,2,2], [3,2,1], [1,1,1], [2,1,2]]) {
    await press('#start')
    const choices = [firstChoice, secondChoice]
    const lines = []
    for (let i = 0; i < 100 && await page.isVisible('#story'); i++) {
      await checkLayout()
      lines.push(await page.innerText('#line'))
      if (await page.isVisible('#choices button')) {
        assert.equal(await page.locator('#choices button').count(), 2)
        const choice = choices.shift()
        assert.ok(choice)
        const path = await page.locator('#choices small').nth(choice - 1).innerText()
        assert.ok(path.includes(ending))
        if (mobile) await press('#choices button:nth-child(' + choice + ')')
        else await page.keyboard.press(String(choice))
      } else if (mobile) await press('#next')
      else await page.keyboard.press('ArrowRight')
    }
    assert.equal(choices.length, 0)
    assert.ok(await page.isVisible('#ending'))
    assert.equal(await page.innerText('#result'), titles[ending - 1])
    const text = lines.join('')
    assert.match(text, /桌肚裡塞.*開場白/)
    if (ending === 1) assert.match(text, /撞翻番薯爐.*兩道水痕.*班表.*退婚吧.*右邊那道水.*紅傘.*蝴蝶結.*入場券.*兩倍的番茄.*裝睡/)
    if (ending === 2) assert.match(text, /扶住了番薯爐.*另一隻手啦！.*兩雙大鞋.*正中爸爸的眼鏡/)
    if (ending === 3) assert.match(text, /粉筆.*黑緞帶.*背帶.*走道.*藍墨水/)
    if (ending === 4) assert.match(text, /甜醬油.*紅筆圈了兩遍.*印尼.*輪子/)
    if (ending === 4 || ending === 1) assert.match(lines.join(''), /回到(了)?印尼/)
    if (ending === 3) {
      assert.match(lines.join(''), /我想到的是初戀.*鋒兄，我喜歡你。.*九班也在同一天、同一地點.*我也喜歡妳。/)
      assert.doesNotMatch(lines.join(''), /另一個人會不會也來|撕掉|撕了下來/)
    }
    await checkLayout()
    await press('#home')
    assert.equal(await page.innerText('#count'), ++count + ' / 4')
    assert.ok(await page.isHidden('#resume'))
  }
  await page.reload()
  await press('#album')
  assert.equal(await page.locator('#photos button:enabled').count(), 4)
  const cover = await page.locator('#photos button:nth-child(4) .photo').evaluate(el => [el.style.backgroundImage, el.style.backgroundPosition])
  assert.match(cover[0], /endings\.webp/)
  assert.equal(cover[1], '0% 0%')
  await press('#photos button:nth-child(4)')
  assert.equal(await page.innerText('#result'), titles[3])
  await press('#rewind')
  assert.match(await page.innerText('#choices'), /江同學/)
  await press('#back')
  assert.ok(await page.isVisible('#next'))
  assert.deepEqual(errors, [])
}

async function voiceTest(page) {
  await page.goto(url)
  await page.click('#start')
  const keys = await page.evaluate(() => {
    const ids = new Set()
    for (const [id, scene] of Object.entries(scenes)) {
      for (const [, , , key] of scene.lines) ids.add(key)
      if (scene.ending) ids.add(id + '-end')
    }
    return [...ids]
  })
  for (let i = 0; i < 132; i++) assert.ok(keys.includes('film-' + i))
  await page.waitForFunction(() => speech.currentTime > .1)
  await page.click('#auto')
  await page.waitForTimeout(1150)
  assert.equal(await page.evaluate(() => clip), 'film-0')
  await page.waitForFunction(() => clip === 'film-1' && speech.currentTime > .1)
  await page.keyboard.press('a')
  assert.equal(await page.getAttribute('#auto','aria-pressed'), 'false')
  await page.click('#voice')
  assert.ok(await page.evaluate(() => speech.paused && !music.paused))
  await page.click('#voice')
  await page.waitForFunction(() => speech.currentTime > .2)
  await page.click('#repeat')
  await page.waitForFunction(() => speech.currentTime > .15 && !speech.paused)
  while (!await page.isVisible('#choices button')) await page.keyboard.press('ArrowRight')
  await page.keyboard.press('a')
  await page.waitForFunction(() => speech.ended)
  await page.waitForTimeout(1250)
  assert.ok(await page.isVisible('#choices button'))
  await page.keyboard.press('2')
  await page.waitForFunction(() => clip === 'decline' && speech.currentTime > 0)
  await page.click('#home')
  assert.deepEqual(await page.evaluate(() => [automatic, speech.paused]), [false,true])
  const bad = await page.evaluate(async keys => {
    const ctx = new OfflineAudioContext(1, 24000, 24000)
    const invalid = []
    async function test() {
      while (keys.length) {
        const key = keys.pop()
        const res = await fetch('galgame/voice/' + key + '.mp3')
        const buf = await ctx.decodeAudioData(await res.arrayBuffer())
        if (!res.ok || buf.duration < .25 || !buf.getChannelData(0).some(v => Math.abs(v) > .025)) invalid.push(key)
      }
    }
    await Promise.all(Array.from({length: 5}, test))
    return invalid
  }, keys)
  assert.deepEqual(bad, [])
  console.log(keys.length, 'voice clips decoded, default music, replay, auto and stop at choice OK')
}

async function journalTest(page) {
  await page.goto(url)
  await page.click('#start')
  assert.ok(await page.isHidden('#notebook'))
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('a')
  await page.keyboard.press('m')
  await page.waitForSelector('#journal[open]')
  assert.equal(await page.innerText('#folio'), '1 / 1')
  assert.equal(await page.innerText('#memoryTitle'), '桌肚裡的傘')
  assert.ok(await page.isDisabled('#later'))
  assert.match(await page.getAttribute('#source','href'), /page=1#engagement$/)
  await page.click('#listen')
  await page.waitForFunction(() => journalAudio.currentTime > .15 && speech.paused && clip === 'umbrella')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !journal.open && journalAudio.paused && !speech.paused && automatic)
  await page.keyboard.press('a')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.click('#notebook')
  assert.equal(await page.innerText('#folio'), '2 / 2')
  await page.keyboard.press('ArrowLeft')
  await page.click('#returnHere')
  assert.equal(await page.evaluate(() => clip), 'umbrella')
  // Before the notebook, reunion line 6 was Feng's reaction. New memories
  // may shift its index but should never replace it in an old save.
  await page.evaluate(() => localStorage.setItem(storageKey, JSON.stringify({current:{id:'reunion',index:6},unlocked:[3]})))
  await page.reload()
  await page.click('#resume')
  assert.equal(await page.evaluate(() => clip), 'film-6')
  assert.equal(await page.locator('#choices button').count(), 2)
  await page.evaluate(() => read('step', scenes.step.lines.length - 1))
  await page.reload()
  await page.click('#resume')
  assert.equal(await page.evaluate(() => clip), 'film-64')
  assert.deepEqual(await page.evaluate(() => [...unlocked]), [3])
  for (const id of ['ratih','step']) {
    await page.evaluate(id => read(id, scenes[id].lines.findIndex(line => line[3] === 'wheels')), id)
    await page.click('#notebook')
    await page.click('#returnHere')
    assert.equal(await page.evaluate(() => current.id), id)
  }
  console.log('Notebook, voice pause and resume, shared scene and save migration OK')
}

async function main() {
  const browser = await chromium.launch({channel: 'chrome', args: ['--mute-audio']})
  try {
    const player = await browser.newPage()
    await voiceTest(player)
    await player.close()
    const journal = await browser.newPage()
    await journalTest(journal)
    await journal.close()
    for (const [width, height] of [[1280,720], [320,568], [390,844], [844,390]]) {
      const mobile = width < 1000
      const page = await browser.newPage({viewport: {width, height}, isMobile: mobile, hasTouch: mobile})
      await check(page, mobile)
      console.log(width, height, 'OK 4 → 3 → 1 → 2, save, gallery, rewind, music')
      await page.close()
    }
  } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
