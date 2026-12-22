import { Batch, group, lightMat, shadow, glow, sin, PI } from './blocks.js'
import { ground, obstacle } from './world.js'

const sites = [
  [3.86, 5.45],
  [-4.62, -0.23],
  [-2.37, -6.67],
  [7.44, 1.72],
  [-1.47, 10.24],
  [2.24, -21.75],
  [11.84, -26.38],
  [1.6, -37.33],
  [-5.26, -61.5],
  [5.09, -64.1],
]
export function ironVeins(scene) {
  return sites.map(([x, z], i) => {
    const y = ground(x, z),
      root = group(scene, x, y, z),
      active = group(root)
    shadow(root, 0, 0, 0, 2.72, 1.94)
    obstacle(x, z, 1.45, 1, 1, y)
    new Batch()
      .box(0, 0.34, 0, 1.14, 0.68, 0.93, 0x747b91, 'rock3', 0.73)
      .box(-0.57, 0.214, 0.07, 0.492, 0.434, 0.772, 0x8b95aa, 'rock1')
      .mesh(root)
    const ore = new Batch()
      .box(0, 0.48, 0, 1.19, 0.96, 0.99, 0x7a7281, 'rock0', 0.7)
      .box(0.42, 0.357, 0.185, 0.693, 0.73, 0.794, 0x686071, 'rock1')
    for (const [u, v, w, h] of [
      [-0.494, 0.139, 0.27, 0.26],
      [0, 0.116, 0.425, 0.48],
      [0.367, -0.114, 0.294, 0.248],
    ]) {
      ore
        .box(u, 0.887 + h * 0.48, v, w, h, w, 0xc5906d)
        .box(u, 0.95 + h * 0.48, v, w + 0.027, h * 0.88, w + 0.02, 0xd4d7df)
        .box(u, 0.99 + h * 0.86, v, w * 0.722, 0.088, w * 0.72, 0xfffaf2)
    }
    for (const [u, v] of [
      [-0.394, 0.681],
      [-0.215, 0.478],
      [-0.388, 0.257],
      [0.204, 0.312],
      [0.394, 0.495],
      [0.455, 0.238],
    ]) {
      const d = u > 0 ? 0.592 : 0.51
      ore
        .box(u, v, d, 0.207, 0.163, 0.054, 0xb66e45)
        .box(u + 0.016, v + 0.043, d + 0.036, 0.175, 0.132, 0.047, 0xefdbcb)
        .box(u + 0.059, v + 0.067, d + 0.067, 0.08, 0.081, 0.022, 0xfffcef)
    }
    ore.mesh(active)
    const glint = new Batch()
      .box(0, 0, 0, 0.176, 0.045, 0.049, 0xffffff)
      .box(0, 0, 0, 0.049, 0.179, 0.049, 0xffffff)
      .mesh(active, lightMat, false)
    glint.position.set(-0.181, 1.42, 0.41)
    const halo = glow(active, -0.181, 1.42, 0.43, 0.727, 0xffdfb4, 0.32)
    const update = (t) => {
      const flash = Math.max(0, sin(t * 2.65 + PI * i * 0.47)) ** 5
      glint.scale.setScalar(flash)
      halo.material.opacity = flash * 0.46
    }
    return { kind: 'ore', iron: true, root, active, charges: 3, timer: 0, update }
  })
}
const plate = 0x9eafc2,
  iron = 0x566783,
  edge = 0x34425a,
  brass = 0xffb640
export function ironCube() {
  const b = new Batch().box(0, 0.5, 0, 0.991, 0.988, 0.991, edge)
  for (const sign of [-1, 1]) {
    b.box(0.449 * sign, 0.5, 0, 0.099, 0.867, 0.857, plate, 'leaf').box(
      0,
      0.5,
      0.45 * sign,
      0.86,
      0.866,
      0.098,
      plate,
      'leaf',
    )
    for (const v of [-0.311, 0.311]) {
      b.box(0.499 * sign, 0.82, v, 0.02, 0.08, 0.08, iron)
      b.box(v, 0.82, 0.499 * sign, 0.08, 0.08, 0.02, iron)
    }
  }
  return b.box(0, 0.955, 0, 0.865, 0.09, 0.865, 0xc0d0df, 'leaf')
}

