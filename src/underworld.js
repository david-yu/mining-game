import * as T from 'three'
import { Batch, group, glow, lightMat, shadow, vec, random, abs, sin, cos, floor, PI } from './blocks.js'

// A gap of solid rock separates the original vault from this lower floor.
export const lowerLimit = -80
export const depthSpawns = [
  [0.38, -62.32],
  [4.88, -62.32],
  [2.55, -65.16],
  [-5.9, -68],
  [5.9, -70],
  [0.26, -74.5],
  [-3.65, -76],
]
export function depthFloor(x, z) {
  return abs(x) >= 12 || z >= -51 || z < lowerLimit ? 12 : 0
}

export function makePassage(scene, lid) {
  const root = group(scene, 0, 0, 6)
  const wall = new Batch(),
    fire = new Batch()
  for (const s of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const y = -j - 0.5
      wall
        .box(1.15 * s, y, 0, 0.3, 0.994, 2.3, 0x7e5764, 'rock2')
        .box(0, y, 1.15 * s, 2, 0.994, 0.3, 0x765165, 'rock1')
      fire
        .box(0.93 * s, y, 0.92, 0.092, 0.954, 0.083, 0xff7318)
        .box(0.93 * s, y, -0.92, 0.092, 0.954, 0.083, 0xff7318)
    }
    for (let i = -1; i <= 1; i++) {
      const u = i * 0.807
      wall
        .box(1.18 * s, 0.067, u, 0.366, 0.195, 0.792, 0x654762, 'rock0')
        .box(u, 0.067, 1.18 * s, 0.792, 0.195, 0.366, 0x654762, 'rock0')
      fire
        .box(1.164 * s, 0.171, u, 0.109, 0.023, 0.633, 0xffb219)
        .box(u, 0.171, 1.164 * s, 0.633, 0.023, 0.109, 0xffb219)
    }
  }
  wall.mesh(root)
  fire.box(0, -8.84, 0, 2.08, 0.15, 2.08, 0xff4803).mesh(root, lightMat, false)
  glow(root, 0, -0.32, 0, 4.35, 0xff7111, 0.71)
  const lamp = new T.PointLight(0xff5b0b, 12, 5)
  lamp.position.y = 0.25
  root.add(lamp)
  root.visible = false
  return {
    show(value) {
      root.visible = value
      lid.visible = !value
    },
  }
}

