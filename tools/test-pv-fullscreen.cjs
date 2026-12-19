// Run with tools/serve-local.py, Playwright and Chrome.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const base = process.argv[2] || 'http://127.0.0.1:18631'

async function test(browser, characters) {
  const page = await browser.newPage()
  page.setDefaultTimeout(15000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(base + '/pv.html?track=300' + (characters ? '&mode=characters' : ''), { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('#play:enabled')
  const counts = () => page.evaluate(() => ['#tracks .track', '#category option', '#queueCategory option'].map(q => document.querySelectorAll(q).length))
  const initialCounts = await counts()
  await page.locator('#volume').fill('37')
  await page.selectOption('#speed', '1.5')
  await page.click('#autoNext')
  await page.click('#play')
  await page.click('#full')
  await page.waitForFunction(() => document.fullscreenElement === document.querySelector('.deck'))

  async function checkTrack(number) {
    await page.waitForFunction(n => document.querySelector('#songText')?.textContent.startsWith(n)
      && document.querySelector('#play')?.getAttribute('aria-pressed') === 'true'
      && document.querySelector('#time')?.textContent === '0:01', String(number))
    assert.ok(await page.evaluate(() => document.fullscreenElement === document.querySelector('.deck')), 'fullscreen on track ' + number)
    const query = new URL(page.url()).searchParams
    assert.equal(query.get('track'), String(number))
    assert.equal(query.get('mode'), characters ? 'characters' : null)
    assert.equal(await page.inputValue('#speed'), '1.5')
    assert.equal(await page.inputValue('#volume'), '37')
    assert.equal(await page.textContent('#tracks [aria-current] .num'), String(number))
    assert.deepEqual(await counts(), initialCounts)
  }
  for (const number of [301, 302]) {
    // Let the real Web Audio source finish. The end can also be detected by the frame loop.
    await page.locator('#seek').fill('997')
    await checkTrack(number)
  }
  await page.click('#nextSong')
  await checkTrack(303)
  // Skip again before the intermediate track has finished loading.
  await page.evaluate(() => {
    document.querySelector('#prevSong').click()
    document.querySelector('#prevSong').click()
  })
  await checkTrack(301)
  await page.locator('#seek').fill('1000')
  await checkTrack(302)
  await page.click('#autoNext')
  assert.equal(await page.getAttribute('#autoNext', 'aria-pressed'), 'false')
  await page.locator('#seek').fill('1000')
  await page.waitForSelector('#play[aria-pressed="false"]')
  assert.equal(new URL(page.url()).searchParams.get('track'), '302')
  await page.click('#full')
  await page.waitForFunction(() => !document.fullscreenElement)
  assert.deepEqual(errors, [])
  await page.close()
  console.log('OK: fullscreen autoplay, manual next and exit in ' + (characters ? 'character PV' : 'lyric PV'))
}

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] })
  try {
    await test(browser, false)
    await test(browser, true)
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
