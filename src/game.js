import { depthSpawns, depthEnemies, deployDepths, blink } from './underworld.js'
import { Builder } from './build.js'
import { ironVeins } from './iron.js'
import { navigation } from './navigation.js'
import { diamondVein, makeOrbs, ice } from './diamonds.js'
import { createDragon, dragonHP } from './dragon.js'
import { caveSpawns, treasure } from './tunnel.js'
import { vec, clamp, hypot, cos, sin, min, max, abs, PI } from './blocks.js'
import { logsPerTree } from './wood.js'
import { ground, solids, canopies } from './world.js'
import { rockling, miner, makeVeins, dynamite } from './actors.js'
import { chaseCamera, clearSight, flatDistance, floorAt, routes, walk } from './motion.js'
import { effects } from './effects.js'
import { meters, notify, flash, el } from './ui.js'
import { sound } from './sound.js'

const spawns = [
  [3.36, 1.21],
  [0.78, -2.86],
  [6.83, -6.8],
  [-6.88, 7.44],
  [4.85, 13.2],
  [-5.42, -7.72],
  [10, 5.6],
  [-1.42, 12.1],
  [5.78, -10.74],
  [-7.3, 4.65],
  [-0.64, -7.92],
  [9.33, -4.65],
  [-4.77, 0.29],
  [8.42, 9.12],
  [-3.56, 8.37],
  [3.16, -4.38],
]
const limit = 12
const ruby = [0xff2935, 0xff8a44, 0xff3122, 0xffcca1]
const mossChips = [0x198044, 0x69d63d, 0xffc768, 0x17512d]
const approach = (a, b, k) => a + Math.atan2(sin(b - a), cos(b - a)) * min(1, k)

