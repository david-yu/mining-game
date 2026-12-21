import * as T from 'three'
import { vec, abs, min, sin, cos, clamp, PI, group, solidMat } from './blocks.js'
import { ground, solids } from './world.js'
import { caveRoof } from './tunnel.js'
import { floorAt, flatDistance } from './motion.js'
import { ironCube, watchtower, roofHeight, hatch } from './iron.js'
import { el, meters, notify } from './ui.js'
import { sound } from './sound.js'

const prices = { block: 1, tower: 10, remove: 0 }
const half = { block: 0.5, tower: 1.75 }
const near = (p, x, z, r) => abs(p.x - x) < r && abs(p.z - z) < r
const snap = (n) => Math.floor(n) + 0.5
const range = 10
const doorwayAngle = (pos, player) =>
  (Math.round(Math.atan2(player.x - pos.x, player.z - pos.z) / (PI / 2)) * PI) / 2

export class Builder {
  constructor(game, scene) {
    this.game = game
    this.scene = scene
    this.pieces = []
    this.active = false
    this.mode = 'block'
    this.ghosts = {}
    this.hatch = hatch().mesh(group())
    const material = new T.MeshBasicMaterial({ transparent: true, opacity: 0.42, depthWrite: false })
    for (const [kind, shape] of [
      ['block', ironCube()],
      ['tower', watchtower()],
    ]) {
      const mesh = shape.mesh(scene, material, false)
      mesh.visible = false
      this.ghosts[kind] = mesh
    }
    this.preview = null
    this.climbing = null
  }
  clear() {
    this.close()
    this.climbing = null
    for (const item of this.pieces) this.scene.remove(item.root)
    this.pieces = []
    this.updateCollision()
    el('climb').hidden = true
  }
  updateCollision() {
    for (let i = solids.length - 1; i >= 0; i--) if (solids[i].built) solids.splice(i, 1)
    for (const piece of this.pieces) {
      const { x, y, z } = piece.root.position
      const add = (u, v, w, d, height, extra = {}) => {
        const local = vec(u, 0, v).applyAxisAngle(vec(0, 1, 0), piece.root.rotation.y)
        const swap = abs(sin(piece.root.rotation.y)) > 0.5
        solids.push({
          built: true,
          x: x + local.x,
          z: z + local.z,
          w: swap ? d : w,
          d: swap ? w : d,
          top: y + height,
          base: y,
          ...extra,
        })
      }
      if (piece.kind === 'block') {
        add(0, 0, 0.499, 0.499, 1, { block: true })
      } else {
        add(0, -1.43, 1.58, 0.174, roofHeight)
        for (const sign of [-1, 1]) {
          add(sign * 1.43, 0, 0.174, 1.58, roofHeight)
          add(sign * 1.176, 1.43, 0.423, 0.181, roofHeight)
        }
        add(0, 0, 1.8, 1.8, roofHeight, { roof: true })
        add(0, 0, 1.86, 1.86, 99, { enemyOnly: true })
      }
    }
    this.game.path.refresh()
    this.game.nav.refresh()
    this.game.navTimer = 0
  }
  towerAt(p) {
    return this.pieces.find(
      (i) => i.kind === 'tower' && near(p, i.root.position.x, i.root.position.z, 1.75),
    )
  }
  protected(p) {
    const tower = this.towerAt(p)
    return tower && p.y < tower.root.position.y + roofHeight
  }
  nearbyTower() {
    const p = this.game.pos
    return this.pieces
      .filter((i) => i.kind === 'tower' && flatDistance(p, i.root.position) <= range + 0.25)
      .sort((a, b) => flatDistance(a.root.position, p) - flatDistance(b.root.position, p))[0]
  }
  // Prevent player or monster spawns from bypassing the tower walls.
  spawnOpen(x, z) {
    return !solids.some((o) => o.built && abs(x - o.x) < o.w + 0.52 && abs(z - o.z) < o.d + 0.52)
  }
  canPlace(kind, pos) {
    const { x, z, y } = pos,
      r = half[kind],
      g = this.game
    if (flatDistance(pos, g.pos) > range || abs(x) + r > 15.5 || z + r > 15.5 || z - r < -44.5)
      return 'Move closer to build here'
    if (kind === 'tower' && z - r < -10) return 'Towers need open sky'
    if (y >= (z < -10 ? 3 : 8)) return 'Height limit reached'
    if (y < ground(x, z)) return 'Choose a level spot'
    if (kind === 'tower') {
      const angle = doorwayAngle(pos, g.pos)
      if (floorAt(x + 2.22 * sin(angle), z + 2.22 * cos(angle), 0.32) > y)
        return 'Keep the doorway clear'
      for (let u = -1.7; u <= 1.8; u += 0.425)
        for (let v = -1.7; v <= 1.8; v += 0.425) {
          if (ground(x + u, z + v) !== y) return 'Towers need flat ground'
        }
    }
    if (abs(x) < r + 0.36 && abs(z - 6) < r + 0.36) return 'Keep the starting point clear'
    if (
      near(g.pos, x, z, r + 0.4) &&
      y < g.pos.y + 2.33 &&
      y + (kind === 'tower' ? 5 : 1) > g.pos.y + 0.05
    )
      return 'Move out of the way'
    if (
      g.foes.some(
        (e) => e.alive && near(e.root.position, x, z, r + 0.68) && y < e.root.position.y + 2.45,
      )
    )
      return 'Rockling in the way'
    if (
      [...g.orbs.filter((o) => o.root.visible), g.chest].some((o) =>
        near(o.root.position, x, z, r + 0.49),
      )
    )
      return 'Keep treasure accessible'
    for (const b of solids) {
      if (abs(x - b.x) >= b.w + r || abs(z - b.z) >= b.d + r) continue
      if (kind === 'block' && b.block && (y >= b.top || y + 1 <= b.base)) continue
      return 'Space occupied'
    }
    if (
      kind === 'block' &&
      y > ground(x, z) &&
      !this.pieces.some((item) => {
        const v = item.root.position
        return item.kind === 'block' && abs(v.x - x) + abs(v.z - z) + abs(v.y - y) === 1
      })
    )
      return 'Attach to another block'
    return ''
  }
  open() {
    const g = this.game
    if (!g.canPlay || this.climbing) return
    if (this.active) return this.close()
    g.path.cancel()
    this.active = true
    this.touch = el('hud').classList.contains('touch')
    this.oldPitch = g.pitch
    g.pitch = 0.56
    this.camera()
    el('hud').classList.add('building')
    el('buildBar').hidden = false
    el('alert').classList.remove('show')
    this.choose(g.state.iron >= 10 ? 'tower' : 'block')
  }
  close() {
    if (!this.active) return
    this.active = false
    this.game.pitch = this.oldPitch
    el('hud').classList.remove('building')
    el('buildBar').hidden = true
    this.preview = null
    for (const mesh of Object.values(this.ghosts)) mesh.visible = false
  }
  camera() {
    const { camera, pos, pitch, yaw } = this.game
    let tilt = pitch - (this.mode === 'tower' ? 0.119 : 0)
    const underground = pos.z < -10
    this.game.hero.root.visible = !underground
    if (underground) {
      // Draw back only as far as the tunnel walls and keep the lens below the beams.
      const p = camera.position
      p.copy(pos)
      p.y = caveRoof(pos.z) - 0.88
      let distance = 0
      for (let d = 0.25; d <= 3.5; d += 0.25) {
        const x = pos.x + sin(yaw) * d,
          z = pos.z + cos(yaw) * d
        const y = min(p.y, caveRoof(z) - 0.88)
        if (floorAt(x, z, 0.18, false, y) > y - 0.2) break
        p.set(x, y, z)
        distance = d
      }
      tilt = Math.atan2(p.y - pos.y - 0.4, distance + 2.6) + pitch - 0.56
    } else
      camera.position
        .copy(pos)
        .add(vec(sin(yaw) * cos(pitch) * 10.3, 1.44 + sin(pitch) * 10.3, cos(yaw) * cos(pitch) * 10.3))
    camera.rotation.set(-tilt, yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
  }
  choose(kind) {
    this.mode = kind
    this.camera()
    el('place').disabled = true
    for (const button of el('buildBar').querySelectorAll('[data-piece]'))
      button.classList.toggle('chosen', button.dataset.piece === kind)
    for (const mesh of Object.values(this.ghosts)) mesh.visible = false
    const g = this.game
    this.preview = null
    if (kind === 'remove') {
      el('instructions').textContent = 'Select a structure to recover its iron'
      return
    }
    const p = g.pos
    if (kind === 'tower' && p.z < -10) {
      el('instructions').textContent = 'Build towers outside the mine'
      return
    }
    for (const angles of [
      [0, -0.35, 0.35, -0.77, 0.77, -1.12, 1.12],
      [1.57, -1.57, 1.96, -1.96, 2.36, -2.36, 2.75, -2.75, PI],
    ]) {
      for (let r = 4; r <= 9.5; r += 0.5)
        for (const a of angles) {
          const x = snap(p.x - r * sin(g.yaw + a)),
            z = snap(p.z - r * cos(g.yaw + a))
          const target = vec(x, ground(x, z), z)
          if (!this.canPlace(kind, target)) {
            if (abs(target.clone().project(g.camera).x) > 0.6) {
              g.yaw = Math.atan2(p.x - x, p.z - z)
              this.camera()
            }
            this.show(target)
            return
          }
        }
    }
    el('instructions').textContent = 'Select a spot to build'
  }
  show(pos) {
    const g = this.game,
      ghost = this.ghosts[this.mode]
    const error =
      g.state.iron < prices[this.mode] ? 'Mine iron first · 5 per strike' : this.canPlace(this.mode, pos)
    ghost.visible = flatDistance(g.pos, pos) < 13
    ghost.material.color.set(error ? 0xff4937 : 0x46ffe1)
    ghost.position.copy(pos)
    ghost.rotation.y = this.mode === 'tower' ? doorwayAngle(pos, g.pos) : 0
    el('instructions').textContent =
      error || (this.touch ? 'Tap to place · Drag to look' : 'Click to place · Drag to look')
    el('place').disabled = !!error
    this.preview = { pos, error, angle: ghost.rotation.y }
  }
  hover(point, commit = false) {
    if (!this.active) return
    const game = this.game
    const hit = game.path.pick(point, game.camera, game.hero.root, true)
    if (this.mode === 'remove') {
      if (commit) {
        if (hit?.subject?.built) this.remove(hit.subject)
        else el('instructions').textContent = 'Select a structure you built'
      }
      return
    }
    if (!hit) {
      this.preview = null
      el('place').disabled = true
      this.ghosts[this.mode].visible = false
      return
    }
    let pos
    if (this.mode === 'block' && hit.subject?.kind === 'block') {
      pos = hit.subject.root.position.clone().add(hit.normal)
    } else {
      const x = snap(hit.point.x),
        z = snap(hit.point.z)
      pos = vec(x, ground(x, z), z)
    }
    this.show(pos)
    if (commit) this.place()
  }
  place() {
    if (!this.active || !this.preview || this.preview.error) return
    const { pos, angle } = this.preview
    const kind = this.mode,
      game = this.game
    if (this.canPlace(kind, pos) || game.state.iron < prices[kind]) return
    const root = group(this.scene)
    root.position.copy(pos)
    root.rotation.y = angle
    const obj = this.ghosts[kind]
    const mesh = new T.Mesh(obj.geometry, solidMat)
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
    const item = { kind, root, built: true }
    if (kind === 'tower') {
      item.hatch = this.hatch.clone()
      root.add(item.hatch)
    }
    root.userData.subject = item
    this.pieces.push(item)
    game.state.iron -= prices[kind]
    meters(game.state)
    this.updateCollision()
    sound('forge')
    this.preview = null
    el('place').disabled = true
    obj.visible = false
    if (kind === 'tower' || !game.state.iron) {
      this.close()
      notify(
        kind === 'tower'
          ? this.touch
            ? 'Tap the tower to climb'
            : 'Tower built · C to climb'
          : 'Block placed',
      )
    } else el('instructions').textContent = 'Select the top or side of a block to extend it'
  }
  remove(piece) {
    const g = this.game
    const pos = piece.root.position
    if (near(g.pos, pos.x, pos.z, half[piece.kind] + 0.25) && g.pos.y >= pos.y - 0.1) {
      el('instructions').textContent = 'Step away before removing this piece'
      return
    }
    this.scene.remove(piece.root)
    this.pieces.splice(this.pieces.indexOf(piece), 1)
    g.state.iron += prices[piece.kind]
    meters(g.state)
    this.updateCollision()
    el('instructions').textContent = 'Recovered ' + prices[piece.kind] + ' iron'
    sound('pick')
  }
  climb(tower = this.nearbyTower()) {
    const g = this.game
    if (!tower || this.climbing || this.active || !g.canPlay) return
    const base = tower.root.position
    const down = this.towerAt(g.pos) === tower && g.pos.y >= base.y + roofHeight - 0.1
    if (!down && flatDistance(base, g.pos) > 0.84) {
      g.path.go(g.pos, tower)
      return
    }
    g.path.cancel()
    g.start()
    this.climbing = { tower, down, time: 0, from: g.pos.clone() }
    g.knock.set(0, 0, 0)
    g.vert = 0
    g.jumping = false
    el('climb').hidden = true
    g.yaw = tower.root.rotation.y
    g.hero.root.rotation.y = g.yaw
    g.pitch = 0.19
    sound('step')
  }
  climbStep(dt) {
    const g = this.game,
      action = this.climbing
    action.time += dt
    const t = clamp(action.time / 1.48, 0, 1)
    const to = action.tower.root.position.clone()
    to.y += action.down ? 0 : roofHeight
    g.pos.lerpVectors(action.from, to, t * t * (3 - 2 * t))
    action.tower.hatch.scale.x = 1 - clamp(Math.min(t, 1 - t) * 10, 0, 1)
    g.stride = 0.9
    g.hero.root.rotation.y = g.yaw
    if (t >= 1) {
      this.climbing = null
      g.stride = 0
      g.pitch = action.down ? 0.11 : 0.48
      sound('step')
    }
  }
  prompt() {
    const tower = this.nearbyTower()
    const btn = el('climb')
    btn.hidden = !tower || !!this.climbing
    if (!btn.hidden) {
      const text =
        this.towerAt(this.game.pos) === tower &&
        this.game.pos.y >= tower.root.position.y + roofHeight - 0.1
          ? 'Descend'
          : 'Climb'
      if (el('climbText').textContent !== text) el('climbText').textContent = text
    }
  }
}
