import { Batch, group, glow, lightMat, shadow, cos, sin, PI } from './blocks.js'
import { ground, obstacle } from './world.js'

export const ice = [0x00c1ff, 0x45fff5, 0xf0ffff, 0x51aaff]
export function diamondVein(scene) {
  const x = 4.46,
    z = -22.73
  const root = group(scene, x, 0, z),
    active = group(root)
  obstacle(x, z, 1.85, 1.21, 1.12)
  new Batch().box(0, 0.45, 0, 1.74, 0.9, 1.2, 0x9799b7, 'rock2', 0.62).mesh(root)
  const rock = new Batch(),
    crystal = new Batch()
  rock.box(0, 0.58, 0, 1.86, 1.16, 1.23, 0xa1a2b3, 'rock3', 0.57)
  for (const [u, v, k] of [
    [-0.6, 0.69, 0.18],
    [-0.33, 0.84, 0.12],
    [0.54, 0.39, 0.24],
    [0.28, 0.8, 0.15],
    [-0.15, 0.23, 0.21],
  ]) {
    rock.box(u, v, 0.62, k * 1.35, k * 1.32, 0.03, 0x143354)
    crystal
      .box(u, v, 0.65, k, k, 0.063, 0x00d4fd)
      .box(u - 0.02, v + 0.03, 0.69, k * 0.47, k * 0.47, 0.02, 0xc4ffff)
  }
  for (const [u, v, w, h] of [
    [0, -0.07, 0.61, 1.24],
    [-0.59, 0.2, 0.36, 0.69],
    [0.55, 0.14, 0.42, 0.83],
    [0.12, 0.43, 0.24, 0.42],
  ]) {
    const y = 1.14 + h * 0.32
    crystal
      .box(u, y, v, w, h * 0.67, w, 0x00aee8)
      .box(u, y, v + w * 0.5, w * 0.72, h * 0.68, 0.028, 0x19f4f2)
      .box(u - w * 0.28, y + 0.01, v + w * 0.52, w * 0.17, h * 0.61, 0.039, 0xbbffff)
      .box(u, y + h * 0.39, v, w * 0.75, h * 0.21, w * 0.75, 0x44fefc)
      .box(u, y + h * 0.535, v, w * 0.42, h * 0.13, w * 0.42, 0xbaffff)
      .box(u, y + h * 0.62, v, w * 0.22, h * 0.085, w * 0.22, 0xffffff)
  }
  rock.mesh(active)
  crystal.mesh(active, lightMat, false)
  const halo = glow(active, 0, 1.6, 0.76, 4.7, 0x00caff, 0.6)
  const update = (t) => (halo.material.opacity = 0.58 + 0.12 * sin(3.4 * t))
  return { root, active, update, diamond: true, kind: 'ore', charges: 1, timer: 0 }
}

export function makeOrbs(scene) {
  return [
    [1.47, 4.34],
    [7.64, -1.92],
    [6.14, -18.24],
    [10.74, -31.69],
    [4.6, -38.24],
  ].map(([x, z], i) => {
    const root = group(scene, x, ground(x, z), z),
      gem = group(root)
    shadow(root, 0, 0, 0, 1, 0.78)
    const b = new Batch()
    // Cut corners and bright facets make the orbs distinct from the ore spires.
    for (let j = -3; j <= 3; j++) {
      const w = [0.58, 0.55, 0.47, 0.29][Math.abs(j)]
      const c = [0x137bcb, 0x029add, 0x12d5ef, 0x16eef7, 0x70fffe, 0xb2ffff, 0xeaffff][j + 3]
      b.box(0, j * 0.078, 0, w, 0.083, w * 0.66, c).box(0, j * 0.078, 0, w * 0.66, 0.081, w, c)
    }
    for (const s of [-1, 1])
      b.box(0.105 * s, 0.07, 0.298 * s, 0.11, 0.11, 0.024, 0xffffff).box(
        0.298 * s,
        0.07,
        0.105 * s,
        0.025,
        0.11,
        0.11,
        0xffffff,
      )
    b.mesh(gem, lightMat, false)
    glow(gem, 0, 0, 0, 1.66, 0x12dbff, 0.61)
    const glints = new Batch()
    for (let j = 0; j < 4; j++) {
      const u = 0.42 * cos((j * PI) / 2),
        v = 0.42 * sin((j * PI) / 2)
      glints
        .box(u, 0.29 * cos(j * 4), v, 0.054, 0.15, 0.054, 0xffffff)
        .box(u, 0.29 * cos(j * 4), v, 0.145, 0.042, 0.054, 0xc0ffff)
    }
    const sparks = glints.mesh(gem, lightMat, false)
    const update = (t) => {
      gem.position.y = 0.98 + 0.129 * sin(t * 2.8 + i)
      gem.rotation.y = t * 1.42 + i
      sparks.rotation.y = 0.75 * t
      sparks.scale.setScalar(0.92 + sin(t * 4.2 + i) * 0.12)
    }
    update(0)
    return { root, kind: 'orb', update }
  })
}