export class Game {
  constructor(scene, camera) {
    this.camera = camera
    this.focus = chaseCamera(camera)
    this.hero = miner(scene)
    this.pos = this.hero.root.position
    this.ores = makeVeins(scene)
    this.iron = ironVeins(scene)
    this.trees = scene.userData.trees
    this.foes = Array.from({ length: 9 }, (_, i) => rockling(scene, i))
    this.valleyFoes = this.foes
    this.depthFoes = depthEnemies(scene, rockling)
    this.passage = scene.userData.passage
    this.valleyDiamond = diamondVein(scene)
    this.deepDiamond = diamondVein(scene, -4.63, -56.98)
    this.ores.push(this.valleyDiamond, this.deepDiamond)
    this.orbs = makeOrbs(scene)
    this.chest = treasure(scene)
    this.dragon = createDragon(scene)
    this.foes.forEach((e) => (e.kind = 'enemy'))
    for (const item of [...this.ores, ...this.iron, ...this.orbs, ...this.foes, this.chest, this.dragon])
      item.root.userData.subject = item
    this.path = navigation(scene)
    this.nav = routes()
    this.build = new Builder(this, scene)
    this.deposits = [...this.ores, ...this.iron]
    this.fx = effects(scene)
    this.bombs = Array.from({ length: 6 }, () => dynamite(scene))
    this.input = { x: 0, z: 0, turn: 0, tilt: 0, sprint: false }
    this.time = 0
    this.reset()
  }
  reset() {
    this.descent = 0
    this.passage.show(false)
    el('hud').classList.remove('descending')
    for (const e of this.depthFoes) e.alive = e.root.visible = false
    this.foes = this.valleyFoes
    this.diamond = this.valleyDiamond
    this.state = {
      health: 5,
      energy: 1,
      ammo: 2,
      wave: 1,
      kills: 0,
      total: 5,
      ore: 0,
      iron: 0,
      wood: 0,
      sword: false,
      diamond: false,
      orbs: 0,
      shield: false,
      cooldown: 0,
      boss: false,
      underworld: false,
      dragonHP: 0,
      treasure: false,
    }
    this.path.cancel()
    for (const tree of this.trees)
      if (!tree.root.visible) {
        tree.root.visible = true
        solids.push(tree.collider)
        canopies.push(tree.canopy)
      }
    this.build.clear()
    this.dragon.hide()
    this.swingTime = 0
    this.chest.update(0, false)
    this.zone = null
    el('return').hidden = true
    for (const orb of this.orbs) orb.root.visible = true
    this.mode = 'ready'
    this.pos.set(0, 0, 6)
    this.hero.root.rotation.y = -0.24
    this.hero.root.visible = true
    this.fx.clear()
    for (const o of this.deposits) {
      o.charges = o.diamond ? 1 : 3
      o.timer = 0
      o.active.scale.y = 1
      o.active.visible = true
    }
    for (const b of this.bombs) b.visible = false
    this.pitch = 0.08
    this.yaw = 0
    this.hurt = this.shake = this.breakTime = this.navTimer = this.mineTime = this.throwTime = 0
    this.vert = this.stride = this.recover = this.steps = this.actionLock = 0
    this.jumping = false
    this.strike = this.shot = null
    this.knock = vec()
    this.spawnWave()
    this.focus(this.pos, this.yaw, this.pitch, 0, 0, true)
    this.hero.update(0, 0, 0, 0, 0, -0.17)
    el('alert').classList.remove('show')
    el('overlay').hidden = true
    el('hud').classList.remove('paused')
  }
  get canPlay() {
    return this.mode === 'ready' || this.mode === 'playing'
  }
  start() {
    if (this.mode === 'ready') this.mode = 'playing'
  }
  spawnWave() {
    const state = this.state
    state.kills = 0
    state.total = 3 + 2 * state.wave
    const pool = (this.pos.z < -14 ? caveSpawns : spawns).filter(([x, z]) => this.build.spawnOpen(x, z))
    if (pool.length < state.total) {
      for (let z = this.pos.z < -14 ? -39 : -8; z < 12 && pool.length < state.total; z += 2)
        for (let x = -6; x <= 10; x += 2)
          if (!floorAt(x, z, 0.52, true) && hypot(x - this.pos.x, z - this.pos.z) > 4) pool.push([x, z])
    }
    let points = pool.slice()
    if (state.wave > 1) {
      points = points.filter(([x, z]) => hypot(x - this.pos.x, z - this.pos.z) > 5.8)
      for (let i = points.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[points[i], points[j]] = [points[j], points[i]]
      }
      for (const p of pool) if (!points.includes(p)) points.push(p)
    }
    this.foes.forEach((e, i) => {
      e.alive = e.root.visible = i < state.total
      if (!e.alive) return
      const [x, z] = points[i % points.length]
      const p = e.root.position
      p.set(x, ground(x, z), z)
      e.giant = state.wave === 3 && i === 0
      e.hp = e.giant ? 3 : 1
      e.root.scale.setScalar(e.giant ? 1.49 : 1)
      e.root.rotation.y = Math.atan2(this.pos.x - x, this.pos.z - z)
      e.windup = e.stun = e.wait = e.noMotion = 0
      e.speed = (0.92 + 0.18 * (i % 3) + 0.31 * (state.wave - 1)) * (e.giant ? 0.84 : 1)
      e.delay = 0.87 + i * 0.55
      e.update(this.time, 0, 0)
    })
    meters(state)
  }
  jump() {
    if (!this.canPlay || this.jumping || this.build.climbing) return
    this.start()
    this.vert = 7.62
    this.jumping = true
    sound('jump')
  }
  look(dx, dy) {
    if (!this.canPlay) return
    this.yaw -= dx
    this.pitch = clamp(this.pitch + dy, -0.245, 1.09)
  }
  // Screen space is used for pointer targeting and distance for nearby threats.
  select(items, pointer, isOre = false) {
    let chosen = null,
      best = Infinity
    for (const item of items) {
      if (isOre ? !item.charges : !item.alive) continue
      const pos = item.root.position,
        d = flatDistance(this.pos, pos)
      if (
        d > (item.diamond ? 3.45 : isOre ? 6.25 : 16.5) ||
        abs(pos.y - this.pos.y) > (isOre ? 2.5 : 6) ||
        !clearSight(this.pos, pos)
      )
        continue
      const q = pos.clone()
      q.y += isOre ? 0.91 : item.giant ? 2.12 : 1.45
      q.project(this.camera)
      const onScreen = q.z < 1 && q.z > -1 && abs(q.x) < 1.07 && abs(q.y) < 1.12
      const screenDist = hypot((q.x - (pointer?.x || 0)) * this.camera.aspect, q.y - (pointer?.y || 0))
      const pointHit = pointer && onScreen && screenDist < max(0.15, 2.14 / (d + 4))
      const incoming = !isOre && this.bombs.some((b) => b.visible && flatDistance(b.end, pos) < 2.4)
      const score = pointHit
        ? -20 + screenDist
        : isOre
          ? d + (onScreen ? 0 : 1.2)
          : d * 0.092 + (onScreen ? min(1.33, screenDist) : 1.28) + (incoming ? 4 : 0)
      if (score < best) {
        chosen = item
        best = score
      }
    }
    return chosen
  }
  face(target) {
    this.hero.root.rotation.y = Math.atan2(this.pos.x - target.x, this.pos.z - target.z)
    this.actionLock = 0.47
  }
  // Selecting the forge before finding a diamond guides the player to the vein.
  travel(item) {
    if (!this.canPlay || this.descent || !item || this.build.climbing) return
    if (item.kind === 'tower' || item.kind === 'house') {
      this.build.enter(item)
      return
    }
    this.start()
    const d = item.root ? flatDistance(this.pos, item.root.position) : Infinity
    if (
      (item.kind === 'ore' || item.kind === 'tree') &&
      d < (item.kind === 'tree' ? 2.65 : item.diamond ? 3.4 : 6.25) &&
      clearSight(this.pos, item.root.position)
    ) {
      this.path.cancel()
      this.mine(item)
    } else if (item.kind === 'dragon' && !this.dragon.landed) {
      this.throw()
    } else this.path.go(this.pos, item)
  }
  click(point) {
    const item = this.path.pick(point, this.camera, this.hero.root)
    this.travel(item)
    return item
  }
  chopTree() {
    if (!this.canPlay || this.build.climbing || this.descent) return
    this.build.close()
    if (this.pos.z < -10)
      return notify(this.state.underworld ? 'No trees grow down here' : 'Find pine trees in the valley')
    const tree = this.trees
      .filter((t) => t.root.visible && t.root.position.z > -10)
      .sort((a, b) => a.root.position.distanceTo(this.pos) - b.root.position.distanceTo(this.pos))[0]
    if (!tree) return notify('No more trees in the valley')
    this.travel(tree)
    if (this.path.target) notify('Heading to a pine tree')
  }
  mineIron() {
    if (!this.canPlay || this.build.climbing) return
    this.build.close()
    const nearest = this.iron
      .filter((item) => item.charges && item.root.position.z < -46 === this.state.underworld)
      .sort(
        (a, b) => flatDistance(this.pos, a.root.position) - flatDistance(this.pos, b.root.position),
      )[0]
    if (nearest) this.travel(nearest)
    else notify('Iron deposits are recharging')
  }
  findOrb() {
    if (this.state.shield) {
      notify('Diamond shield · blocks every 6s')
      return
    }
    if (this.state.underworld) return notify('The remaining orbs are in the upper world')
    const nearest = this.orbs
      .filter((o) => o.root.visible)
      .sort(
        (a, b) => flatDistance(this.pos, a.root.position) - flatDistance(this.pos, b.root.position),
      )[0]
    if (nearest) {
      this.travel(nearest)
      notify('Following a diamond orb')
    }
  }
  blade(target) {
    if (
      !this.canPlay ||
      this.descent ||
      this.build.climbing ||
      this.swingTime > 0 ||
      this.shot ||
      this.strike
    )
      return
    const s = this.state
    if (!s.sword) {
      if (!s.diamond) {
        this.travel(this.diamond)
        notify('Heading to the diamond vein')
        return
      }
      s.diamond = false
      s.sword = true
      sound('forge')
      this.fx.burst(this.pos.clone().add(vec(0, 1, 0)), ice, 45, 2.62, 0.14)
      notify('Diamond sword forged!', 1800)
      meters(s)
      flash('blade')
      return
    }
    this.start()
    this.swingTime = 0.44
    sound('slash')
    flash('blade')
    const foes = this.foes.filter(
      (e) =>
        e.alive &&
        flatDistance(e.root.position, this.pos) < 3.48 &&
        abs(e.root.position.y - this.pos.y) < 2.3 &&
        clearSight(this.pos, e.root.position),
    )
    const aim = s.boss ? this.dragon : foes.includes(target) ? target : foes[0]
    if (aim) this.face(aim.root.position)
    for (const e of foes) {
      this.hitRockling(e, 2)
      this.fx.burst(e.root.position.clone().add(vec(0, 1, 0)), ice, 14, 2.36, 0.174)
    }
    if (s.boss && s.dragonHP > 0) {
      if (this.dragon.landed && flatDistance(this.pos, this.dragon.root.position) < 5.65)
        this.hitDragon(3)
      else
        notify(
          this.dragon.landed ? 'Move closer to Cinderwing' : 'Use dynamite until Cinderwing lands',
          950,
        )
    }
  }
  hitRockling(e, damage) {
    e.hp -= damage
    this.fx.burst(
      e.root.position.clone().add(vec(0, 0.64, 0)),
      e.chips || mossChips,
      28,
      3.8,
      0.233,
      11,
      0.7,
    )
    if (e.hp > 0) {
      e.stun = 0.74
      e.windup = 0
      notify((e.species || 'Giant rockling') + ' · ' + e.hp + ' more hit' + (e.hp > 1 ? 's' : ''), 900)
      return
    }
    e.alive = e.root.visible = false
    this.state.kills++
    if (this.state.kills === this.state.total) {
      if (this.state.underworld) {
        this.breakTime = 1.6
        notify('Underworld cleared!')
        sound('win')
        meters(this.state)
        return
      }
      const finalWave = this.state.wave === 3
      this.breakTime = finalWave ? 4 : 3.4
      this.state.health = min(5, this.state.health + 1)
      notify(finalWave ? 'Three waves cleared · Dragon incoming!' : 'Wave cleared!', 2300)
      sound('wave')
    }
    meters(this.state)
  }
  openPassage() {
    this.path.cancel()
    if (this.build.climbing) this.build.climbing.tower.hatch.scale.x = 1
    this.build.climbing = null
    this.strike = this.shot = null
    this.bombs.forEach((b) => (b.visible = false))
    this.fx.clear()
    this.descent = 0.001
    this.pos.set(0, 0, 6)
    this.hero.root.visible = true
    this.hero.root.rotation.y = 0.31
    this.passage.show(true)
    this.fx.burst(this.pos, [0xff911c, 0x613620, 0xd64525, 0xfdce39], 115, 4.21, 0.223, 11, 0.97)
    el('hud').classList.add('descending')
    sound('boom')
    notify('The passage to the Underworld opens!', 2600)
  }
  descend(dt) {
    this.descent += dt
    const t = clamp((this.descent - 0.84) / 1.62, 0, 1)
    this.pos.y = 0.22 * sin(this.descent * 3.5) - 8 * t * t
    this.hero.update(this.time, 0, 1, 0, 0, 0, this.state)
    this.fx.tick(dt)
    this.camera.position.set(1.36 * (1 - t), 7.9 - 11 * t * t, 6 + 3.99 * (1 - t))
    this.camera.lookAt(0, this.pos.y + 0.45, 6)
    this.camera.updateMatrixWorld()
    if (t >= 1) this.startUnderworld()
  }
  startUnderworld() {
    this.mode = 'playing'
    this.descent = 0
    el('hud').classList.remove('descending', 'paused')
    el('overlay').hidden = true
    this.passage.show(false)
    this.dragon.hide()
    for (const e of this.valleyFoes) e.alive = e.root.visible = false
    this.foes = this.depthFoes
    this.diamond = this.deepDiamond
    Object.assign(this.state, {
      underworld: true,
      boss: false,
      dragonHP: 0,
      total: this.foes.length,
      kills: 0,
      health: 5,
      energy: 1,
      ammo: max(8, this.state.ammo),
      cooldown: 0,
    })
    this.strike = this.shot = null
    this.build.climbing = null
    this.bombs.forEach((b) => (b.visible = false))
    this.fx.clear()
    this.path.cancel()
    this.pos.set(0, 0, -57)
    this.knock.set(0, 0, 0)
    this.vert =
      this.hurt =
      this.shake =
      this.breakTime =
      this.swingTime =
      this.mineTime =
      this.throwTime =
      this.actionLock =
      this.navTimer =
      this.yaw =
      this.stride =
        0
    this.pitch = 0.09
    this.jumping = false
    this.hero.root.rotation.y = 0
    this.zone = ''
    el('return').hidden = true
    this.focus(this.pos, this.yaw, this.pitch, 0, 0, true)
    deployDepths(this)
    meters(this.state)
    notify('Underworld · Defeat the seven guardians', 2400)
    sound('wave')
  }
  startBoss() {
    this.mode = 'playing'
    if (this.build.climbing) this.build.climbing.tower.hatch.scale.x = 1
    this.build.climbing = null
    const s = this.state
    Object.assign(s, { health: 5, energy: 1, boss: true, dragonHP, ammo: max(4, s.ammo), cooldown: 0 })
    for (const e of this.foes) e.alive = e.root.visible = false
    this.pos.set(0, 0, 6)
    this.path.cancel()
    this.hero.root.rotation.y = -0.12
    this.yaw = 0
    this.pitch = 0.055
    this.hurt =
      this.shake =
      this.breakTime =
      this.vert =
      this.swingTime =
      this.mineTime =
      this.throwTime =
      this.actionLock =
        0
    this.strike = this.shot = null
    this.knock.set(0, 0, 0)
    this.fx.clear()
    this.bombs.forEach((b) => (b.visible = false))
    this.dragon.enter()
    this.focus(this.pos, this.yaw, this.pitch, 0, 0, true)
    meters(s)
    notify('Dodge the fire · Hit the dragon!', 2200)
    el('overlay').hidden = true
    el('hud').classList.remove('paused')
  }
  hitDragon(damage) {
    const s = this.state
    if (!s.dragonHP) return
    s.dragonHP = max(0, s.dragonHP - damage)
    this.dragon.hit()
    const p = this.dragon.root.position
    this.fx.burst(p, ice, 38, 4, 0.28)
    if (s.dragonHP === 0) {
      this.breakTime = 1.68
      this.fx.explode(p)
      this.fx.burst(p, [0xff4f1c, 0xffbd26, 0xff8c28], 128, 6.5, 0.452, 8, 1.32)
      this.dragon.hide()
      sound('boom')
      notify('Cinderwing defeated!')
    }
    meters(s)
  }
  pickups(dt) {
    const s = this.state
    for (const orb of this.orbs) {
      if (!orb.root.visible) continue
      orb.update(this.time)
      if (orb.root.position.distanceTo(this.pos) > 1.34) continue
      orb.root.visible = false
      s.orbs++
      s.shield = s.orbs === this.orbs.length
      this.fx.burst(this.pos.clone().add(vec(0, 1, 0)), ice, s.shield ? 61 : 23, 2.43, 0.14)
      sound(s.shield ? 'forge' : 'gem')
      notify(s.shield ? 'Diamond shield equipped!' : 'Diamond orbs · ' + s.orbs + '/5')
      meters(s)
    }
    if (!s.treasure && this.pos.distanceTo(this.chest.root.position) < 2) {
      s.treasure = true
      s.health = 5
      s.ammo = limit
      sound('forge')
      notify('Vault opened · Full health and dynamite!', 2000)
      this.fx.burst(
        this.chest.root.position.clone().add(vec(0, 0.86, 0)),
        [0xffef51, 0xffbf26],
        64,
        3.4,
        0.132,
      )
      meters(s)
    }
    this.chest.update(this.time, s.treasure)
    if (s.cooldown > 0) {
      const previous = Math.ceil(s.cooldown)
      s.cooldown = max(0, s.cooldown - dt)
      if (previous !== Math.ceil(s.cooldown)) meters(s)
    }
    const zone = s.underworld
      ? ''
      : this.pos.z < -35
        ? 'Crystal Vault'
        : this.pos.z < -27
          ? 'Twin Bridges'
          : this.pos.z < -16
            ? 'Diamond Gallery'
            : this.pos.z < -10 && this.pos.x > 4 && this.pos.x < 8
              ? 'Mine Entrance'
              : ''
    if (this.zone !== zone) {
      this.zone = zone
      if (zone === 'Diamond Gallery' && !s.sword && !s.diamond)
        notify('Mine the cyan ore to forge a sword')
      el('area').textContent = zone
      el('return').hidden = !zone
    }
  }
  mine(item) {
    if (!this.canPlay || this.descent || this.build.climbing || this.mineTime > 0 || this.shot) return
    const tree =
      item?.kind === 'tree'
        ? item
        : !item && this.trees.find((t) => t.root.visible && t.root.position.distanceTo(this.pos) < 2.47)
    if (tree) {
      if (
        !tree.root.visible ||
        flatDistance(tree.root.position, this.pos) > 3.2 ||
        abs(tree.root.position.y - this.pos.y) > 2.6
      )
        return
      this.start()
      this.strike = tree
      this.mineTime = 0.55
      this.face(tree.root.position)
      flash('mine')
      return
    }
    const selected =
      item?.kind === 'ore'
        ? item
        : this.select([this.diamond], null, true) ||
          this.select(this.ores, null, true) ||
          this.select(this.iron, null, true)
    if (!selected?.iron && !selected?.diamond && this.state.ammo === limit) {
      notify('Dynamite full')
      this.mineTime = 0.45
      return
    }
    this.start()
    this.strike = selected?.charges ? selected : null
    if (!this.strike) {
      const empty = this.ores.some((o) => !o.charges && flatDistance(this.pos, o.root.position) < 5)
      notify(empty ? 'Vein empty · find more crystals' : 'Move closer to the red crystals')
      sound('empty')
      this.mineTime = 0.41
      return
    }
    this.mineTime = 0.55
    this.face(this.strike.root.position)
    flash('mine')
  }
  collect() {
    const o = this.strike
    this.strike = null
    if (o.kind === 'tree') {
      o.root.visible = false
      solids.splice(solids.indexOf(o.collider), 1)
      canopies.splice(canopies.indexOf(o.canopy), 1)
      this.build.updateCollision()
      this.state.wood += logsPerTree
      const p = o.root.position
      this.fx.burst(p.clone().add(vec(0, 0.8, 0)), [0x763f20, 0xe7ae65, 0x9f592b], 39, 3.7, 0.22)
      this.fx.burst(
        p.clone().add(vec(0, o.height * 0.4, 0)),
        [0x266d32, 0x61ac3a, 0x94c54a],
        52,
        3,
        0.32,
        9,
        1,
      )
      sound('chop')
      meters(this.state)
      flash('build')
      notify('+' + logsPerTree + ' wood · Build a house!', 2200)
      return
    }
    if (o.diamond) {
      o.charges = 0
      o.active.visible = false
      this.state.diamond = true
      this.fx.burst(o.root.position.clone().add(vec(0, 1.4, 0)), ice, 51, 3.1, 0.16)
      this.fx.absorb(o.root.position, this.pos, true)
      notify('Diamond mined · Forge your sword!', 2300)
      sound('gem')
      meters(this.state)
      return
    }
    o.charges--
    o.active.scale.y = 0.66 + (0.34 * o.charges) / 3
    o.active.visible = o.charges > 0
    o.timer = 8.5
    if (o.iron) {
      this.state.iron += 5
      this.fx.burst(
        o.root.position.clone().add(vec(0, 1, 0)),
        [0xffe3bf, 0x91a8cb, 0xfffaff],
        30,
        2.49,
        0.122,
      )
      this.fx.absorb(o.root.position, this.pos)
      meters(this.state)
      flash('build')
      sound('pick')
      notify(
        this.state.iron >= 10 ? '+5 iron · Tower available!' : '+5 iron · Mine 5 more for a tower',
        1350,
      )
      return
    }
    this.state.ammo++
    this.state.ore++
    meters(this.state)
    this.fx.absorb(o.root.position, this.pos)
    this.fx.burst(o.root.position.clone().add(vec(0, 1.13, 0)), ruby, 34, 2.39, 0.146)
    this.shake = 0.061
    sound('pick')
    notify('+1 dynamite', 875)
  }
  throw(pointer) {
    if (
      !this.canPlay ||
      this.descent ||
      this.build.climbing ||
      this.throwTime > 0 ||
      this.strike ||
      this.breakTime > 0
    )
      return
    this.start()
    if (!this.state.ammo) {
      notify('Mine red crystals for dynamite')
      sound('empty')
      this.throwTime = 0.26
      return
    }
    if (this.state.boss && this.pos.z < -11) {
      notify('Exit the mine to fight Cinderwing')
      return
    }
    const target = this.state.boss ? this.dragon : this.select(this.foes, pointer)
    let dest
    if (target) dest = target.root.position.clone()
    else {
      dest = this.pos
        .clone()
        .addScaledVector(
          vec(-sin(this.yaw), 0, -cos(this.yaw)),
          clamp(3.5 / max(0.16, this.pitch), 4, 15),
        )
      dest.y = ground(dest.x, dest.z)
    }
    this.face(dest)
    this.shot = dest
    this.throwTime = 0.54
    this.state.ammo--
    flash('throw')
    meters(this.state)
  }
  release() {
    const b = this.bombs.find((b) => !b.visible)
    const rot = this.hero.root.rotation.y
    b.start = this.pos.clone().add(vec(0.53 * cos(rot), 1.69, -0.53 * sin(rot)))
    b.position.copy(b.start)
    b.end = this.shot.clone().add(vec(0, 0.52, 0))
    b.dragon = this.state.boss
    b.visible = true
    b.t = 0
    b.duration = 0.25 + flatDistance(b.start, b.end) * 0.039
    b.arc = 0.56 + b.duration * 1.73
    this.shot = null
    sound('throw')
  }
  detonate(center) {
    this.fx.explode(center)
    sound('boom')
    this.shake = 0.2 / (1 + flatDistance(this.pos, center) * 0.058)
    let hits = 0
    for (const e of this.foes) {
      const pos = e.root.position
      if (!e.alive || flatDistance(pos, center) > 3.35 || abs(pos.y - center.y) > 3.12) continue
      hits++
      this.hitRockling(e, 1)
    }
    if (hits > 1 && !this.breakTime) notify(hits + ' enemies in one blast!', 950)
    if (this.state.boss && this.dragon.root.position.distanceTo(center) < 3.9) this.hitDragon(2)
  }
  projectiles(dt) {
    this.mineTime = max(0, this.mineTime - dt)
    this.throwTime = max(0, this.throwTime - dt)
    this.actionLock = max(0, this.actionLock - dt)
    if (this.strike && this.mineTime < 0.293) this.collect()
    if (this.shot && this.throwTime < 0.363) this.release()
    for (const b of this.bombs) {
      if (!b.visible) continue
      b.t = min(1, b.t + dt / b.duration)
      if (b.dragon && this.state.dragonHP > 0) b.end.copy(this.dragon.root.position)
      b.position.lerpVectors(b.start, b.end, b.t)
      b.position.y += 4 * b.arc * b.t * (1 - b.t)
      b.rotation.z = b.t * 10
      b.rotation.y = b.t * 6
      this.fx.burst(b.position, [0xffcc42, 0xff8318], 2, 0.61, 0.08, 0.65, 0.21)
      if (b.t >= 1 || ground(b.position.x, b.position.z) > b.position.y) {
        b.visible = false
        this.detonate(b.position)
      }
    }
  }
  move(dt) {
    if (this.build.climbing) {
      this.build.climbStep(dt)
      return
    }
    const { x, z, turn, tilt, sprint } = this.input
    this.look(turn * dt * 2.19, tilt * dt * 1.59)
    if (x || z) this.path.cancel()
    const route = this.path.steer(this, dt)
    if (route && this.path.target?.kind !== 'floor') {
      const goal = this.path.target.point || this.path.target.root.position
      this.yaw = approach(this.yaw, Math.atan2(this.pos.x - goal.x, this.pos.z - goal.z), dt * 3.4)
      this.pitch += (0.158 - this.pitch) * dt * 4
    }
    const amount = route ? 1 : min(1, hypot(x, z))
    if (amount > 0.01) this.start()
    const state = this.state
    const run = amount > 0.01 && sprint && state.energy > 0 && this.recover <= 0
    const oldEnergy = state.energy
    this.recover = max(0, this.recover - dt)
    state.energy = clamp(state.energy + (run ? -0.27 : 0.18) * dt, 0, 1)
    if (!state.energy) this.recover = 1.4
    if (oldEnergy !== state.energy) meters(state)
    this.stride += (amount - this.stride) * min(1, dt * 13)
    const dx = route ? route.x : x * cos(this.yaw) + z * sin(this.yaw),
      dz = route ? route.z : -x * sin(this.yaw) + z * cos(this.yaw)
    if (amount > 0.01 && this.actionLock <= 0) {
      this.hero.root.rotation.y = approach(this.hero.root.rotation.y, Math.atan2(-dx, -dz), dt * 14)
    }
    const step = ((run ? 7.1 : 4.48) * dt) / max(1, hypot(dx, dz))
    walk(this.pos, dx * step + this.knock.x * dt, dz * step + this.knock.z * dt, 0.13)
    this.knock.multiplyScalar(Math.exp(-11 * dt))
    this.vert -= 20 * dt
    this.pos.y += this.vert * dt
    // Keep jumps below an overhead floor without snapping onto its roof.
    for (const b of solids) {
      if (!b.block && !b.roof) continue
      const ceiling = (b.roof ? b.top - 0.37 : b.base) - 2.28
      if (
        this.vert > 0 &&
        this.pos.y > ceiling &&
        this.pos.y - this.vert * dt <= ceiling &&
        abs(this.pos.x - b.x) < b.w + 0.27 &&
        abs(this.pos.z - b.z) < b.d + 0.27
      ) {
        this.pos.y = ceiling
        this.vert = 0
      }
    }
    const base = floorAt(this.pos.x, this.pos.z, 0.29, false, this.pos.y)
    this.jumping = this.pos.y > base
    if (!this.jumping) {
      this.pos.y = base
      this.vert = 0
      this.steps += amount * dt * (run ? 1.45 : 1)
      if (this.steps > 0.329) {
        sound('step')
        this.steps = 0
      }
    }
  }
  damage(enemy) {
    if (this.descent || this.hurt > 0 || (enemy !== this.dragon && this.build.protected(this.pos)))
      return
    if (this.state.shield && !this.state.cooldown) {
      this.hurt = 1.1
      this.state.cooldown = 6
      this.fx.burst(this.pos.clone().add(vec(0, 1, 0)), ice, 34, 2.72, 0.107)
      notify('Shield blocked the hit', 990)
      sound('gem')
      meters(this.state)
      return
    }
    this.hurt = 1.4
    this.shake = 0.21
    this.knock.copy(this.pos).sub(enemy.root.position)
    this.knock.y = 0
    this.knock.normalize().multiplyScalar(7)
    this.state.health--
    meters(this.state)
    flash('damage')
    sound('ouch')
    if (!this.state.health) this.end('lost')
  }
  enemies(dt) {
    this.navTimer -= dt
    if (this.navTimer <= 0) {
      this.nav.calculate(this.pos)
      this.navTimer = 0.27
    }
    for (const e of this.foes) {
      if (!e.alive) continue
      const pos = e.root.position
      if (e.species === 'Rift wraith' && e.delay <= 0 && !e.stun && !e.windup) {
        e.blink -= dt
        if (e.blink <= 0 && flatDistance(pos, this.pos) > 3.1) blink(this, e, floorAt)
      }
      const distance = flatDistance(pos, this.pos)
      const reach = e.giant || e.species === 'Ember boar' ? 1.99 : 1.43
      const height = abs(pos.y - this.pos.y)
      let walkCycle = 0
      e.delay -= dt
      e.wait = max(0, e.wait - dt)
      e.stun = max(0, e.stun - dt)
      e.root.rotation.y = approach(
        e.root.rotation.y,
        Math.atan2(this.pos.x - pos.x, this.pos.z - pos.z),
        dt * 10,
      )
      if (e.delay <= 0 && !e.stun) {
        if (e.windup > 0) {
          e.windup -= dt
          if (e.windup <= 0) {
            if (distance < reach + 0.39 && height < 1.52) this.damage(e)
            e.windup = 0
            e.wait = 1.51
          }
        } else if (distance < reach && height < 1.49 && e.wait <= 0) {
          e.windup = 0.49
        } else if (distance > reach * 0.79 || height > 1.5) {
          walkCycle = 1
          const dir = this.nav.direction(pos, this.pos)
          for (const other of this.foes) {
            if (other === e || !other.alive) continue
            const gap = flatDistance(other.root.position, pos)
            if (gap < 1.49 && gap > 0.0001) {
              dir.addScaledVector(pos.clone().sub(other.root.position), ((1.49 - gap) * 1.32) / gap)
            }
          }
          dir.y = 0
          dir.clampLength(0, 1)
          const step = e.speed * dt
          const lastX = pos.x,
            lastZ = pos.z
          walk(pos, dir.x * step, dir.z * step, 1.53, 0.18, true)
          const floor = floorAt(pos.x, pos.z, 0.18, true, pos.y)
          pos.y += (floor - pos.y) * min(1, dt * 14)
          if (hypot(pos.x - lastX, pos.z - lastZ) < step * 0.18) e.noMotion += dt
          else e.noMotion = 0
          if (e.noMotion > 1.85 && !this.build.shelterAt(this.pos)) {
            // Rejoin from an open tile if a prop or another rockling blocks the path.
            const next = (
              this.state.underworld ? depthSpawns : this.pos.z < -14 ? caveSpawns : spawns
            ).find(
              ([x, z]) =>
                this.build.spawnOpen(x, z) &&
                hypot(x - this.pos.x, z - this.pos.z) > 6 &&
                hypot(x - pos.x, z - pos.z) > 3 &&
                !this.foes.some(
                  (o) => o.alive && hypot(x - o.root.position.x, z - o.root.position.z) < 1.5,
                ),
            )
            if (next) {
              const [x, z] = next
              pos.set(x, ground(x, z), z)
              this.fx.burst(pos, mossChips, 14, 1.73, 0.09)
            }
            e.noMotion = 0
          }
        }
      }
      e.update(this.time, walkCycle, e.stun ? -0.74 : sin((PI * e.windup) / 0.49))
    }
  }
  tick(dt) {
    if (!this.canPlay) return
    if (this.build.active) {
      this.build.camera()
      return
    }
    this.time += dt
    if (this.descent) return this.descend(dt)
    this.shake = max(0, this.shake - 1.02 * dt)
    this.hurt = max(0, this.hurt - dt)
    this.move(dt)
    this.projectiles(dt)
    if (this.mode === 'playing') {
      if (!this.state.boss) this.enemies(dt)
      else if (this.state.dragonHP && this.pos.z >= -11) this.dragon.tick(this, dt)
      this.pickups(dt)
      if (this.breakTime > 0) {
        this.breakTime -= dt
        if (this.breakTime <= 0) {
          if (this.state.underworld) return this.end('win')
          if (this.state.boss) return this.openPassage()
          if (this.state.wave === 3) return this.startBoss()
          this.breakTime = 0
          this.state.wave++
          this.spawnWave()
          notify('Wave ' + this.state.wave + (this.state.wave === 3 ? ' · Giant rockling!' : ''))
        }
      }
    } else {
      for (const e of this.foes) if (e.alive) e.update(this.time, 0, 0)
    }
    for (const o of this.deposits) {
      o.update(this.time)
      if (o.timer > 0) {
        o.timer -= dt
        if (o.timer <= 0) {
          o.charges = o.diamond ? 1 : 3
          o.active.visible = true
          o.active.scale.y = 1
        }
      }
    }
    this.build.prompt()
    this.fx.tick(dt)
    const zoom = this.focus(this.pos, this.yaw, this.pitch, this.shake, dt)
    this.hero.root.visible = zoom > (this.pos.z < -10 ? 0.57 : 0.42)
    this.swingTime = max(0, this.swingTime - dt)
    const swing = this.strike ? sin(((0.55 - this.mineTime) * PI) / 0.29) : 0
    const toss = this.shot ? sin(((0.54 - this.throwTime) * PI) / 0.24) : 0
    this.hero.update(
      this.time,
      this.stride,
      Number(this.jumping),
      swing,
      toss,
      this.mode === 'ready' ? -0.17 : 0,
      this.state,
      sin((PI * this.swingTime) / 0.44),
      max(0, 1 - (6 - this.state.cooldown) * 2.5),
      !!this.build.climbing,
    )
  }
  end(outcome) {
    this.mode = outcome
    sound(outcome)
    this.onMenu(outcome)
  }
}
