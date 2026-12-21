import * as T from 'three'
import {
  Batch,
  vec,
  group,
  shadow,
  glow,
  lightMat,
  sin,
  cos,
  abs,
  min,
  max,
  clamp,
  PI,
} from './blocks.js'
import { ground } from './world.js'
import { flatDistance } from './motion.js'
import { sound } from './sound.js'
import { notify } from './ui.js'

export const dragonHP = 16
const scales = 0x13151e,
  ridge = 0x242733,
  plates = 0x333443,
  obsidian = 0x080912,
  spine = 0x50516a,
  horn = 0xdfad5a
const flames = [0xffcf54, 0xff4f16, 0xff941b, 0xffee9c]
function model(parent) {
  const chest = group(parent),
    neck = group(chest, 0, 0.36, 1.49),
    jaw = group(neck, 0, -0.59, 0.37)
  const b = new Batch(),
    head = new Batch(),
    bright = new Batch()
  b.box(0, 0, 0, 2.42, 1.96, 3.26, scales)
    .box(0, 0.58, 0, 1.93, 1.35, 3.63, ridge)
    .box(0, 0.22, 1.35, 1.86, 1.92, 1.34, scales)
  for (let j = 0; j < 5; j++) {
    b.box(
      0,
      j * 0.27 - 0.876,
      1.69 + 0.105 * j,
      1.44 - 0.06 * j,
      0.289,
      0.39,
      j % 2 ? 0x343543 : 0x464758,
    )
    b.box(0, 1.27, j * 0.675 - 1.4, 0.338, 0.65, 0.32, obsidian)
    b.box(0, 1.6, j * 0.675 - 1.47, 0.202, 0.33, 0.246, spine)
  }
  head
    .box(0, 0.42, 0.86, 2.12, 1.61, 1.74, ridge)
    .box(0, 1.192, 0.74, 1.67, 0.426, 1.58, scales)
    .box(0, 0.036, 1.934, 1.63, 0.679, 1.16, scales)
    .box(0, 0.17, 2.3, 1.52, 0.538, 0.559, ridge)
    .box(0, -0.214, 2.16, 1.399, 0.124, 0.911, obsidian)
    .box(0, 0.887, 1.67, 0.36, 0.425, 0.412, 0x3a3b4c)
    .box(0, 1.413, 0.64, 0.285, 0.55, 0.794, spine)
  const lower = new Batch()
  lower
    .box(0, 0, 1.18, 1.457, 0.338, 1.76, plates)
    .box(0, 0.176, 1.32, 1.29, 0.089, 1.429, 0xb6414b)
    .box(0, -0.156, 1.31, 1.14, 0.147, 1.439, horn)
  const wings = [],
    legs = []
  for (const side of [-1, 1]) {
    const x = (v) => side * v
    head
      .box(x(0.697), 0.611, 1.717, 0.598, 0.483, 0.185, obsidian)
      .box(x(0.553), 0.845, 1.789, 0.484, 0.22, 0.228, plates)
      .box(x(0.885), 1.02, 1.776, 0.436, 0.25, 0.226, plates)
      .box(x(0.981), 0.167, 1.202, 0.39, 0.55, 0.963, scales)
      .box(x(0.956), 0.09, 0.98, 0.273, 0.203, 1.41, spine)
      .box(x(0.433), 0.256, 2.589, 0.23, 0.152, 0.059, obsidian)
      .box(x(0.606), -0.396, 2.34, 0.162, 0.414, 0.18, 0xfff8d8)
      .box(x(0.606), -0.618, 2.34, 0.083, 0.121, 0.099, 0xffffdf)
    lower.box(x(0.455), 0.26, 1.92, 0.126, 0.22, 0.12, 0xfff5d2)
    bright
      .box(x(0.699), 0.561, 1.841, 0.422, 0.282, 0.081, 0xc025ff)
      .box(x(0.808), 0.709, 1.844, 0.218, 0.131, 0.085, 0xc025ff)
      .box(x(0.69), 0.576, 1.905, 0.078, 0.199, 0.042, 0xfbbaff)
    glow(neck, x(0.703), 0.565, 1.96, 1.17, 0x9612ff, 0.85)
    for (let j = 0; j < 5; j++) {
      const k = 0.489 - j * 0.068
      head.box(
        x(0.818 + 0.134 * j),
        1.292 + 0.217 * j,
        0.699 - 0.236 * j,
        k,
        k + 0.109,
        k + 0.104,
        [obsidian, 0x353644, spine, horn, 0xfff0a1][j],
      )
    }
    for (let j = 0; j < 3; j++) {
      head.box(x(1.06 + 0.159 * j), 0.715 - 0.4 * j, 0.78 - j * 0.22, 0.531, 0.247, 0.447, spine)
      head.box(x(1.32 + 0.159 * j), 0.792 - 0.4 * j, 0.619 - j * 0.22, 0.24, 0.187, 0.343, horn)
    }
    for (const rear of [-1, 1]) {
      const leg = group(chest, x(0.94), -0.43, rear * 1.046)
      const claw = new Batch()
        .box(0, -0.24, 0, 0.669, 0.983, 0.766, scales)
        .box(0, -0.739, 0.158, 0.515, 0.732, 0.53, plates)
        .box(0, -1.02, 0.393, 0.625, 0.405, 0.765, obsidian)
      for (const dx of [-0.21, 0, 0.21]) claw.box(dx, -1.12, 0.788, 0.136, 0.25, 0.324, 0xffd986)
      claw.mesh(leg)
      legs.push(leg)
    }
    // Two joints per wing. The rib and membrane heights follow a scalloped edge.
    const arm = group(chest, x(0.874), 0.6, -0.54),
      tip = group(arm, x(2.24), 1.644, 0)
    const inner = new Batch(),
      outer = new Batch()
    for (let j = 0; j < 8; j++) {
      const y = j * 0.218,
        h = 1.253 + j * 0.117
      inner
        .box(
          x(0.161 + j * 0.282),
          y - h * 0.5,
          0,
          0.294,
          h,
          0.24,
          j < 2 ? plates : j % 2 ? 0x242632 : 0x282937,
        )
        .box(x(0.161 + j * 0.282), y, 0, 0.378, 0.395, 0.439, obsidian)
        .box(x(0.161 + j * 0.282), y + 0.129, 0.08, 0.339, 0.159, 0.329, scales)
    }
    for (let j = 0; j < 13; j++) {
      const y = 0.3 - min(2.1, j * 0.119 + j * j * 0.004)
      const h = max(0.16, 2.65 - 0.143 * j - 0.51 * abs(sin(j * 0.574)))
      const rib = j === 0 || j === 6 || j === 11
      outer
        .box(x(j * 0.253), y - h * 0.5, 0, 0.266, h, 0.18, rib ? scales : j % 2 ? 0x2d303f : 0x272937)
        .box(x(j * 0.253), y, 0.018, 0.329, 0.33, 0.363, obsidian)
        .box(x(j * 0.253), y + 0.104, 0.035, 0.299, 0.146, 0.357, plates)
      if (rib) outer.box(x(j * 0.253), y - h, -0.007, 0.209, 0.287, 0.231, obsidian)
    }
    outer.box(0, 0.551, 0, 0.29, 0.49, 0.307, horn).box(x(0.074), 0.864, 0, 0.16, 0.267, 0.222, 0xffedac)
    inner.mesh(arm)
    outer.mesh(tip)
    wings.push({ arm, tip, side })
  }
  b.mesh(chest)
  head.mesh(neck)
  lower.mesh(jaw)
  bright.mesh(neck, lightMat, false)
  const throat = glow(neck, 0, -0.43, 2.49, 1.89, 0xff661b, 0.58)
  const tail = []
  let last = chest
  for (let j = 0; j < 8; j++) {
    const node = group(last, 0, j === 0 ? 0.22 : 0, j === 0 ? -1.49 : -0.715),
      r = 1.39 - j * 0.15
    new Batch()
      .box(0, 0, -0.341, r, r, 0.863, j % 2 ? scales : ridge)
      .box(0, r * 0.55, -0.27, 0.197, 0.44, 0.363, j === 7 ? horn : spine)
      .mesh(node)
    last = node
    tail.push(node)
  }
  return (t, landed, firing, hit) => {
    const stroke = sin(t * 5)
    chest.position.y = sin(t * 3) * 0.118 + hit * 0.26
    chest.rotation.z = sin(t * 1.72) * 0.039 + hit * 0.104
    neck.rotation.x = 0.127 + sin(t * 3) * 0.071 + firing * 0.195
    jaw.rotation.x = 0.098 + firing * 0.45 + hit * 0.31
    throat.material.opacity = 0.195 + firing * 0.84
    for (const { arm, tip, side } of wings) {
      arm.rotation.z = side * (stroke * (landed ? 0.082 : 0.399) - 0.114)
      tip.rotation.z = side * (sin(t * 5 - 0.79) * (landed ? 0.058 : 0.293) - 0.155)
      tip.rotation.y = side * (landed ? 1.15 : 0.218)
    }
    legs.forEach((leg, i) => (leg.rotation.x = landed ? 0 : 0.546 + sin(t * 3 + i) * 0.17))
    tail.forEach((joint, i) => {
      joint.rotation.y = 0.192 * sin(t * 2 - i * 0.43)
      joint.rotation.x = 0.075 * cos(t * 2 - i * 0.56)
    })
  }
}