export function makeDepths(scene, obstacle) {
  const root = group(scene),
    rng = random(9103)
  const stone = new Batch(),
    fire = new Batch(),
    gold = new Batch()
  const tile = () => 'rock' + floor(rng() * 4)
  const basalt = 0x635476,
    trim = 0x393044,
    bronze = 0xb56235
  // Staggered basalt blocks and brass-lined grates over the magma channels.
  for (let x = -12; x < 12; x++)
    for (let z = lowerLimit; z < -51; z++) {
      const u = x + 0.5,
        v = z + 0.5
      const grate = abs(u) > 7 && abs(u) < 10 && Math.abs(z % 8) > 2
      if (grate) {
        fire.box(u, -0.18, v, 1, 0.1, 1, rng() < 0.42 ? 0xff4b09 : 0xff8214)
        for (const s of [-1, 1]) stone.box(u, -0.08, v + 0.25 * s, 1.01, 0.16, 0.091, trim)
      } else {
        const main = abs(u) < 3
        stone.box(
          u,
          -0.19,
          v,
          0.995,
          0.38,
          0.995,
          main ? 0x988297 : rng() > 0.5 ? basalt : 0x756076,
          tile(),
          0.82,
        )
        if (abs(u) === 3.5) {
          stone.box(u, 0.01, v, 0.21, 0.042, 0.99, bronze)
          fire.box(u, 0.038, v, 0.053, 0.019, 0.67, 0xff9921)
        }
      }
      if (rng() < 0.072) {
        const h = 0.3 + rng() * 1.94
        stone.box(u, 10 - h * 0.5, v, 0.9, h, 0.93, basalt, tile())
      }
    }
  stone.box(0, -0.64, -65.5, 24, 0.5, 29, 0x1f1118).box(0, 10.4, -65.5, 27, 1, 32, trim, 'rock1')
  for (const side of [-1, 1]) {
    for (let i = 0; i < 29; i++) {
      const z = -51.5 - i,
        r = rng()
      for (let j = 0; j < 5; j++) {
        stone.box(
          (12.8 + rng() * 0.27) * side,
          1 + j * 2,
          z,
          1.69,
          2.005,
          1.035,
          r > 0.6 ? basalt : 0x604660,
          tile(),
          0.6,
        )
        if (i < 24)
          stone.box(
            -11.5 + i,
            1 + j * 2,
            -65.5 + side * (15.23 + rng() * 0.3),
            1.014,
            2.012,
            1.66,
            basalt,
            tile(),
            0.6,
          )
      }
    }
    for (const z of [-56, -65, -74]) {
      const x = side * 6.65
      obstacle(x, z, 1.66, 1.66, 10)
      stone.box(x, 5, z, 1.21, 10, 1.21, trim, 'rock1')
      for (const y of [0.23, 0.57, 2.4, 7.6, 9.38, 9.79]) {
        const w = y < 1 || y > 9 ? 1.74 : 1.5
        stone
          .box(x, y, z, w, 0.355, w, bronze, 'rock3')
          .box(x, y + 0.15, z, w + 0.06, 0.085, w + 0.06, 0xde8a48)
      }
      fire
        .box(x - side * 0.62, 5, z, 0.07, 5, 0.101, 0xff7c12)
        .box(x, 5, z + 0.624, 0.117, 5, 0.074, 0xff7c12)
      for (let i = 0; i < 5; i++)
        stone.box(x - side * (0.67 + i * 0.72), 7.98 + i * 0.48, z, 0.98, 0.641, 1.12, 0x71485c, tile())
      glow(root, x, 2.49, z + 0.96, 3.5, 0xff7021, 0.28)
    }
    for (const z of [-59, -69, -77]) {
      const x = side * 11.82
      for (let j = -1; j <= 1; j++) {
        const h = 7.6 + rng() * 2
        fire.box(x, h * 0.5, z + j * 0.537, 0.37, h, 0.53, [0xff5309, 0xffb511, 0xff6c0d][j + 1])
      }
      glow(root, x - side * 0.62, 2.12, z, 9, 0xff4814, 0.68)
    }
    for (const x of [4.8, 8.5]) {
      fire
        .box(side * x, 4.1, -79.31, 0.965, 8.2, 0.4, 0xff4e07)
        .box(side * x, 3.96, -79.039, 0.422, 7.92, 0.198, 0xffac19)
      glow(root, side * x, 3.45, -78.7, 9, 0xff4007, 0.68)
    }
    for (let j = 0; j < 8; j++) {
      const z = -54.43 - j * 3.36
      const x = side * 10.88
      for (let k = -1; k <= 1; k++) {
        const h = 0.45 + rng() * 1.46
        gold
          .box(x + k * 0.237, h * 0.5, z + k * 0.179, 0.31, h, 0.351, 0xbf49ff)
          .box(x + k * 0.237, h, z + k * 0.179, 0.194, 0.22, 0.218, 0xffb7ff)
      }
      glow(root, x, 0.9, z, 3.7, 0x9d2aff, 0.51)
      obstacle(x, z, 0.85, 0.91, 1.74)
    }
  }
  // The broken sun relief fills the rear wall.
  for (let i = -5; i <= 5; i++) {
    const u = (5 - abs(i)) * 0.52,
      y = 4.98 + i * 0.52
    stone.box(0, y, -79.58, 2 * u + 1, 0.55, 0.58, 0x25172c)
    for (const s of [-1, 1]) {
      fire.box(u * s, y, -79.24, 0.471, 0.496, 0.23, 0xff7218)
      if (abs(i) < 4) gold.box(u * s * 0.54, y, -79.09, 0.38, 0.512, 0.19, 0xffc14c)
    }
  }
  glow(root, 0, 4.94, -78.9, 9.21, 0xff5a12, 0.52)
  stone.mesh(root, undefined, false)
  fire.mesh(root, lightMat, false)
  gold.mesh(root, lightMat, false)
  const spark = new Batch()
  for (let j = 0; j < 133; j++) {
    const r = 0.022 + rng() * 0.055
    spark.box(
      rng() * 21 - 10.5,
      rng() * 8,
      -53 - rng() * 25,
      r,
      r * 1.36,
      r,
      j % 2 ? 0xffcf73 : 0xff702f,
    )
  }
  const embers = spark.mesh(root, lightMat, false)
  const lamp = new T.PointLight(0xff5e20, 25, 13)
  root.add(lamp)
  root.visible = false
  return (camera, t) => {
    root.visible = camera.position.z < -47
    if (!root.visible) return
    embers.position.set(0.23 * sin(t), 0.83 * sin(0.72 * t), 0.26 * cos(t * 0.7))
    lamp.position.set(0, 3, camera.position.z - 7)
    lamp.intensity = 31 + 4 * sin(7 * t)
    scene.fog.color.set(0x7c2936)
    scene.fog.density = 0.038
  }
}

