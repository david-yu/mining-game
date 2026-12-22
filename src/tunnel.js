import * as T from 'three'
import { Batch, group, glow, lightMat, abs, sin, floor, random, tint } from './blocks.js'

export const caveSpawns = [
  [6, -17.9],
  [2.5, -22],
  [10, -21],
  [10, -26],
  [0.6, -27.5],
  [-2, -31.5],
  [11.5, -32],
  [7, -37],
  [-2.8, -38],
  [5, -39],
  [11, -41],
]
// The mine and the surface use the same coordinates. The two galleries reconnect in the vault.
export function caveFloor(x, z) {
  x = floor(x)
  z = -floor(z)
  if (z < 17 && x >= 4 && x <= 7) return 0
  if (z <= 20) return x >= 4 && x < 8 ? 0 : 12
  if (z <= 25) return x >= 1 && x < 11 ? 0 : 12
  if (z <= 28) return x >= -4 && x < 14 ? 0 : 12
  if (z <= 35) return (x >= -5 && x < 1) || (x >= 8 && x < 14) ? 0 : 12
  if (z <= 45 && x >= -5 && x < 14) {
    if (z >= 40 && x >= 2 && x < 7) return 0.1 * Math.min(z - 39, 4)
    return 0
  }
  return 12
}
export function caveRoof(z) {
  if (z < -46) return 9.9
  return z > -20 ? 4.05 : z > -35 ? 5.65 : 7.5
}

export function buildTunnel(scene, obstacle) {
  const cavern = group(scene),
    rng = random(299)
  const walls = new Batch(),
    wood = new Batch(),
    shine = new Batch()
  const rock = () => 'rock' + floor(rng() * 4)
  function lantern(x, y, z) {
    wood
      .box(x, y + 0.29, z, 0.416, 0.114, 0.418, 0x482530)
      .box(x, y - 0.29, z, 0.416, 0.12, 0.42, 0x472b35)
      .box(x, y + 0.61, z, 0.069, 0.69, 0.07, 0x462131)
    shine.box(x, y, z, 0.326, 0.52, 0.326, 0xff9a16).box(x, y, z, 0.344, 0.289, 0.344, 0xffec84)
    glow(cavern, x, y, z + 0.17, 2.98, 0xff6815, 0.58)
  }
  function cluster(x, y, z, blue = true) {
    for (let j = 0; j < 4; j++) {
      const k = j === 0 ? 0.36 : 0.19,
        h = j === 0 ? 1.4 : 0.23 + rng() * 0.69
      const u = x + rng() * 0.56 - 0.28,
        v = z + rng() * 0.56 - 0.28
      shine
        .box(u, y + h * 0.42, v, k, h * 0.85, k, blue ? 0x0d79d6 : 0xac38f4)
        .box(u, y + h * 0.84, v, k * 0.71, h * 0.24, k * 0.71, blue ? 0x2edefe : 0xf277ff)
        .box(u, y + h * 0.99, v, k * 0.38, h * 0.095, k * 0.38, blue ? 0xaaefff : 0xffbaff)
    }
    glow(cavern, x, y + 0.73, z, 2.7, blue ? 0x00aaff : 0xba36fa, 0.52)
  }
  for (let x = -5; x < 14; x++)
    for (let z = -45; z <= -17; z++) {
      const X = x + 0.5,
        Z = z + 0.5,
        base = caveFloor(x, z)
      if (base > 1) continue
      const cap = caveRoof(Z),
        bridge = z <= -29 && z >= -35
      const edge = bridge && ![-3, -2, -1, 9, 10, 11, 12].includes(x)
      if (edge) {
        shine.box(X, -0.13, Z, 1, 0.09, 1, tint(0x00b5d9, 0.4 + 0.6 * rng()))
        if (rng() < 0.34) shine.box(X, -0.078, Z, 0.46, 0.012, 0.079, 0x73e9ff)
      } else if (bridge) {
        wood.box(X, 0.01, Z, 0.994, 0.16, 0.936, 0xd5ad84, 'timber')
        wood.box(X - 0.35, 0.101, Z, 0.085, 0.03, 0.087, 0x2b1c31)
      } else {
        walls.box(
          X,
          base - 0.3,
          Z,
          1,
          0.6,
          1,
          tint(base ? 0xb6919d : 0x7780a0, 0.82 + rng() * 0.29),
          rock(),
        )
      }
      walls.box(X, cap + 0.32, Z, 1, 1.02 + rng() * 0.62, 1, 0x4f4c70, rock())
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (caveFloor(x + dx, z + dz) < 2) continue
        for (let j = 0; j < cap; j++) {
          const w = 1 + (j === 0 || j >= cap - 1 ? 0.47 : 0.17) * rng()
          walls.box(
            X + dx,
            j + 0.5,
            Z + dz,
            dx ? w : 1,
            1,
            dz ? w : 1,
            tint(0x616188, 0.61 + rng() * 0.58),
            rock(),
            0.75,
          )
        }
        if (rng() < 0.16) cluster(X, base, Z, rng() < 0.6)
        if (rng() < 0.38) walls.box(X, cap - 0.54, Z, 0.34, 1.24, 0.33, 0x485179, rock())
      }
    }
  for (const [cx, z, width] of [
    [6, -18.1, 3.48],
    [6, -21, 6.97],
    [-2, -28, 4.64],
    [11, -28, 4.74],
    [-2, -35, 4.74],
    [11, -35, 4.74],
  ]) {
    const height = z > -20 ? 3.9 : 4.76
    for (const s of [-1, 1]) {
      const x = cx + s * width * 0.5
      wood
        .box(x, height / 2, z, 0.42, height, 0.47, 0xc0a296, 'post')
        .box(x, 0.28, z, 0.54, 0.56, 0.54, 0x37354f)
        .box(x - s * 0.28, height - 0.43, z, 0.5, 0.73, 0.42, 0xccae95, 'post')
      obstacle(x, z, 0.44, 0.47, height)
      lantern(x - s * 0.61, height - 1.22, z + 0.2)
    }
    wood.box(cx, height - 0.14, z, width + 0.6, 0.46, 0.54, 0xc99b89, 'timber')
  }
  for (let j = 0; j < 12; j++) {
    const z = -16.47 - j * 0.87
    wood.box(6, 0.06, z, 2.2, 0.12, 0.24, 0xb98d78, 'timber')
    for (const sign of [-1, 1]) wood.box(6 + sign * 0.73, 0.193, z, 0.15, 0.14, 0.885, 0x958fa1)
  }
  for (const x of [-3, -0.05, 9, 12.88])
    for (const z of [-29, -32, -34.84]) {
      wood.box(x, 0.56, z, 0.18, 1.32, 0.18, 0xd9b186, 'post')
      if (z > -34.84) wood.box(x, 0.86, z - 1.49, 0.105, 0.16, 3, 0xc89c89, 'post')
      shine.box(x, 1.27, z, 0.204, 0.114, 0.21, 0x6dfaff)
    }
  for (const [x, z] of [
    [1.83, -24.37],
    [8.84, -27],
    [0.24, -36.8],
    [12.68, -39.9],
    [-3.8, -42.12],
    [6.38, -43.5],
    [2.55, -43.3],
  ])
    cluster(x, caveFloor(x, z), z, x < 5)
  for (const x of [1, 8]) {
    wood.box(x, 3, -40.1, 0.81, 6.02, 0.86, 0x6e5b85, 'rock0')
    for (let j = 0; j < 3; j++) wood.box(x, 0.5 + j * 2.52, -40.1, 1.06, 0.28, 1.06, 0xd48c3e)
    lantern(x, 3.78, -39.52)
    obstacle(x, -40.1, 0.85, 0.89, 6)
  }
  wood.box(4.5, 6.08, -40.1, 8.44, 0.46, 0.97, 0xb2753e, 'timber')
  walls.mesh(cavern, undefined, false)
  wood.mesh(cavern, undefined, false)
  shine.mesh(cavern, lightMat, false)
  const entranceShadow = new Batch()
    .box(6, 1.96, -16.11, 4.02, 4.1, 0.12, 0x11152b)
    .mesh(scene, lightMat, false)
  const lamp = new T.PointLight(0xffbb7d, 0, 10, 1.6)
  scene.add(lamp)
  const exterior = scene.fog.color.clone(),
    lower = new T.Color(0x211e43)
  return function underground(camera, t) {
    cavern.visible = camera.position.z < -5
    entranceShadow.visible = !cavern.visible
    const amount = T.MathUtils.smoothstep(-camera.position.z, 9, 18)
    scene.fog.color.copy(exterior).lerp(lower, amount)
    scene.fog.density = 0.025 + amount * 0.029
    lamp.intensity = (10 + 0.48 * sin(t * 7)) * amount
    lamp.position.copy(camera.position)
    lamp.position.y += 0.77
  }
}