export function createDragon(scene) {
  const root = group(scene),
    animate = model(root),
    shade = shadow(scene, 0, 0, 0, 6, 5, 0.5)
  const fireball = group(scene)
  new Batch()
    .box(0, 0, 0, 0.74, 0.74, 0.74, 0xff6418)
    .box(0, 0, 0, 0.91, 0.52, 0.52, 0xffda52)
    .box(0, 0, 0, 0.55, 0.87, 0.58, 0xffb725)
    .mesh(fireball, lightMat, false)
  glow(fireball, 0, 0, 0, 3, 0xff8022, 0.97)
  const warning = new T.Mesh(
    new T.RingGeometry(1.78, 2.01, 32),
    new T.MeshBasicMaterial({
      color: 0xff3a17,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }),
  )
  warning.rotation.x = -PI / 2
  scene.add(warning)
  const start = vec(),
    dest = vec(),
    roost = vec()
  let timer = 0,
    hit = 0,
    remaining = 0,
    cycle = -1,
    landed = false
  function hide() {
    root.visible = shade.visible = warning.visible = fireball.visible = false
    remaining = timer = hit = 0
    cycle = -1
    landed = false
  }
  hide()
  function enter() {
    hide()
    root.visible = shade.visible = true
    root.position.set(1.33, 4.52, -5.7)
    root.rotation.y = -0.14
    roost.copy(root.position)
    animate(0, false, 0, 0)
    sound('dragon')
  }
  function tick(game, dt) {
    timer += dt
    hit = max(0, hit - 3 * dt)
    const t = timer % 10
    const p = root.position,
      player = game.pos
    const stage = t < 2.3 ? 0 : t < 5 ? 1 : t < 6.3 ? 2 : t < 9.1 ? 3 : 4
    if (stage !== cycle) {
      cycle = stage
      if (stage === 1 || stage === 2) {
        root.localToWorld(start.set(0, 0, 3.9))
        dest.copy(player)
        dest.y = ground(dest.x, dest.z) + 0.127
        remaining = 1.14
        fireball.visible = warning.visible = true
        warning.position.copy(dest)
        sound('throw')
        if (stage === 2) {
          const away = p.clone().sub(player)
          away.y = 0
          away.normalize()
          roost.copy(player).addScaledVector(away, 3.78)
          roost.x = clamp(roost.x, -5, 6.8)
          roost.z = clamp(roost.z, -7.25, 9)
          roost.y = ground(roost.x, roost.z) + 1.68
        }
      }
      if (stage === 3 && game.state.sword) notify('Dragon grounded · Space to slash!', 1750)
    }
    if (stage < 2 || stage === 4) {
      const a = timer * 0.59
      roost.set(0.84 + 3.67 * sin(a), 4.32 + 0.64 * sin(timer * 2), -4.69 + cos(a) * 2)
      if (flatDistance(roost, player) < 5.9) roost.z = player.z >= 0 ? -6 : 5.1
    }
    p.lerp(roost, 1 - Math.exp(-dt * (stage === 2 || stage === 4 ? 2.65 : 1.75)))
    root.rotation.y = Math.atan2(player.x - p.x, player.z - p.z)
    landed = stage === 3
    shade.position.set(p.x, ground(p.x, p.z) + 0.024, p.z)
    const roar = max(0, 1 - abs(t - 2.27) * 1.6, 1 - abs(t - 4.96) * 1.6)
    animate(timer, landed, roar, hit)
    if (remaining > 0) {
      remaining = max(0, remaining - dt)
      const f = 1 - remaining / 1.14
      fireball.position.lerpVectors(start, dest, f)
      fireball.position.y += sin(PI * f) * 1.27
      fireball.rotation.set(timer * 7, timer * 6, timer * 4)
      warning.material.opacity = 0.68 + 0.29 * sin(timer * 19)
      game.fx.burst(fireball.position, flames, 2, 0.9, 0.173, 1, 0.26)
      if (!remaining) {
        fireball.visible = warning.visible = false
        game.fx.explode(dest)
        sound('boom')
        if (flatDistance(player, dest) < 2.05 && abs(player.y - dest.y) < 1.16) game.damage(game.dragon)
      }
    }
  }
  return {
    root,
    kind: 'dragon',
    tick,
    enter,
    hide,
    hit() {
      hit = 1
    },
    get landed() {
      return landed
    },
  }
}
