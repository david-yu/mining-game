import * as T from 'three'
import { vec, abs, min, sin, cos, clamp, PI, group, solidMat } from './blocks.js'
import { ground, solids } from './world.js'
import { lowerLimit, depthSpawns } from './underworld.js'
import { caveRoof } from './tunnel.js'
import { floorAt, flatDistance } from './motion.js'
import { ironCube, watchtower, roofHeight, hatch } from './iron.js'
import { el, meters, notify } from './ui.js'
import { cabin, planks, logsPerTree } from './wood.js'
import { sound } from './sound.js'

const prices = { block: 1, tower: 10, plank: 1, house: 10 }
const resource = (kind) => (kind === 'house' || kind === 'plank' ? 'wood' : 'iron')
const shelter = (kind) => kind === 'house' || kind === 'tower'
const half = { block: 0.5, plank: 0.5, tower: 1.75, house: 1.75 }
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
      ['plank', planks()],
      ['house', cabin()],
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
      if (!shelter(piece.kind)) {
        add(0, 0, 0.499, 0.499, 1, { block: true })
      } else {
        const top = piece.kind === 'house' ? 3.13 : roofHeight
        add(0, -1.43, 1.58, 0.174, top)
        for (const sign of [-1, 1]) {
          add(sign * 1.43, 0, 0.174, 1.58, top)
          add(sign * 1.176, 1.43, 0.423, 0.181, top)
        }
        add(0, 0, 1.8, 1.8, top, { roof: true })
        add(0, 0, 1.86, 1.86, 99, { enemyOnly: true })
      }
    }
    this.game.path.refresh()
    this.game.nav.refresh()
    this.game.navTimer = 0
  }
  shelterAt(p) {
    return this.pieces.find(
      (i) => shelter(i.kind) && near(p, i.root.position.x, i.root.position.z, 1.75),
    )
  }
  towerAt(p) {
    const piece = this.shelterAt(p)
    return piece?.kind === 'tower' ? piece : null
  }
  protected(p) {
    const piece = this.shelterAt(p)
    return piece && p.y < piece.root.position.y + (piece.kind === 'house' ? 3.13 : roofHeight)
  }
  nearbyShelter() {
    const p = this.game.pos
    return this.pieces
      .filter((i) => shelter(i.kind) && flatDistance(p, i.root.position) <= range + 0.25)
      .sort((a, b) => flatDistance(a.root.position, p) - flatDistance(b.root.position, p))[0]
  }
  // Keep wave spawns and stuck-enemy relocations outside all built walls.
  spawnOpen(x, z) {
    return !solids.some((o) => o.built && abs(x - o.x) < o.w + 0.52 && abs(z - o.z) < o.d + 0.52)
  }
  canPlace(kind, pos) {
    const { x, z, y } = pos,
      r = half[kind],
      g = this.game
    if (
      flatDistance(pos, g.pos) > range ||
      abs(x) + r > 15.5 ||
      z + r > 15.5 ||
      z - r < (g.state.underworld ? lowerLimit : -44.5)
    )
      return 'Move closer to build here'
    if (g.state.underworld && depthSpawns.some(([u, v]) => near(pos, u, v, r + 0.67)))
      return 'Keep guardian spawns clear'
    if (g.state.underworld && abs(x) < 1 + r && abs(z + 57) < 1 + r) return 'Keep the landing clear'
    if (shelter(kind) && z - r < -10) return 'Build shelters outside the mine'
    if (y >= (z < -10 ? 3 : 8)) return 'Height limit reached'
    if (y < ground(x, z)) return 'Choose a level spot'
    if (shelter(kind)) {
      const angle = doorwayAngle(pos, g.pos)
      if (floorAt(x + 2.22 * sin(angle), z + 2.22 * cos(angle), 0.32) > y)
        return 'Keep the doorway clear'
      for (let u = -1.7; u <= 1.8; u += 0.425)
        for (let v = -1.7; v <= 1.8; v += 0.425) {
          if (ground(x + u, z + v) !== y) return 'Choose flat ground'
        }
    }
    if (abs(x) < r + 1 && abs(z - 6) < r + 1) return 'Keep the starting point clear'
    if (near(g.pos, x, z, r + 0.4) && y < g.pos.y + 2.33 && y + (shelter(kind) ? 5 : 1) > g.pos.y + 0.05)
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
      if (!shelter(kind) && b.block && (y >= b.top || y + 1 <= b.base)) continue
      return 'Space occupied'
    }
    if (
      !shelter(kind) &&
      y > ground(x, z) &&
      !this.pieces.some((item) => {
        const v = item.root.position
        return !shelter(item.kind) && abs(v.x - x) + abs(v.z - z) + abs(v.y - y) === 1
      })
    )
      return 'Attach to another block'
    return ''
  }
  open() {
    const g = this.game
    if (!g.canPlay || g.descent || this.climbing) return
    if (this.active) return this.close()
    g.path.cancel()
    this.active = true
    this.touch = el('hud').classList.contains('touch')
    this.oldPitch = g.pitch
    g.pitch = 0.56
    if (g.state.wood >= prices.house && g.pos.z > -10 && Math.hypot(g.pos.x, g.pos.z) > 6) {
      g.yaw = Math.atan2(g.pos.x, g.pos.z)
      g.pitch = 0.696
    }
    this.camera()
    el('hud').classList.add('building')
    el('buildBar').hidden = false
    el('alert').classList.remove('show')
    this.choose(
      g.state.wood >= prices.house
        ? 'house'
        : g.state.iron >= prices.tower
          ? 'tower'
          : g.state.wood
            ? 'plank'
            : 'block',
    )
  }
  close() {
    if (!this.active) return
    this.active = false
    this.game.pitch = this.oldPitch
    for (const tree of this.game.trees) tree.model.visible = true
    el('hud').classList.remove('building')
    el('buildBar').hidden = true
    this.preview = null
    for (const mesh of Object.values(this.ghosts)) mesh.visible = false
  }
  camera() {
    const { camera, pos, pitch, yaw } = this.game
    let tilt = pitch - (shelter(this.mode) ? 0.119 : 0)
    const underground = pos.z < -10
    this.game.hero.root.visible = !underground
    // Only hide the branches between the build camera and the construction site.
    for (const tree of this.game.trees) {
      const dx = tree.root.position.x - pos.x,
        dz = tree.root.position.z - pos.z
      const behind = dx * sin(yaw) + dz * cos(yaw)
      const side = abs(dx * cos(yaw) - dz * sin(yaw))
      tree.model.visible = underground || behind < 0.25 || behind > 11 || side > tree.canopy.r + 2.1
    }
    if (underground) {
      // Draw back only as far as the tunnel walls and keep the lens below the beams.
      const p = camera.position
      p.copy(pos)
      p.y = min(caveRoof(pos.z) - 0.88, pos.y + 5.6)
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
      el('instructions').textContent = 'Select a piece to recover materials'
      return
    }
    const p = g.pos
    if (shelter(kind) && p.z < -10) {
      el('instructions').textContent = 'Build shelters outside the mine'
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
            if (abs(target.clone().project(g.camera).x) > 0.6 || abs(a) > 1.12) {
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
      g.state[resource(this.mode)] < prices[this.mode]
        ? resource(this.mode) === 'wood'
          ? 'Chop a tree first · ' + logsPerTree + ' wood'
          : 'Mine iron first · 5 per strike'
        : this.canPlace(this.mode, pos)
    ghost.visible = flatDistance(g.pos, pos) < 13
    ghost.material.color.set(error ? 0xff4937 : 0x46ffe1)
    ghost.position.copy(pos)
    ghost.rotation.y = shelter(this.mode) ? doorwayAngle(pos, g.pos) : 0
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
    if (!shelter(this.mode) && hit.subject?.built && !shelter(hit.subject.kind)) {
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
    if (this.canPlace(kind, pos) || game.state[resource(kind)] < prices[kind]) return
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
    game.state[resource(kind)] -= prices[kind]
    meters(game.state)
    this.updateCollision()
    sound('forge')
    this.preview = null
    el('place').disabled = true
    obj.visible = false
    if (shelter(kind) || !game.state[resource(kind)]) {
      this.close()
      if (shelter(kind)) {
        game.hero.root.rotation.y = Math.atan2(game.pos.x - pos.x, game.pos.z - pos.z)
        game.pitch = 0.18
        game.yaw = game.hero.root.rotation.y
      }
      notify(
        kind === 'tower'
          ? this.touch
            ? 'Tap the tower to climb'
            : 'Tower built · C to climb'
          : kind === 'house'
            ? this.touch
              ? 'Tap the house to enter'
              : 'House built · C to enter'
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
    g.state[resource(piece.kind)] += prices[piece.kind]
    meters(g.state)
    this.updateCollision()
    el('instructions').textContent = 'Recovered ' + prices[piece.kind] + ' ' + resource(piece.kind)
    sound('pick')
  }
  enter(piece = this.nearbyShelter()) {
    const g = this.game
    if (!piece || !g.canPlay || this.active || this.climbing || g.descent) return
    if (piece.kind === 'tower') return this.climb(piece)
    const inside = this.shelterAt(g.pos) === piece
    const dest = piece.root.position.clone()
    const yaw = piece.root.rotation.y
    if (inside) dest.add(vec(2.65 * sin(yaw), 0, 2.65 * cos(yaw)))
    g.start()
    g.yaw = yaw
    g.pitch = 0.1
    g.path.go(g.pos, { kind: 'floor', point: dest })
  }
  climb(tower = this.nearbyShelter()) {
    const g = this.game
    if (tower?.kind !== 'tower' || this.climbing || this.active || !g.canPlay) return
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
    const tower = this.nearbyShelter()
    const btn = el('climb')
    btn.hidden = !tower || !!this.climbing
    if (!btn.hidden) {
      const text =
        tower.kind === 'house'
          ? this.shelterAt(this.game.pos) === tower
            ? 'Leave'
            : 'Enter'
          : this.towerAt(this.game.pos) === tower &&
              this.game.pos.y >= tower.root.position.y + roofHeight - 0.1
            ? 'Descend'
            : 'Climb'
      if (el('climbText').textContent !== text) el('climbText').textContent = text
    }
  }
}