export function treasure(scene) {
  const root = group(scene, 4.5, 0.29, -41.5),
    lid = group(root, 0, 0.763, -0.476)
  const box = new Batch(),
    top = new Batch()
  box.box(0, 0.42, 0, 1.73, 0.81, 1.026, 0xd98535, 'timber')
  top.box(0, 0.263, 0.479, 1.73, 0.512, 1.036, 0xffb134, 'timber')
  for (const s of [-1, 1]) {
    box.box(s * 0.661, 0.43, 0, 0.151, 0.868, 1.093, 0x402c48)
    top.box(s * 0.661, 0.25, 0.48, 0.159, 0.539, 1.144, 0x402c48)
  }
  box
    .box(0, 0.73, 0, 1.79, 0.127, 1.094, 0xffc839)
    .box(0, 0.677, 0.581, 0.306, 0.385, 0.16, 0xf4b138)
    .box(0, 0.683, 0.693, 0.131, 0.208, 0.082, 0x432b4d)
  box.mesh(root)
  top.mesh(lid)
  const hoard = new Batch()
  for (let i = 0; i < 12; i++)
    hoard.box(
      ((i % 4) - 1.5) * 0.368,
      0.815,
      -0.27 + floor(i / 4) * 0.27,
      0.31,
      0.14,
      0.234,
      i % 2 ? 0xffc527 : 0xfff275,
    )
  hoard.mesh(root, lightMat, false)
  const aura = glow(root, 0, 1.29, 0.13, 3.4, 0xffc12d, 0.49)
  function update(t, open) {
    lid.rotation.x = open ? -1.94 : 0
    aura.material.opacity = open ? 0.16 : 0.52 + 0.12 * sin(t * 3)
  }
  return { root, update, kind: 'chest' }
}