// A floating lantern spirit with a ring of orbiting stones and a single eye.
function wraith(scene) {
  const root = group(scene),
    body = group(root),
    ring = group(body, 0, 2.21, 0)
  const b = new Batch(),
    lit = new Batch(),
    bits = new Batch()
  const shade = 0x302447,
    trim = 0x724f99
  b.box(0, 1.32, 0, 0.693, 0.84, 0.55, shade)
    .box(0, 1.868, 0, 1.039, 0.889, 0.837, 0x493268)
    .box(0, 1.813, 0.33, 0.877, 0.576, 0.31, 0x190f27)
    .box(0, 2.286, 0, 0.683, 0.24, 0.64, trim)
  lit
    .box(0, 1.864, 0.5, 0.456, 0.25, 0.052, 0xaf56ff)
    .box(0, 1.864, 0.548, 0.127, 0.215, 0.046, 0xffebfa)
    .box(0, 1.115, 0.311, 0.212, 0.487, 0.097, 0xc166ff)
  for (const s of [-1, 1]) {
    b.box(s * 0.502, 1.368, 0.041, 0.379, 0.291, 0.717, trim)
      .box(s * 0.714, 1.04, 0.219, 0.297, 0.367, 0.421, shade)
      .box(s * 0.265, 0.836, 0, 0.375, 0.542, 0.647, 0x422267)
      .box(s * 0.379, 0.532, -0.05, 0.153, 0.274, 0.216, trim)
    lit.box(s * 0.711, 0.794, 0.232, 0.186, 0.134, 0.28, 0xc467ff)
    for (let i = 0; i < 3; i++)
      b.box(s * (0.489 + i * 0.12), 2.16 + i * 0.163, -0.132, 0.196, 0.29, 0.272, trim)
  }
  for (let i = 0; i < 8; i++) {
    const a = i * PI * 0.25
    bits.box(0.77 * sin(a), 0.39, 0.77 * cos(a), 0.134, 0.129, 0.134, i % 2 ? 0x8e37ff : 0xe290ff)
  }
  b.mesh(body)
  lit.mesh(body, lightMat, false)
  bits.mesh(ring, lightMat, false)
  glow(body, 0, 1.87, 0.6, 1.879, 0xbd4aff, 0.65)
  shadow(root, 0, 0.008, 0, 1.84, 1.18)
  return {
    root,
    species: 'Rift wraith',
    chips: [0x7e43dc, 0xde84ff, 0x39225d],
    update(t, walk, attack) {
      body.position.y = 0.118 * sin(3.79 * t)
      body.rotation.x = 0.23 * attack + 0.072 * walk
      ring.rotation.y = t * 1.6
      ring.rotation.z = 0.23 * sin(t * 2)
    },
  }
}

