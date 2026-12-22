import { depthFloor, makeDepths, makePassage } from './underworld.js'
import { caveFloor, buildTunnel } from './tunnel.js'
import * as T from 'three'
import {
  Batch,
  vec,
  group,
  shadow,
  glow,
  tint,
  grassMat,
  lightMat,
  random,
  clamp,
  PI,
  min,
  max,
  abs,
  floor,
  sin,
  cos,
  hypot,
} from './blocks.js'

export const veins = [
  [-3.34, 3.9],
  [5.81, 4.18],
  [-4.6, -6.2],
  [9.3, -5.6],
  [-9, 1],
  [-6.3, 10],
  [5.6, 11.6],
  [11.9, 2.7],
  [-0.6, -10.3],
  [-10.5, -7],
  [9.42, -22.93],
  [-3.74, -26.55],
  [12.54, -37.4],
  [-3.12, -40.73],
  [-3.41, -58.85],
  [5.14, -59.4],
  [-4.65, -66.5],
  [4.9, -69.5],
  [-2.85, -74.9],
  [3.46, -76.3],
]
export const solids = [],
  canopies = []
const random01 = random(23127)
const range = (a, b) => a + random01() * (b - a)
const choose = (items) => items[floor(range(0, items.length))]
const variation = () => floor(random01() * 4)
export function obstacle(x, z, w, d, h, base = 0) {
  const box = { x, z, w: w / 2, d: d / 2, top: h + base, base }
  solids.push(box)
  return box
}

function hill(x, z) {
  const r = hypot(x * 0.94, (z - 1) * 0.98) + sin(x * 0.64 + z * 0.26) * 0.68 + sin(z * 0.8) * 0.85
  const edge = max(abs(x) - 16, abs(z - 1) - 16)
  let h = max(0, floor((r - 10) * 0.65))
  if (edge > 0) h = max(h, floor(edge * 1.22 + 2 + 1.4 * sin(x * 0.67 + z * 0.89)))
  if (z <= -8 && x >= 1 && x <= 11) {
    const cliff = z <= -11 + (x >= 10 ? 2 : 0) && x >= 2
    if (cliff) h = max(5, floor(6.3 + sin(x * 0.5 - z * 0.1) + sin(z) * 0.5 + (-11 - z) * 0.5))
    else h = max(0, floor((abs(x - 6) - 3) * 0.65))
    if (z >= -16 && x >= 4 && x <= 7) h = 0
  }
  if (x < -5 && z >= -8 && z < 6) h = max(h, floor((-x - 5) * 0.62 + sin(z * 1.2) * 0.6))
  if (x >= 8 && z > -8 && z <= 7) h = max(h, floor((x - 7) * 0.7 + cos(z * 0.8) * 0.6))
  if (x < -9 && z < -6) h = max(2, h - 2)
  if (z <= -11 && x === 2) h = 3
  if (z <= -11 && x === 3) h = 4
  if (z <= -11 && x === 1) h = 2
  if (z <= -11 && x === 0) h = 1
  if (z <= -11 && x >= 4 && x <= 7 && z < -16) h = 6
  if (z <= -11 && x < 0) {
    h = floor(h * clamp(0.08 + abs(x + 3) * 0.064, 0.1, 1))
  }
  return min(h, 15)
}
const N = 25,
  heights = []
for (let x = -N; x < N; x++) {
  heights[x + N] = []
  for (let z = -N; z < N; z++) heights[x + N][z + N] = hill(x, z)
}
export function ground(x, z) {
  if (z < -46) return depthFloor(x, z)
  return z < -16 ? caveFloor(x, z) : surface(x, z)
}
function surface(x, z) {
  return heights[floor(x) + N]?.[floor(z) + N] ?? 16
}
function path(x, z) {
  const a = 1.9 + 2.6 * sin((z - 2) * 0.38) + 0.27 * cos(z)
  const b = 5.85 + 0.065 * max(z + 5, 0) ** 2
  return min(
    abs(x - a) - 1.15 + max(0, -z - 4) * 0.56,
    abs(x - b) - 2.1,
    abs(z + 2 + sin(x * 0.66) * 1.3) - 1.03 + max(0, -x - 6),
  )
}