export const roofHeight = 4
export function watchtower() {
  const b = new Batch()
  // The doorway faces local +Z. Stone courses, steel corner columns and a ladder.
  for (let row = 0; row < 6; row++) {
    const y = 0.32 + row * 0.61
    for (let j = 0; j < 4; j++) {
      const u = (j - 1.5) * 0.79,
        color = (row + j) % 2 ? 0x8596b3 : 0x95a5bd
      b.box(u, y, -1.43, 0.781, 0.598, 0.33, color, 'leaf', 0.68)
      if (row >= 4 || j === 0 || j === 3) b.box(u, y, 1.43, 0.781, 0.598, 0.33, color, 'leaf', 0.68)
      for (const s of [-1, 1]) {
        if (row !== 3 || j !== 1) b.box(1.43 * s, y, u, 0.33, 0.598, 0.773, color, 'leaf', 0.68)
      }
    }
  }
  for (const s of [-1, 1]) {
    for (const sign of [-1, 1]) {
      const x = s * 1.484,
        z = sign * 1.484
      b.box(x, 1.93, z, 0.379, 3.87, 0.379, iron)
        .box(x, 0.255, z, 0.528, 0.515, 0.528, edge)
        .box(x, 3.31, z, 0.461, 0.109, 0.461, brass)
        .box(x, 3.66, z, 0.529, 0.319, 0.529, edge)
    }
    b.box(s * 0.815, 1.211, 1.53, 0.16, 2.42, 0.283, edge)
      .box(s * 0.49, 2, -0.703, 0.096, 4.015, 0.129, 0x935027)
      .box(s * 1.171, 2.042, 1.833, 0.233, 0.437, 0.233, 0xffce41)
      .box(s * 1.171, 1.798, 1.833, 0.281, 0.081, 0.281, edge)
      .box(s * 1.171, 2.291, 1.833, 0.281, 0.081, 0.281, edge)
  }
  for (let j = 0; j < 12; j++) b.box(0, 0.27 + j * 0.327, -0.657, 0.968, 0.07, 0.119, 0xed9846)
  b.box(0, 2.54, 1.566, 1.912, 0.224, 0.287, edge)
    .box(0, 2.792, 1.604, 0.464, 0.489, 0.19, brass)
    .box(0, 2.792, 1.711, 0.216, 0.224, 0.078, edge)
  // A square opening above the ladder is covered by a retractable hatch.
  for (const s of [-1, 1]) {
    b.box(s * 1.31, 3.785, 0, 1.02, 0.316, 3.64, edge)
      .box(s * 1.335, 3.951, 0, 1.07, 0.095, 3.74, plate)
      .box(0, 3.785, s * 1.31, 1.6, 0.316, 1.02, edge)
      .box(0, 3.951, s * 1.335, 1.6, 0.095, 1.07, plate)
  }
  for (const s of [-1, 1])
    for (let j = -1; j <= 1; j++) {
      const u = j * 1.56
      b.box(1.56 * s, 4.323, u, 0.515, 0.646, 0.515, iron)
        .box(u, 4.323, 1.56 * s, 0.512, 0.646, 0.512, iron)
        .box(u, 4.64, 1.56 * s, 0.561, 0.085, 0.56, plate)
        .box(1.56 * s, 4.64, u, 0.562, 0.085, 0.562, plate)
    }
  return b
    .box(-1.57, 5.079, -1.57, 0.067, 1.993, 0.067, edge)
    .box(-1.57, 6.116, -1.57, 0.129, 0.157, 0.129, brass)
    .box(-1.05, 5.72, -1.576, 0.97, 0.518, 0.08, 0xe02c24)
    .box(-0.514, 5.734, -1.576, 0.142, 0.328, 0.082, 0xff5941)
    .box(-1.049, 5.729, -1.514, 0.235, 0.244, 0.054, brass)
}

export function hatch() {
  const panel = new Batch().box(0, 3.91, 0, 1.59, 0.18, 1.59, edge)
  for (let j = -2; j <= 2; j++) panel.box(0, 4.01, j * 0.29, 1.36, 0.025, 0.124, brass)
  return panel
}
