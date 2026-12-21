import { equipment } from './diamonds.js'
import {
  Batch,
  vec,
  group,
  shadow,
  glow,
  lightMat,
  random,
  sin,
  cos,
  PI,
  max,
  min,
  abs,
  floor,
} from './blocks.js'
import { ground, obstacle, veins } from './world.js'

export function miner(scene) {
  const root = group(scene),
    body = group(root)
  const sole = 0x2c2332,
    leather = 0x7d3d25,
    belt = 0x462639,
    skin = 0xf9a567
  const hair = 0x452332,
    hair2 = 0x643335,
    cloth = 0x158c98,
    pants = 0x263756,
    brass = 0xffb432
  const limbs = [],
    arms = []
  for (const s of [-1, 1]) {
    const leg = group(body, s * 0.179, 0.652, 0),
      arm = group(body, s * 0.485, 1.207, 0)
    limbs.push(leg)
    arms.push(arm)
    new Batch()
      .box(0, -0.187, 0, 0.324, 0.413, 0.39, pants)
      .box(0, -0.427, 0.008, 0.34, 0.245, 0.403, leather)
      .box(0, -0.344, 0.008, 0.354, 0.09, 0.411, 0xad582b)
      .box(0, -0.524, -0.037, 0.348, 0.14, 0.5, 0x603126)
      .box(0, -0.6, -0.037, 0.364, 0.1, 0.512, sole)
      .box(0, -0.452, 0.214, 0.179, 0.078, 0.022, 0x482633)
      .mesh(leg)
    new Batch()
      .box(0, -0.092, 0, 0.286, 0.338, 0.414, cloth)
      .box(0, -0.215, 0, 0.305, 0.1, 0.43, 0x41b4b3)
      .box(0, -0.356, 0, 0.258, 0.189, 0.336, skin)
      .box(0, -0.508, 0, 0.29, 0.221, 0.35, leather)
      .box(0, -0.435, 0, 0.313, 0.085, 0.37, 0xb76328)
      .box(-s * 0.082, -0.508, -0.177, 0.15, 0.105, 0.09, 0x9f4829)
      .mesh(arm)
  }
  const torso = new Batch()
  torso
    .box(0, 0.956, 0, 0.693, 0.692, 0.471, cloth)
    .box(0, 0.667, 0, 0.72, 0.129, 0.5, belt)
    .box(0, 0.667, -0.256, 0.142, 0.105, 0.04, brass)
    .box(0, 0.858, -0.228, 0.48, 0.282, 0.057, pants)
  for (const s of [-1, 1]) {
    torso
      .box(s * 0.199, 1.103, -0.24, 0.093, 0.354, 0.064, pants)
      .box(s * 0.199, 0.99, -0.28, 0.058, 0.066, 0.04, brass)
      .box(s * 0.229, 1.213, 0.21, 0.096, 0.239, 0.14, leather)
  }
  // Leather rucksack with side pockets, rolled bedroll and twin buckles.
  torso
    .box(0, 0.957, 0.36, 0.573, 0.571, 0.311, 0x562a26)
    .box(0, 0.962, 0.41, 0.524, 0.5, 0.27, 0xad5424)
    .box(0, 0.972, 0.552, 0.512, 0.06, 0.048, 0x572734)
    .box(0, 1.089, 0.542, 0.553, 0.175, 0.069, 0xd9792d)
    .box(0, 1.234, 0.407, 0.712, 0.139, 0.232, 0xffb34f)
  for (const s of [-1, 1])
    torso
      .box(s * 0.303, 0.904, 0.345, 0.108, 0.271, 0.233, leather)
      .box(s * 0.303, 0.998, 0.345, 0.119, 0.088, 0.251, 0xc4672d)
      .box(s * 0.156, 0.96, 0.57, 0.068, 0.47, 0.055, leather)
      .box(s * 0.156, 1.232, 0.408, 0.077, 0.165, 0.255, 0x79402a)
      .box(s * 0.156, 0.979, 0.604, 0.096, 0.096, 0.03, brass)
      .box(s * 0.156, 0.979, 0.624, 0.047, 0.04, 0.012, belt)
  torso
    .box(0, 1.318, 0, 0.792, 0.194, 0.614, 0xe73124)
    .box(0, 1.278, -0.308, 0.51, 0.149, 0.056, 0xb91322)
    .box(-0.327, 1.302, 0.287, 0.198, 0.164, 0.173, 0xff4725)
    .mesh(body)
  const tail = group(body, -0.326, 1.31, 0.36)
  new Batch()
    .box(-0.079, -0.14, 0.115, 0.197, 0.354, 0.093, 0xe82021)
    .box(-0.15, -0.34, 0.114, 0.155, 0.125, 0.084, 0xb61620)
    .box(0.025, -0.084, 0.049, 0.142, 0.244, 0.092, 0xff3725)
    .mesh(tail)
  const head = group(body, 0, 1.36, 0)
  const h = new Batch()
  h.box(0, 0.342, 0, 0.804, 0.664, 0.741, skin)
    .box(0, 0.369, 0.203, 0.852, 0.572, 0.412, hair)
    .box(0, 0.526, 0, 0.862, 0.322, 0.813, hair)
    .box(0, 0.207, -0.395, 0.154, 0.109, 0.103, 0xcb6842)
    .box(0, 0.077, -0.333, 0.601, 0.158, 0.109, hair2)
    .box(0, 0.107, -0.391, 0.226, 0.046, 0.05, 0x351e29)
  for (const s of [-1, 1]) {
    h.box(s * 0.161, 0.319, -0.377, 0.104, 0.151, 0.037, sole)
      .box(s * 0.147, 0.353, -0.398, 0.045, 0.045, 0.022, 0xfffbe7)
      .box(s * 0.173, 0.441, -0.383, 0.206, 0.047, 0.036, hair)
      .box(s * 0.421, 0.248, -0.048, 0.127, 0.171, 0.156, skin)
      .box(s * 0.395, 0.354, -0.19, 0.072, 0.236, 0.15, hair)
      .box(s * 0.26, 0.178, 0.376, 0.166, 0.197, 0.08, hair2)
      .box(s * 0.36, 0.112, 0.29, 0.108, 0.186, 0.174, hair)
  }
  h.box(0.014, 0.128, 0.366, 0.206, 0.23, 0.115, hair)
    .box(-0.139, 0.283, 0.41, 0.12, 0.147, 0.03, hair2)
    .box(0.05, 0.42, 0.412, 0.204, 0.149, 0.026, hair2)
    .box(0, 0.524, -0.038, 1.021, 0.105, 1.012, 0xff9d0d)
    .box(0, 0.596, 0.005, 0.931, 0.117, 0.88, 0xc2660d)
    .box(0, 0.718, 0.005, 0.899, 0.203, 0.842, 0xffb80d)
    .box(0, 0.835, 0.005, 0.746, 0.107, 0.719, 0xffce25)
    .box(0, 0.877, 0.005, 0.166, 0.072, 0.754, 0xffdf43)
    .box(0, 0.622, 0.008, 0.953, 0.107, 0.897, 0x563033)
    .box(0, 0.62, 0.463, 0.304, 0.109, 0.043, 0x352437)
    .box(0, 0.63, 0.487, 0.18, 0.053, 0.019, 0xffb51a)
    .box(0, 0.687, -0.473, 0.33, 0.311, 0.16, 0x303046)
    .box(0, 0.687, -0.571, 0.257, 0.231, 0.068, 0xffc74c)
  for (const s of [-1, 1])
    h.box(s * 0.471, 0.604, -0.021, 0.073, 0.15, 0.193, 0x373046)
      .box(s * 0.507, 0.604, -0.021, 0.048, 0.08, 0.089, 0xacb9bb)
      .box(s * 0.31, 0.801, 0.037, 0.068, 0.126, 0.646, 0xffc419)
  h.mesh(head)
  new Batch().box(0, 0.688, -0.614, 0.186, 0.158, 0.031, 0xfffee0).mesh(head, lightMat, false)

  const tool = group(arms[1], 0.069, -0.54, -0.095)
  const pick = new Batch()
  pick
    .box(0, 0.237, 0, 0.097, 1.137, 0.102, 0x652d1e)
    .box(0.024, 0.321, 0, 0.083, 0.956, 0.105, 0xc57027)
    .box(0, -0.29, 0, 0.118, 0.119, 0.123, belt)
    .box(0, 0.584, 0, 0.134, 0.141, 0.148, brass)
    .box(0, 0.712, 0, 0.632, 0.178, 0.161, 0x34415b)
    .box(0, 0.765, 0, 0.55, 0.094, 0.175, 0xb0d6dd)
    .box(0, 0.705, 0, 0.176, 0.21, 0.206, 0xf2a129)
    .box(0, 0.733, 0.107, 0.076, 0.09, 0.033, 0xffdc58)
  for (const s of [-1, 1])
    pick
      .box(s * 0.34, 0.644, 0, 0.166, 0.189, 0.146, 0x48556c)
      .box(s * 0.334, 0.688, 0, 0.148, 0.081, 0.161, 0x98bfce)
      .box(s * 0.433, 0.547, 0, 0.116, 0.17, 0.127, 0x627a94)
      .box(s * 0.486, 0.44, 0, 0.093, 0.179, 0.126, 0xc2e4ea)
  const pickMesh = pick.mesh(tool)
  tool.rotation.order = 'ZXY'
  tool.rotation.set(0.09, 0.08, -0.37)
  const stick = dynamite(arms[1])
  stick.position.set(0, -0.423, -0.16)
  stick.scale.setScalar(0.86)
  const shade = shadow(scene, 0, 0, 0, 1.64, 1.14, 0.69)
  const equip = equipment(arms[0], arms[1], root)
  function update(t, pace, jump, mine, toss, look, state = {}, slash = 0, block = 0, climbing = false) {
    const wave = sin(t * 11) * pace
    body.position.y = abs(wave) * 0.067
    body.rotation.z = sin(t * 5.5) * pace * 0.033
    body.rotation.x = -pace * 0.085 - mine * 0.106
    head.position.y = 1.36 + sin(t * 2.91) * 0.011
    head.rotation.y = look
    head.rotation.x = -mine * 0.22
    limbs[0].rotation.x = 0.72 * wave - jump * 0.43
    limbs[1].rotation.x = -0.72 * wave + jump * 0.51
    arms[0].rotation.x = -0.68 * wave + 0.1 + jump * 0.41
    arms[1].rotation.x = 0.38 * wave + 0.13 + mine * 1.87 + toss * 2.22
    arms[1].rotation.z = 0.13 + mine * 0.28
    tail.rotation.x = -0.38 - 0.32 * pace + sin(4 * t) * 0.127
    tail.rotation.z = -0.38 + sin(3 * t) * 0.139
    stick.visible = toss > 0.04
    pickMesh.visible = !stick.visible && (!state.sword || mine > 0)
    arms[1].rotation.x += slash * 1.28
    arms[1].rotation.y = slash * 0.91
    arms[0].rotation.x += block * 1.08
    if (climbing) {
      arms[0].rotation.x = 1.8 - 0.54 * wave
      arms[1].rotation.x = 1.8 + 0.54 * wave
      limbs[0].rotation.x = 0.38 + 0.39 * wave
      limbs[1].rotation.x = 0.38 - 0.39 * wave
      pickMesh.visible = stick.visible = false
    }
    equip(
      state.sword,
      state.shield && !climbing,
      climbing || stick.visible || pickMesh.visible,
      slash,
      block,
      t,
    )
    shade.position.set(
      root.position.x,
      ground(root.position.x, root.position.z) + 0.024,
      root.position.z,
    )
  }
  return { root, update }
}