export function makeWorld(scene) {
  const built = new Batch(),
    lamps = new Batch(),
    flora = new Batch(),
    blades = new Batch()
  const sky = new T.Mesh(
    new T.SphereGeometry(95, 36, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 direction;
    void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `varying vec3 direction;
    void main(){
      vec3 n=normalize(direction);
      vec3 sky=mix(vec3(.67,.91,1.),vec3(.07,.48,.96),smoothstep(-.02,.42,n.y));
      sky=mix(sky,vec3(.02,.19,.72),smoothstep(.42,1.,n.y));
      sky+=vec3(.23,.11,.04)*pow(max(0.,dot(n,normalize(vec3(-.65,.42,-.65)))),7.);
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  sky.renderOrder = -2
  scene.add(sky)
  scene.fog = new T.FogExp2(0x9bddfb, 0.025)
  const sun = new T.DirectionalLight(0xffefd5, 2.66)
  sun.position.set(-15, 20, 6)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -21, right: 21, bottom: -21, top: 21, near: 0.5, far: 58 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00022
  sun.shadow.normalBias = 0.018
  sun.shadow.radius = 2
  scene.add(sun, new T.HemisphereLight(0xe5f3ff, 0xffdfec, 1.61))
  const fill = new T.DirectionalLight(0xffeed3, 0.6)
  fill.position.set(2, 0.6, -3)
  scene.add(fill)

  const clouds = new Batch(),
    peaks = new Batch()
  for (let i = 0; i < 48; i++) {
    const a = (i * PI) / 24,
      r = range(36, 66),
      x = r * cos(a),
      z = r * sin(a),
      y = range(7, 15)
    for (let b = 0; b < 5; b++) {
      const h = b === 0 ? range(2, 4) : range(0.8, 2.4)
      clouds.box(x + range(-4, 4), y + h / 2, z + range(-3, 3), range(4, 11), h, range(3, 8), 0xffffff)
    }
  }
  const cloudMesh = clouds.mesh(
    scene,
    new T.MeshLambertMaterial({ fog: false, color: 0xffffff, emissive: 0xadb7c4 }),
    false,
  )
  cloudMesh.receiveShadow = false
  for (let i = 0; i < 34; i++) {
    const a = (i * PI) / 17,
      x = floor(cos(a) * 44),
      z = floor(sin(a) * 44),
      h = floor(range(8, 16))
    for (let dx = -8; dx < 9; dx += 2)
      for (let dz = -8; dz < 9; dz += 2) {
        const y = floor(h - hypot(dx, dz) * 1.26 + range(-1, 1.5))
        if (y < 5) continue
        peaks.box(x + dx, y / 2, z + dz, 2.01, y, 2.01, 0x517699)
        if (y > 12) peaks.box(x + dx, y - 0.6, z + dz, 2.04, 1.5, 2.04, 0xe7f4fb)
      }
  }
  const mountains = peaks.mesh(scene, undefined, false)

  const trunkSites = []
  const trees = (scene.userData.trees = [])
  function pine(x, z, height) {
    const base = surface(x, z)
    const harvestable = abs(x) <= 16 && abs(z) <= 16 && hypot(x, z) < 20
    const shape = harvestable ? new Batch() : built
    const trunk = height * 0.104
    const g = () => range(0.85, 1.07)
    const color = choose([0x31783e, 0x267049, 0x26734c, 0x307842, 0x286b4d, 0x4b892c])
    shape.box(x, base + height * 0.32, z, trunk, height * 0.64, trunk, 0xffffff, 'bark', 0.51)
    for (let j = 0; j < 4; j++) {
      const top = base + height * (0.31 + j * 0.177)
      const w = height * (0.58 - j * 0.114) * g(),
        h = height * 0.145
      const leaves = tint(color, 0.8 + j * 0.16)
      shape.box(x, top + h * 0.54, z, w * 0.77, h * 1.06, w * 0.77, leaves, 'leaf', 0.55)
      shape.box(x, top + h * 0.44, z, w, h * 0.9, w * 0.5, leaves, 'leaf', 0.72)
      shape.box(x, top + h * 0.44, z, w * 0.5, h * 0.88, w, leaves, 'leaf', 0.66)
      shape.box(x, top + h * 1.25, z, w * 0.61, h * 0.8, w * 0.61, tint(leaves, 1.07), 'leaf', 0.76)
    }
    trunkSites.push([x, z])
    if (hypot(x, z) < 20) {
      const canopy = { x, z, r: height * 0.26, bottom: base + height * 0.29, top: base + height }
      canopies.push(canopy)
      const collider = obstacle(x, z, trunk, trunk, height * 0.75, base)
      if (harvestable) {
        const root = group(scene, x, base, z)
        const model = shape.mesh(root)
        model.geometry.translate(-x, -base, -z)
        shadow(root, 0, 0, 0, trunk * 4, trunk * 4)
        const tree = { kind: 'tree', root, height, collider, canopy, model }
        root.userData.subject = tree
        trees.push(tree)
      } else shadow(scene, x, base, z, trunk * 4, trunk * 4)
    }
  }
  for (const [x, z, h] of [
    [-6.6, 2.5, 7],
    [-9.6, -3, 6.0],
    [-7.4, -7.5, 5.4],
    [10.5, 4.5, 9],
    [9.6, -2.6, 5.8],
    [12.3, -6.6, 7],
    [3.1, -11.5, 3.3],
    [9.6, -11.6, 4.2],
    [-2.6, -14.6, 4.1],
    [-10, 7.5, 6],
    [12.6, 8, 7],
    [-5, 14, 8],
    [6, 16, 6],
  ])
    pine(x, z, h)
  for (let i = 0; i < 420; i++) {
    const x = floor(range(-24, 24)) + 0.5,
      z = floor(range(-24, 24)) + 0.5
    if (hypot(x, z - 1) < 14 || trunkSites.some(([u, v]) => hypot(x - u, z - v) < 3.25)) continue
    if (x >= -12 && x < 14 && z < 0 && (random01() < 0.77 || x > -6)) continue
    pine(x, z, range(4.6, 9.5))
  }

  const terrain = new Batch(),
    lid = new Batch()
  const sides = [
    [1, 0],
    [-1, 0],
    [0, 0],
    [0, 0],
    [0, 1],
    [0, -1],
  ]
  function plant(x, y, z) {
    const k = range(0.65, 1.3)
    const petals = choose([0xfff9d7, 0xfff9d7, 0xffb925, 0xff522b, 0xff4624, 0x9caaff])
    flora.box(x, y + k * 0.17, z, 0.045, k * 0.34, 0.045, 0x4d8d28)
    flora.box(x, y + k * 0.12, z, 0.19, 0.055, 0.07, 0x5d9a2a)
    flora.box(x, y + k * 0.37, z, 0.19, 0.07, 0.08, petals)
    flora.box(x, y + k * 0.37, z, 0.08, 0.07, 0.19, petals)
    flora.box(x, y + k * 0.41, z, 0.072, 0.055, 0.072, 0xffb51f)
  }
  for (let x = -N; x < N; x++)
    for (let z = -N; z < N; z++) {
      const X = x + 0.5,
        Z = z + 0.5,
        y = surface(x, z)
      const inside = z <= -11 && z >= -16 && x >= 4 && x <= 7
      const dirt = !inside && y < 2 && path(X, Z) < range(-0.68, 0.48)
      const tone = range(0.915, 1.064) * (inside ? 0.31 : 1)
      const ao = [
        [0, 1],
        [1, 1],
        [1, 0],
        [0, 0],
      ].map(([a, b]) => {
        const dx = a * 2 - 1,
          dz = b * 2 - 1
        return (
          1 -
          0.24 * ((ground(x + dx, z) > y) + (ground(x, z + dz) > y)) -
          0.12 * (ground(x + dx, z + dz) > y)
        )
      })
      const stone = z <= -9 && x > 1 && x < 11 && y === 0
      const cover = abs(X) < 1 && abs(Z - 6) < 1
      const topBatch = cover ? lid : terrain
      topBatch.face(
        [X, y - 0.5, Z],
        [1, 1, 1],
        2,
        tint(0xffffff, tone),
        (inside || stone ? 'rock' : dirt ? 'trail' : 'grass') + variation(),
        ao,
      )
      for (const side of [0, 1, 4, 5]) {
        const [dx, dz] = sides[side]
        const bottom = surface(x + dx, z + dz)
        for (let j = bottom; j < y; j++) {
          const top = j === y - 1
          const rock = (z < -8 && x >= 1 && x <= 11) || y - j >= 3 || y >= 4 || random01() < 0.16
          const tex = top && !dirt ? 'soil' + variation() : rock ? 'rock' + variation() : 'dirt'
          let k = range(0.79, 1.07)
          if (z < -10 && x > 1 && x < 11 && j < 4) k *= 0.45
          const shade = j === bottom ? 0.58 : 0.91
          if (z === -17 && side === 4 && x >= 4 && x <= 7 && j < 4) continue
          terrain.face([X, j + 0.5, Z], [1, 1, 1], side, tint(0xffffff, k), tex, [shade, shade, 1, 1])
        }
      }
      if (inside || cover || hypot(x, z) > 19 || stone) continue
      if (!dirt && random01() < 0.47 && hypot(X, Z - 6) > 1) {
        const count = floor(range(1, 5))
        for (let j = 0; j < count; j++) {
          const ax = x + range(0.04, 0.96),
            az = z + range(0.04, 0.96)
          const h = range(0.16, 0.48)
          for (const side of [0, 4])
            blades.face(
              [ax, y + h / 2 - 0.015, az],
              [h * 1.15, h, h * 1.15],
              side,
              0xffffff,
              'blade',
              [0.57, 0.57, 1.18, 1.18],
            )
        }
        if (random01() < 0.28) for (let j = 0; j < 3; j++) plant(x + random01(), y, z + random01())
      } else if (random01() < 0.15) {
        const w = range(0.09, 0.26)
        flora.box(X, y + 0.025, Z, w, 0.07, w * 0.7, dirt ? 0xba7c43 : 0x82983c)
      }
    }
  terrain.mesh(scene)
  blades.mesh(scene, grassMat, false)
  flora.mesh(scene, undefined, false)

  function lamp(x, y, z, hanging = true) {
    built.box(x, y + 0.23, z, 0.39, 0.09, 0.39, 0x45313a)
    built.box(x, y - 0.23, z, 0.39, 0.09, 0.39, 0x45313a)
    if (hanging) built.box(x, y + 0.45, z, 0.06, 0.42, 0.06, 0x412932)
    lamps.box(x, y, z, 0.3, 0.44, 0.3, 0xffb329)
    lamps.box(x, y, z, 0.32, 0.29, 0.32, 0xfff0a9)
    glow(scene, x, y, z + 0.22, 1.95, 0xff8717, 0.49)
  }
  // Timber-lined entrance to the underground galleries.
  built.box(6, 4.86, -13.48, 4.02, 1.92, 5.04, 0x817878, 'rock1')

  for (const z of [-10.28, -12.7, -15.2]) {
    const outer = z > -11
    const color = outer ? 0xffffff : z < -14 ? 0x694f56 : 0xad8686
    for (const sign of [-1, 1]) {
      const x = 6 + sign * (outer ? 2.24 : 1.78)
      built.box(x, 2, z, 0.55, 4, 0.58, color, 'post', 0.65)
      obstacle(x, z, 0.55, 0.58, 4)
      for (const y of [0.35, 3.46]) {
        built.box(x, y, z, 0.62, 0.36, 0.66, 0x45414a)
        built.box(x, y, z + 0.35, 0.13, 0.13, 0.08, 0xaaa1a0)
      }
      built.box(x - sign * 0.37, 3.55, z, 0.65, 0.72, 0.54, color, 'post')
      built.box(x - sign * 0.76, 3.77, z, 0.36, 0.4, 0.54, color, 'post')
      if (outer) lamp(x - sign * 0.39, 2.9, z + 0.38)
    }
    built.box(6, 4.16, z, outer ? 5.84 : 4, 0.58, 0.68, color, 'timber')
    if (outer) {
      built.box(6, 4.53, z, 6.26, 0.17, 0.94, 0x603c32)
      for (const x of [3.74, 8.26]) built.box(x, 4.16, z, 0.38, 0.62, 0.74, 0x655051)
    }
  }
  for (let x = 3; x < 9; x++)
    built.box(x + 0.5, 4.9, -10.87, 1, 1.18, 0.46, 0x969299, 'rock' + variation())
  for (let i = 0; i < 10; i++)
    built.box(range(4, 4.43), range(0.1, 0.91), range(-15.68, -15.3), 0.43, 0.75, 0.36, 0x8a7581, 'ore')
  lamp(4.9, 2.8, -13.2)
  const railEnd = 8.35
  for (let i = 0; i < 28; i++) {
    const z = -15.6 + i * 0.87
    const board = clamp((z + 5) / 13, 0, 1)
    const x = 6 + board * board * 5
    const track = new Batch()
    track.box(0, 0.063, 0, 2.2, 0.13, 0.28, 0xa78873, 'timber')
    for (const side of [-1, 1]) {
      track.box(side * 0.73, 0.17, 0, 0.16, 0.13, 1.16, 0x555163)
      track.box(side * 0.73, 0.245, 0, 0.16, 0.042, 1.15, 0xb2a8a0)
      track.box(side * 0.91, 0.145, 0, 0.09, 0.07, 0.09, 0x3e3842)
    }
    const part = track.mesh(scene)
    part.position.set(x, ground(x, z), z)
    part.rotation.y = Math.atan((board * 10) / 13)
    if (z >= railEnd || ground(x, z + 0.9) > 0) break
  }
  function fence(x, z, n, alongZ = false) {
    for (let j = 0; j <= n; j++) {
      const X = x + (alongZ ? 0 : j * 1.65),
        Z = z + (alongZ ? j * 1.65 : 0),
        Y = ground(X, Z)
      built.box(X, Y + 0.65, Z, 0.23, 1.3, 0.23, 0xd2bb9e, 'post')
      built.box(X, Y + 1.31, Z, 0.25, 0.06, 0.25, 0xd49b61)
      if (j < n && ground(X + (alongZ ? 0 : 1.65), Z + (alongZ ? 1.65 : 0)) === Y)
        for (const y of [0.45, 0.96])
          built.box(
            X + (alongZ ? 0 : 0.825),
            Y + y,
            Z + (alongZ ? 0.825 : 0),
            alongZ ? 0.12 : 1.68,
            0.17,
            alongZ ? 1.68 : 0.12,
            0xe0bfa2,
            'timber',
          )
      obstacle(X, Z, 0.25, 0.25, 1.31, Y)
    }
  }
  fence(-6.15, -5.7, 3, true)
  fence(-3.5, -9.5, 2)
  fence(9, -6.85, 3, true)
  fence(-6, 12, 3)
  function crate(x, z) {
    const y = ground(x, z)
    built.box(x, y + 0.49, z, 0.97, 0.98, 0.97, 0xc7ad97, 'post')
    for (const s of [-1, 1]) {
      built.box(x + s * 0.446, y + 0.5, z, 0.12, 0.99, 1.05, 0xffffff, 'post')
      built.box(x, y + 0.5 + s * 0.415, z, 1.05, 0.16, 1.07, 0xffffff, 'timber')
    }
    obstacle(x, z, 1, 1, 1, y)
  }
  crate(2.7, -9.6)
  crate(2.42, -8.43)
  crate(9.5, -8.95)
  for (const [x, z] of [
    [-4.6, -2.3],
    [9, 1.5],
    [-7, 8],
    [3, 13],
  ]) {
    const y = ground(x, z)
    built.box(x, y + 0.85, z, 0.23, 1.7, 0.23, 0xffffff, 'post')
    lamp(x, y + 1.95, z, false)
    obstacle(x, z, 0.26, 0.26, 2, y)
  }
  pine(-5.68, -2.96, 5.6)
  built.mesh(scene)
  lamps.mesh(scene, lightMat, false)
  const tunnel = buildTunnel(scene, obstacle)
  scene.userData.passage = makePassage(scene, lid.mesh(scene))
  const depths = makeDepths(scene, obstacle)
  return function animateSky(camera, t) {
    mountains.visible = camera.position.z > -15.5
    tunnel(camera, t)
    depths(camera, t)
    sky.position.copy(camera.position)
    cloudMesh.position.x = sin(t * 0.014) * 6
  }
}
