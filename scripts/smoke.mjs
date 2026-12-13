import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function openPage(mobile = false) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    hasTouch: mobile,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(pathToFileURL('dist/index.html').href)
  page.setDefaultTimeout(9000)
  return page
}
try {
  const p = await openPage()
  await p.click('#help')
  await p.waitForSelector('#instructions', { state: 'visible' })
  await p.click('#resume')
  await p.click('#sound')
  assert.equal(await p.getAttribute('#sound', 'aria-label'), 'Enable sound')
  await p.click('#sound')
  await p.click('#start')
  await p.keyboard.down('d')
  await p.waitForTimeout(360)
  await p.keyboard.press('Space')
  await p.waitForTimeout(130)
  assert.ok(Number(await p.getAttribute('#kai .meter', 'aria-valuenow')) < 100)
  await p.keyboard.press('Escape')
  await p.waitForSelector('#menu', { state: 'visible' })
  const t = await p.textContent('#clock span')
  await p.waitForTimeout(1100)
  assert.equal(await p.textContent('#clock span'), t)
  await p.click('#resume')
  await p.keyboard.up('d')
  await p.click('#pause')
  await p.click('#restart')
  await p.click('#start')
  for (let i = 1; i <= 2; i++) {
    await p.keyboard.down('a')
    await p.waitForSelector('#result', { state: 'visible' })
    await p.keyboard.up('a')
    assert.equal(await p.locator('#tora .won').count(), i)
    assert.equal(await p.textContent('#start span'), i === 1 ? 'Next round' : 'Rematch')
    await p.click('#start')
  }
  assert.equal(await p.locator('.won').count(), 0)
  assert.equal(await p.textContent('#clock small'), 'Round 1')
  await p.close()
  console.log('Desktop game, sound, help, pause, restart, round progression and rematch passed')
  const phone = await openPage(true)
  await phone.tap('#start')
  await phone.tap('[data-key="ShiftLeft"]')
  await phone.waitForTimeout(200)
  assert.ok(Number(await phone.getAttribute('#kai .meter', 'aria-valuenow')) < 100)
  await phone.tap('#pause')
  await phone.tap('#learn')
  await phone.tap('#resume')
  assert.ok(await phone.locator('#stick').isVisible())
  await phone.close()
  assert.deepEqual(errors, [])
  console.log('Touch input passed without browser errors')
} finally {
  await browser.close()
}
