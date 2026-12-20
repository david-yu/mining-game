import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const errors = []
try {
  await server.listen()
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
  page.on('pageerror', (e) => errors.push(e.message))
  // Exercise the same game simulation at a fixed time step without a WebGL render per step.
  await page.route('**/simulation.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<main id="hud"></main>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'simulation.html')
  const result = await page.evaluate(async () => {
    let seed = 17
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const { Game } = await import('/src/game.js')
    const { makeWorld } = await import('/src/world.js')
    const { Scene, PerspectiveCamera } = await import('/node_modules/three/build/three.module.js')
    const scene = new Scene()
    makeWorld(scene)
    const game = new Game(scene, new PerspectiveCamera(54, 1.6, 0.06, 140))
    game.onMenu = () => {}
    const advance = (n) => {
      for (let j = 0; j < n; j++) game.tick(1 / 90)
    }
    advance(900)
    const before = game.mode
    game.jump()
    advance(30)
    const peak = game.pos.y
    advance(70)
    const after = game.pos.y
    game.input.z = -1
    advance(72)
    game.input.z = 0
    const moved = game.pos.z
    advance(2400)
    const defeated = game.mode
    game.reset()
    const travelLog = []
    const log = () =>
      travelLog.push([
        game.pos.x.toFixed(1),
        game.pos.z.toFixed(1),
        game.state.health,
        game.state.orbs,
        game.zone,
        game.path.target?.kind,
        game.state.diamond,
      ])
    const follow = () => {
      for (let i = 0; i < 1400 && game.path.target && game.canPlay; i++) game.tick(1 / 90)
      advance(38)
      log()
    }
    game.blade()
    follow()
    const mined = game.state.diamond
    game.blade()
    const forged = game.state.sword
    for (let i = 0; i < 5 && !game.state.shield; i++) {
      game.findOrb()
      follow()
    }
    const shield = game.state.shield
    advance(133)
    const prevHealth = game.state.health
    game.damage(game.foes[0])
    const blocked = game.state.cooldown > 0 && prevHealth === game.state.health
    game.travel(game.chest)
    follow()
    const treasure = game.state.treasure
    game.travel({ kind: 'exit', point: game.pos.clone().set(6, 0, -7) })
    follow()
    const exited = game.pos.z > -9.9
    const enemy = game.foes.find((e) => e.alive)
    enemy.root.position.copy(game.pos).add(game.pos.clone().set(0, 0, 1.5))
    game.blade(enemy)
    const slashKill = !enemy.alive
    game.reset()
    const record = []
    const step = (n) => {
      advance(n)
      record.push([
        game.mode,
        game.state.wave,
        game.state.kills,
        game.state.health,
        game.state.ammo,
        game.state.dragonHP,
      ])
    }
    for (let i = 0; i < 105 && game.canPlay; i++) {
      const ore = game.select(game.ores, null, true)
      const target = game.state.boss || game.select(game.foes)
      if (ore && (game.state.ammo < (game.state.boss ? 1 : 3) || game.breakTime > 0 || !target))
        game.mine()
      else if (target && game.state.ammo) game.throw()
      step(72)
    }
    return {
      mined,
      forged,
      shield,
      blocked,
      slashKill,
      treasure,
      exited,
      travelLog,
      before,
      peak,
      after,
      moved,
      defeated,
      record,
      mode: game.mode,
    }
  })
  console.log('Session', result.before, result.defeated, result.mode)
  for (const key of ['mined', 'forged', 'shield', 'blocked', 'treasure', 'exited', 'slashKill'])
    assert(result[key], key + JSON.stringify(result.travelLog))
  assert(result.record.some((row) => row[1] === 3 && row[2] === 9 && row[5] > 0))
  assert.equal(result.before, 'ready')
  assert(result.peak > 1.2 && result.after === 0 && result.moved < 3)
  assert.equal(result.defeated, 'lost')
  assert.equal(result.mode, 'win')
  assert.equal(errors.length, 0, errors.join('\n'))
  await page.close()

  const packaged = pathToFileURL('dist/index.html').href
  for (const mobile of [false, true]) {
    const view = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 },
      hasTouch: mobile,
      isMobile: mobile,
    })
    view.on('pageerror', (e) => errors.push(e.message))
    await view.goto(packaged)
    await view.waitForSelector('#mine')
    assert.equal(await view.textContent('#count'), '2')
    if (mobile) await view.tap('#mine')
    else await view.mouse.click(186, 462)
    await view.waitForFunction(() => document.querySelector('#count').textContent === '3')
    if (mobile) await view.tap('#throw')
    else await view.mouse.click(760, 429, { button: 'right' })
    await view.waitForFunction(() => document.querySelector('#score').textContent !== '0/5')
    assert.equal(await view.textContent('#count'), '2')
    if (mobile) await view.tap('#pause')
    else await view.keyboard.press('Escape')
    await view.waitForSelector('#overlay')
    await view.click('#sound')
    assert.equal(await view.textContent('#sound'), 'Sound off')
    await view.click('#retry')
    assert.equal(await view.textContent('#score'), '0/5')
    assert.equal(await view.getAttribute('#health', 'aria-valuenow'), '5')
    if (mobile) assert(await view.isVisible('#move'))
    else {
      await view.keyboard.down('ArrowUp')
      await view.keyboard.down('Shift')
      await view.waitForFunction(
        () => Number(document.querySelector('#stamina').getAttribute('aria-valuenow')) < 96,
      )
      await view.keyboard.up('ArrowUp')
      await view.keyboard.up('Shift')
      await view.keyboard.press('Escape')
      await view.click('#retry')
      await view.mouse.click(625, 477)
      await view.waitForFunction(() => document.querySelector('#orbCount').textContent === '1/5')
      await view.keyboard.press('KeyR')
      await view.waitForSelector('#blade.ready', { timeout: 24000 })
      await view.click('#blade')
      assert.equal(await view.textContent('#bladeName'), 'Slash')
      await view.keyboard.press('Space')
      assert(await view.locator('#blade.flash').count())
    }
    await view.close()
  }
  assert.equal(errors.length, 0, errors.join('\n'))
  console.log('Simulation and desktop / touch checks passed.')
} finally {
  await server.close()
  await browser.close()
}