export function equipment(left, right, root) {
  const sword = group(right, 0.075, -0.514, -0.119),
    shield = group(left, -0.203, -0.396, 0.04)
  const steel = 0x1e4261,
    gold = 0xffcc54
  new Batch()
    .box(0, 0, 0, 0.11, 0.58, 0.11, 0x402e52)
    .box(0, -0.29, 0, 0.164, 0.113, 0.16, gold)
    .box(0, 0.245, 0, 0.689, 0.115, 0.18, steel)
    .box(0, 0.308, 0, 0.534, 0.092, 0.195, gold)
    .box(0, 0.316, 0, 0.241, 0.19, 0.21, steel)
    .box(0, 0.88, 0, 0.28, 1.1, 0.09, 0x0776aa)
    .mesh(sword)
  new Batch()
    .box(0, 0.31, 0, 0.124, 0.113, 0.232, 0x79faff)
    .box(0, 0.91, 0, 0.203, 1.06, 0.104, 0x23d9e6)
    .box(-0.05, 0.91, 0, 0.065, 1.06, 0.118, 0xd9ffff)
    .box(0, 1.48, 0, 0.163, 0.115, 0.096, 0x7affff)
    .box(0, 1.567, 0, 0.076, 0.085, 0.076, 0xeaffff)
    .mesh(sword, lightMat, false)
  const bladeGlow = glow(sword, 0, 1.05, 0.07, 1, 0x00dbff, 0.3)
  // Shield faces the miner's left side and turns outward on impact.
  const rim = new Batch(),
    face = new Batch()
  for (let i = 0; i < 9; i++) {
    const w = [0.2, 0.43, 0.65, 0.82, 0.88, 0.88, 0.88, 0.88, 0.75][i],
      y = i * 0.121 - 0.49
    rim.box(0, y, 0, 0.153, 0.129, w, steel)
    if (i > 0 && i < 8) face.box(-0.033, y, 0, 0.152, 0.126, w - 0.144, i % 2 ? 0x05b9da : 0x078acf)
  }
  for (let i = -2; i <= 2; i++)
    face.box(-0.123, 0.061 + i * 0.108, 0, 0.045, 0.12, 0.122 * (3 - Math.abs(i)), 0xcfffff)
  rim.mesh(shield)
  face.mesh(shield, lightMat, false)
  const pulse = glow(shield, -0.15, 0.08, 0, 2.8, 0x4de9ff, 0)
  const sweep = group(root, 0, 1.18, 0),
    bladeArc = new Batch()
  for (let i = 0; i < 26; i++) {
    const a = i * 0.092 - 1.17
    bladeArc.box(
      sin(a) * 2.17,
      -i * 0.015,
      -cos(a) * 2.17,
      0.21,
      0.059,
      0.21,
      i < 10 ? 0x6ceaff : 0xd9ffff,
    )
  }
  bladeArc.mesh(sweep, lightMat, false)
  return function equip(hasSword, hasShield, usingTool, slash, block, t) {
    sword.visible = hasSword && !usingTool
    shield.visible = hasShield
    shield.rotation.y = 0.76 + block * 0.51
    pulse.material.opacity = 0.89 * block
    sword.rotation.set(-0.5 - slash * 0.87, 0.15, -0.57 + slash * 0.8)
    bladeGlow.material.opacity = 0.19 + 0.08 * sin(t * 5) + slash * 0.38
    sweep.visible = slash > 0.43
    sweep.rotation.y = 1.4 * slash - 0.67
    sweep.scale.setScalar(0.78 + slash * 0.28)
  }
}