// Low, four-legged guardians with a copper carapace and swept ivory tusks.
function boar(scene) {
  const root = group(scene),
    body = group(root),
    head = group(body, 0, 1.068, 0.68)
  const shell = new Batch(),
    face = new Batch(),
    legs = []
  const hide = 0x863932,
    copper = 0xd25a26,
    gold = 0xffb542,
    hoof = 0x362030
  shell.box(0, 0.842, -0.088, 1.249, 1.026, 1.876, hide)
  for (let j = 0; j < 4; j++) {
    const z = -0.84 + j * 0.382
    shell
      .box(0, 1.21, z, 1.476, 0.631, 0.366, j % 2 ? copper : 0x9e3918)
      .box(0, 1.479, z, 1.486, 0.107, 0.386, gold)
      .box(0, 1.64, z, 0.239, 0.229, 0.297, 0x41263e)
  }
  face
    .box(0, 0, 0, 1.322, 0.977, 0.929, hide)
    .box(0, 0.466, -0.027, 1.521, 0.265, 0.977, copper)
    .box(0, 0.577, -0.027, 1.561, 0.097, 1.016, gold)
    .box(0, 0.634, -0.092, 0.207, 0.354, 0.868, 0xee4326)
    .box(0, 0.21, 0.481, 0.185, 0.66, 0.131, gold)
    .box(0, -0.198, 0.509, 0.747, 0.451, 0.396, 0xd17764)
  for (const s of [-1, 1]) {
    face
      .box(s * 0.173, -0.181, 0.718, 0.136, 0.193, 0.06, 0x351326)
      .box(s * 0.374, 0.104, 0.48, 0.325, 0.166, 0.073, 0xffd958)
      .box(s * 0.348, 0.098, 0.522, 0.092, 0.135, 0.063, 0x211224)
      .box(s * 0.437, -0.359, 0.581, 0.16, 0.16, 0.36, 0xffe5ad)
      .box(s * 0.551, -0.26, 0.694, 0.209, 0.283, 0.188, 0xffe5ad)
      .box(s * 0.639, -0.094, 0.746, 0.11, 0.23, 0.122, 0xfff1d8)
      .box(s * 0.765, 0.254, -0.203, 0.291, 0.324, 0.335, hide)
    for (const end of [-1, 1]) {
      const leg = group(root, s * 0.437, 0.611, end * 0.605)
      new Batch()
        .box(0, -0.198, 0, 0.389, 0.426, 0.4, hide)
        .box(0, -0.496, 0.035, 0.441, 0.23, 0.452, hoof)
        .mesh(leg)
      legs.push({ leg, sign: s * end })
    }
  }
  shell.mesh(body)
  face.mesh(head)
  shadow(root, 0, 0.008, 0, 2.21, 2.82)
  return {
    root,
    species: 'Ember boar',
    chips: [0xea8136, 0xffc760, 0x8e3925],
    update(t, walk, attack) {
      const pace = sin(12 * t) * walk
      for (const { leg, sign } of legs) leg.rotation.x = sign * pace * 0.61
      body.position.y = 0.057 * abs(pace)
      head.rotation.x = 0.08 * sin(4 * t) + attack * 0.48
      head.position.z = 0.68 + attack * 0.16
    },
  }
}
export function depthEnemies(scene, rockling) {
  return depthSpawns.map((_, i) => {
    const foe = i % 3 === 0 ? wraith(scene) : i % 3 === 1 ? boar(scene) : rockling(scene, i)
    foe.kind = 'enemy'
    foe.root.userData.subject = foe
    foe.root.visible = false
    return foe
  })
}
export function deployDepths(game) {
  game.foes.forEach((e, i) => {
    const [x, z] = depthSpawns[i]
    const armored = e.species === 'Ember boar'
    e.root.position.set(x, 0, z)
    e.root.rotation.y = Math.atan2(-x, game.pos.z - z)
    e.alive = e.root.visible = true
    e.giant = false
    e.hp = armored ? 2 : 1
    e.speed = armored ? 1.83 : e.species ? 1.26 : 1.57
    e.delay = 1.8 + 0.97 * i
    e.blink = 2.6
    e.windup = e.wait = e.stun = e.noMotion = 0
    e.update(game.time, 0, 0)
  })
}
export function blink(game, e, floorAt) {
  const p = e.root.position
  for (let i = 0; i < 8; i++) {
    const angle = game.yaw + (i * PI) / 4 + (p.x > game.pos.x ? 0.93 : -0.93)
    const x = game.pos.x - 4.2 * sin(angle),
      z = game.pos.z - 4.2 * cos(angle)
    if (
      floorAt(x, z, 0.6, true) > 0 ||
      game.foes.some(
        (other) =>
          other.alive && Math.hypot(x - other.root.position.x, z - other.root.position.z) < 1.85,
      )
    )
      continue
    const sparks = () => game.fx.burst(p.clone().add(vec(0, 1.1, 0)), e.chips, 32, 2.44, 0.152, 5)
    sparks()
    p.set(x, 0, z)
    sparks()
    e.delay = 0.42
    break
  }
  e.blink = 5.2
}
