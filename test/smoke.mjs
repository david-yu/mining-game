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
    const build = game.build
    game.mineIron()
    advance(55)
    build.open()
    build.choose('tower')
    build.place()
    const needsIron = game.state.iron === 5 && build.pieces.length === 0
    game.mineIron()
    advance(55)
    build.open()
    const canBuild = build.mode === 'tower' && !build.preview?.error && game.state.iron === 10
    build.place()
    const tower = build.pieces[0]
    const paid = game.state.iron === 0 && tower?.kind === 'tower'
    build.climb()
    advance(260)
    const onRoof = game.pos.y === 4 && build.towerAt(game.pos) === tower
    game.travel(tower)
    advance(150)
    const inside = game.pos.y === 0 && !!build.protected(game.pos)
    const hp = game.state.health
    let entered = false
    for (const wave of [1, 2, 3]) {
      game.state.wave = wave
      game.spawnWave()
      // Put one rockling directly in front of the open doorway.
      game.foes[0].root.position.copy(tower.root.position)
      game.foes[0].root.position.z += 2.7
      for (let tick = 0; tick < 900; tick++) {
        advance(1)
        entered ||= game.foes.some((e) => e.alive && !!build.towerAt(e.root.position))
      }
      game.damage(game.foes[0])
    }
    const safe = !entered && game.state.health === hp && game.mode === 'playing'
    game.reset()
    const cleared = build.pieces.length === 0 && game.state.iron === 0
    game.mineIron()
    advance(55)
    build.open()
    const base = build.preview.pos
    build.place()
    const above = base.clone()
    above.y++
    build.show(above)
    build.place()
    const stacked = build.pieces.length === 2 && game.state.iron === 3
    build.choose('remove')
    for (const piece of build.pieces.slice().reverse()) build.remove(piece)
    const refunded = game.state.iron === 5 && build.pieces.length === 0
    const construction = { needsIron, canBuild, paid, onRoof, inside, safe, cleared, stacked, refunded }
    game.reset()
    build.open()
    build.choose('house')
    build.place()
    construction.needsWood = build.pieces.length === 0
    game.chopTree()
    const pine = game.path.target
    follow()
    construction.chopped = game.state.wood === 10 && !pine.root.visible && game.state.iron === 0
    build.open()
    build.choose('plank')
    build.place()
    construction.plank = build.pieces.length === 1 && game.state.wood === 9
    build.remove(build.pieces[0])
    build.choose('house')
    build.place()
    construction.housePaid = build.pieces[0]?.kind === 'house' && game.state.wood === 0
    game.travel(build.pieces[0])
    follow()
    construction.sheltered = !!build.protected(game.pos)
    build.enter()
    follow()
    construction.left = !build.shelterAt(game.pos)
    build.open()
    build.remove(build.pieces[0])
    construction.woodRefund = game.state.wood === 10 && build.pieces.length === 0
    game.reset()
    construction.regrown = pine.root.visible && game.state.wood === 0
    const depths = {}
    game.state.sword = true
    game.state.shield = true
    game.startBoss()
    game.hitDragon(game.state.dragonHP)
    advance(170)
    depths.shaft = game.descent > 0
    advance(230)
    depths.arrived = game.state.underworld && game.pos.z < -51 && game.state.sword && game.state.shield
    depths.guardians = game.foes.length === 7 && new Set(game.foes.map((e) => e.species)).size === 3
    const spirit = game.foes.find((e) => e.species === 'Rift wraith')
    const prior = spirit.root.position.clone()
    spirit.blink = spirit.delay = 0
    advance(1)
    depths.teleported = spirit.root.position.distanceTo(prior) > 2
    const boar = game.foes.find((e) => e.species === 'Ember boar')
    game.hitRockling(boar, 1)
    depths.armor = boar.alive && boar.hp === 1
    game.state.shield = false
    game.state.health = 1
    game.damage(boar)
    depths.loss = game.mode === 'lost'
    game.startUnderworld()
    depths.retry = game.state.health === 5 && game.state.kills === 0 && boar.hp === 2 && game.state.sword
    game.reset()
    depths.restart =
      !game.state.underworld &&
      game.foes === game.valleyFoes &&
      game.depthFoes.every((e) => !e.root.visible)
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
    depths.cleared = game.state.underworld && game.state.kills === 7
    return {
      depths,
      construction,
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
  for (const [key, value] of Object.entries(result.construction))
    assert(value, key + JSON.stringify(result.construction))
  for (const [key, value] of Object.entries(result.depths))
    assert(value, key + JSON.stringify(result.depths))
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
    await view.addInitScript(() => {
      // Check the signal after the effects and music gains. A loop can be
      // scheduled successfully while the browser is still suppressing audio.
      const connect = AudioNode.prototype.connect
      const outputs = []
      AudioNode.prototype.connect = function (node, ...args) {
        if (node === this.context.destination) {
          const meter = this.context.createAnalyser()
          meter.fftSize = 16384
          connect.call(this, meter)
          outputs.push(meter)
        }
        return connect.call(this, node, ...args)
      }
      const samples = new Float32Array(16384)
      window.audible = (index) => {
        const meter = outputs[index]
        if (meter?.context.state !== 'running') return false
        meter.getFloatTimeDomainData(samples)
        return samples.some((sample) => Math.abs(sample) > 0.01)
      }
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.loop && this.buffer?.duration > 50) window.theme = this
        return start.apply(this, args)
      }
    })
    await view.goto(packaged)
    await view.waitForSelector('#mine')
    assert(await view.isVisible('#audioStart'))
    if (mobile) await view.tap('#audioStart')
    else await view.keyboard.press('KeyM')
    await view.waitForFunction(() => window.audible(1))
    assert(await view.isHidden('#audioStart'))
    await view.evaluate(() => window.theme.context.suspend())
    await view.waitForSelector('#audioStart')
    assert.equal(await view.textContent('#count'), '2')
    if (mobile) await view.tap('#mine')
    else await view.mouse.click(186, 462)
    await view.waitForFunction(() => document.querySelector('#count').textContent === '3')
    await view.waitForFunction(() => window.audible(1))
    await view.waitForFunction(() => window.theme?.playbackRate.value === 1)
    if (mobile) await view.tap('#throw')
    else await view.mouse.click(760, 429, { button: 'right' })
    await view.waitForFunction(() => document.querySelector('#score').textContent !== '0/5')
    assert.equal(await view.textContent('#count'), '2')
    if (mobile) await view.tap('#pause')
    else await view.keyboard.press('Escape')
    await view.waitForSelector('#overlay')
    await view.waitForFunction(() => window.theme.playbackRate.value === 0)
    await view.click('#music')
    assert.equal(await view.textContent('#music'), 'Music off')
    await view.click('#sound')
    assert.equal(await view.textContent('#sound'), 'Sound off')
    await view.waitForFunction(() => !window.audible(0) && !window.audible(1))
    await view.click('#testSound')
    await view.waitForFunction(() => window.audible(0))
    assert.equal(await view.textContent('#sound'), 'Sound on')
    assert.equal(await view.textContent('#music'), 'Music off')
    await view.click('#sound')
    await view.click('#retry')
    await view.keyboard.press('KeyM')
    await view.waitForFunction(() => window.theme.playbackRate.value === 1)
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
    if (mobile) await view.tap('#pause')
    else await view.keyboard.press('Escape')
    await view.click('#retry')
    if (mobile) {
      for (const count of ['5', '10']) {
        await view.tap('#build')
        await view.tap('#iron')
        await view.waitForFunction((n) => document.querySelector('#ironCount').textContent === n, count)
        await view.waitForTimeout(650)
      }
      await view.tap('#build')
      await view.tap('[data-piece="tower"]')
      await view.tap('#place')
      await view.tap('#climb')
    } else {
      await view.keyboard.down('KeyI')
      await view.waitForFunction(() => Number(document.querySelector('#ironCount').textContent) >= 10)
      await view.keyboard.up('KeyI')
      await view.keyboard.press('KeyB')
      await view.keyboard.press('Enter')
      await view.keyboard.press('KeyC')
    }
    await view.waitForFunction(() => document.querySelector('#climbText').textContent === 'Descend')
    await view.click('#climb')
    await view.waitForFunction(() => document.querySelector('#climbText').textContent === 'Climb')
    await view.click('#pause')
    await view.click('#retry')
    if (mobile) {
      await view.tap('#build')
      await view.tap('#chop')
    } else await view.mouse.click(270, 295)
    await view.waitForFunction(() => document.querySelector('#woodCount').textContent === '10', null, {
      timeout: 14000,
    })
    await view.click('#build')
    await view.waitForSelector('[data-piece="house"].chosen')
    await view.click('#place')
    assert.equal(await view.textContent('#woodCount'), '0')
    await view.click('#climb')
    await view.waitForFunction(() => document.querySelector('#climbText').textContent === 'Leave')
    console.log(mobile ? 'Touch' : 'Desktop', 'controls, MIDI playback, tower and house checks passed.')
    await view.close()
  }
  assert.equal(errors.length, 0, errors.join('\n'))
  console.log('Simulation and desktop / touch checks passed.')
} finally {
  await server.close()
  await browser.close()
}