export function dynamite(parent) {
  const obj = group(parent)
  const b = new Batch()
  for (const [x, z] of [
    [-0.091, 0.06],
    [0.091, 0.06],
    [0, -0.093],
  ]) {
    b.box(x, 0, z, 0.16, 0.635, 0.16, 0xdb1324)
      .box(x + 0.06, 0.014, z + 0.08, 0.044, 0.559, 0.01, 0xff6340)
      .box(x, 0.31, z, 0.143, 0.039, 0.142, 0xfc563f)
  }
  b.box(0, 0.148, 0, 0.37, 0.082, 0.342, 0x302039)
    .box(0, -0.148, 0, 0.37, 0.082, 0.342, 0x302039)
    .box(0, 0.379, 0, 0.046, 0.128, 0.047, 0x2f2333)
    .box(0.048, 0.439, 0, 0.121, 0.052, 0.047, 0x2f2333)
    .mesh(obj)
  new Batch().box(0.133, 0.44, 0, 0.095, 0.104, 0.107, 0xffd431).mesh(obj, lightMat, false)
  glow(obj, 0.133, 0.452, 0, 0.89, 0xff750d, 0.91)
  return obj
}

export function rockling(scene, index) {
  const root = group(scene),
    body = group(root)
  const legs = []
  const skin = 0x208440,
    dark = 0x104328,
    moss = 0x57c743,
    lime = 0x9aed51
  const b = new Batch(),
    eyes = new Batch()
  // The horned head rests on a stack of articulated, mossy stone plates.
  b.box(0, 1.52, 0, 1.16, 0.905, 0.933, skin)
    .box(0, 1.51, -0.143, 1.067, 0.79, 0.753, 0x389f3f)
    .box(0, 1.51, 0.453, 1.023, 0.658, 0.158, 0x6dce4a)
    .box(0, 2.011, -0.033, 0.862, 0.134, 0.806, moss)
    .box(0.051, 2.098, -0.063, 0.372, 0.12, 0.429, lime)
    .box(0, 1.338, 0.546, 0.432, 0.124, 0.068, 0x123d26)
    .box(0, 0.826, 0, 0.841, 0.592, 0.663, dark)
    .box(0, 0.697, 0, 0.96, 0.18, 0.798, 0x258048)
    .box(0, 0.935, 0, 1.035, 0.216, 0.837, 0x32ac46)
    .box(0, 1.008, 0.429, 0.32, 0.177, 0.071, 0x73d647)
  for (const s of [-1, 1]) {
    const leg = group(root, s * 0.306, 0.61, 0)
    new Batch()
      .box(0, -0.192, 0, 0.34, 0.496, 0.413, dark)
      .box(s * 0.03, -0.38, 0.042, 0.37, 0.207, 0.451, 0x339f46)
      .box(s * 0.03, -0.506, 0.098, 0.417, 0.208, 0.533, 0x1a6136)
      .mesh(leg)
    legs.push(leg)
    b.box(s * 0.623, 0.964, -0.016, 0.296, 0.66, 0.49, 0x208046)
      .box(s * 0.651, 1.246, 0.033, 0.357, 0.304, 0.505, moss)
      .box(s * 0.662, 0.659, 0.097, 0.361, 0.289, 0.53, dark)
      .box(s * 0.47, 1.86, 0.406, 0.228, 0.306, 0.282, moss)
      .box(s * 0.34, 1.932, 0.5, 0.271, 0.156, 0.126, lime)
      .box(s * 0.11, 1.842, 0.506, 0.219, 0.131, 0.126, 0x399c39)
      .box(s * 0.204, 1.754, 0.544, 0.197, 0.107, 0.073, 0x206c31)
      .box(s * 0.424, 2.075, 0.098, 0.238, 0.228, 0.269, dark)
      .box(s * 0.537, 2.189, 0.087, 0.229, 0.228, 0.24, 0xffad46)
      .box(s * 0.609, 2.312, 0.066, 0.14, 0.18, 0.163, 0xffdf83)
      .box(s * 0.306, 1.274, 0.529, 0.147, 0.177, 0.126, 0xfff1cc)
      .box(s * 0.215, 1.192, 0.446, 0.272, 0.122, 0.132, 0x298339)
    eyes
      .box(s * 0.279, 1.55, 0.564, 0.295, 0.18, 0.075, 0x000000)
      .box(s * 0.359, 1.652, 0.564, 0.136, 0.095, 0.075, 0x000000)
  }
  b.mesh(body)
  eyes.mesh(body, lightMat, false)
  const shade = shadow(root, 0, 0.003, 0, 2.07, 1.39, 0.64)
  function update(t, moving, attack) {
    const p = t * 4.75 + index * 4,
      step = sin(p * 2.5)
    body.position.y = 0.025 * sin(p) + moving * 0.084 * abs(step)
    body.rotation.z = 0.038 * sin(p) + moving * 0.09 * step
    body.rotation.x = attack * 0.245
    body.scale.y = 1 + 0.025 * cos(p) - 0.084 * attack
    legs[0].rotation.x = step * moving * 0.76
    legs[1].rotation.x = -legs[0].rotation.x
    shade.position.y = ground(root.position.x, root.position.z) - root.position.y + 0.02
  }
  return { root, update }
}

