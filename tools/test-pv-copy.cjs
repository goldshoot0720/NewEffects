// Run with tools/serve-local.py, Playwright and Chrome.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const base = process.argv[2] || 'http://127.0.0.1:18631'

async function test(browser) {
  const page = await browser.newPage({ permissions: ['clipboard-read', 'clipboard-write'] })
  page.setDefaultTimeout(5000)
  await page.goto(base + '/pv.html?track=174', { waitUntil: 'domcontentloaded' })
  const copy = page.getByRole('button', { name: '複製歌名' })
  await copy.press('Enter')
  await page.getByRole('status').filter({ hasText: '已複製歌名' }).waitFor()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), '未完成婚姻論')

  const phone = await browser.newPage({
    permissions: ['clipboard-read', 'clipboard-write'],
    hasTouch: true, isMobile: true, viewport: { width: 320, height: 640 },
  })
  await phone.goto(base + '/pv.html?track=47&mode=characters', { waitUntil: 'domcontentloaded' })
  const touchCopy = phone.getByRole('button', { name: '複製歌名' })
  await touchCopy.tap()
  assert.equal(await phone.evaluate(() => navigator.clipboard.readText()), '最瞎結婚理由')
  const button = await touchCopy.boundingBox()
  const title = await phone.locator('#category').boundingBox()
  assert.ok(button.x >= title.x + title.width && button.y < title.y + title.height && button.y + button.height > title.y)
  assert.ok(button.width >= 44 && button.height >= 44 && button.x + button.width <= 320)

  await page.bringToFront()
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw new DOMException('Denied', 'NotAllowedError') }
  })
  await copy.click()
  const dialog = page.getByRole('dialog')
  const field = dialog.getByRole('textbox')
  assert.equal(await field.evaluate(el => el.value.slice(el.selectionStart, el.selectionEnd)), '未完成婚姻論')
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(await copy.evaluate(el => document.activeElement === el), true)
  console.log('OK: copy title in lyrics and character modes, keyboard, touch and denied clipboard access')
}

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] })
  try { await test(browser) } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