export function makeVeins(scene) {
  const r = random(70191)
  return veins.map(([x, z], index) => {
    const y = ground(x, z)
    const root = group(scene, x, y, z)
    if (index % 2) root.rotation.y = -Math.PI / 2
    shadow(root, 0, 0, 0, 3.2, 2.5, 0.53)
    const b = new Batch(),
      gems = new Batch(),
      shine = new Batch()
    b.box(0, 0.428, 0, 1.25, 0.877, 1.04, 0xe0e3ff, 'rock1', 0.57)
      .box(0.52, 0.235, 0.22, 0.581, 0.482, 0.945, 0xafa7ac, 'rock3', 0.63)
      .box(-0.567, 0.282, -0.125, 0.564, 0.58, 0.83, 0xb9b6be, 'rock1', 0.66)
    b.mesh(root)
    gems
      .box(0, 0.5, 0, 1.274, 0.99, 1.063, 0xffffff, 'ore', 0.8)
      .box(-0.536, 0.313, -0.1, 0.714, 0.662, 0.91, 0xffffff, 'ore')
      .box(0.511, 0.293, 0.232, 0.632, 0.591, 0.956, 0xffffff, 'ore')
    for (const [u, v, w, h] of [
      [-0.29, -0.163, 0.382, 0.85],
      [0.105, 0.154, 0.313, 0.517],
      [0.3, -0.198, 0.22, 0.391],
      [-0.32, 0.274, 0.187, 0.361],
      [0.687, 0.419, 0.19, 0.81],
    ]) {
      const H = h + 0.04 * r(),
        base = 0.94 - (u > 0.6 ? 0.381 : 0)
      gems.box(u, base + H * 0.417, v, w, H * 0.89, w, 0xdb0423)
      shine
        .box(u, base + H * 0.61, v, w * 1.014, H * 0.489, w * 1.014, 0xff2132)
        .box(u, base + H * 0.895, v, w * 0.682, H * 0.185, w * 0.682, 0xff6550)
        .box(u, base + H * 0.995, v, w * 0.344, H * 0.098, w * 0.344, 0xffc57b)
        .box(u - w * 0.211, base + H * 0.622, v + 0.52 * w, w * 0.198, H * 0.43, 0.024, 0xff9577)
        .box(u + 0.52 * w, base + H * 0.693, v + w * 0.261, 0.023, H * 0.31, w * 0.201, 0xff8260)
    }
    const active = group(root)
    gems.mesh(active)
    shine.mesh(active, lightMat, false)
    const halo = glow(active, 0, 1.36, 0.291, 2.86, 0xff1421, 0.23)
    const bb = new Batch()
    for (let i = 0; i < 7; i++)
      bb.box(r() * 1.42 - 0.71, r() * 0.822 + 1, r() - 0.5, 0.049, 0.054, 0.052, 0xff6b3c)
    const motes = bb.mesh(active, lightMat, false)
    obstacle(x, z, 1.55, 1.21, 1.04, y)
    function update(t) {
      halo.material.opacity = 0.22 + 0.056 * sin(t * 3 + index)
      motes.position.y = 0.118 * sin(t * 2 + index) + 0.1
      motes.rotation.y = t * 0.51
    }
    return { root, kind: 'ore', active, update, charges: 3, timer: 0 }
  })
}
