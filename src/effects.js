import * as T from 'three'
import { vec, glow, cos, sin, PI, max, min } from './blocks.js'
import { ground } from './world.js'

export function effects(scene) {
  const capacity = 360
  const mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), capacity)
  mesh.frustumCulled = false
  mesh.count = 0
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  const cube = new T.Object3D(),
    color = new T.Color()
  const particles = [],
    flashes = []
  function burst(pos, palette, count, speed, size, gravity = 12, life = 0.61) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * PI * 2,
        s = speed * (0.2 + Math.random() * 0.8)
      const duration = life * (0.65 + Math.random() * 0.6)
      particles.push({
        pos: pos.clone(),
        v: vec(s * cos(angle), s * (Math.random() * 1.32 + 0.25), s * sin(angle)),
        gravity,
        size: size * (0.42 + Math.random() * 0.85),
        life: duration,
        maxLife: duration,
        color: palette[i % palette.length],
      })
    }
    if (particles.length > capacity) particles.splice(0, particles.length - capacity)
  }
  function absorb(ore, miner, diamond = false) {
    const start = ore.clone().add(vec(0, 1.36, 0))
    for (let j = 0; j < 11; j++) {
      const travel = 0.26 + j * 0.018
      particles.push({
        pos: start.clone(),
        start,
        miner,
        size: j % 3 === 0 ? 0.135 : 0.07,
        life: travel,
        maxLife: travel,
        color: diamond ? (j % 2 ? 0x74ffff : 0x0bdfff) : j % 2 ? 0xffbd61 : 0xff383a,
      })
    }
    if (particles.length > capacity) particles.splice(0, particles.length - capacity)
  }
  function explode(pos) {
    burst(pos, [0xffbd32, 0xfff3bb, 0xff8427, 0xff5734], 66, 5.1, 0.36, 15, 0.52)
    burst(pos, [0x625367, 0x3c3549, 0x826a72], 23, 2.65, 0.55, 2, 0.63)
    const spark = glow(scene, pos.x, pos.y + 0.43, pos.z, 7.5, 0xff9020, 1)
    flashes.push({ spark, t: 0.32 })
  }
  function clear() {
    for (const { spark } of flashes) {
      scene.remove(spark)
      spark.material.dispose()
    }
    flashes.length = particles.length = mesh.count = 0
  }
  function tick(dt) {
    for (let i = flashes.length - 1; i >= 0; i--) {
      const flash = flashes[i]
      flash.t -= dt
      flash.spark.material.opacity = flash.t * 4
      if (flash.t <= 0) {
        scene.remove(flash.spark)
        flash.spark.material.dispose()
        flashes.splice(i, 1)
      }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.life -= dt
      if (p.life <= 0) {
        particles.splice(i, 1)
        continue
      }
      if (p.miner) {
        const t = 1 - p.life / p.maxLife
        p.pos.lerpVectors(p.start, p.miner, t)
        p.pos.y += 1.8 * sin(t * PI) + t
        continue
      }
      p.v.y -= dt * p.gravity
      p.pos.addScaledVector(p.v, dt)
      const y = ground(p.pos.x, p.pos.z)
      if (p.pos.y < y && p.v.y < 0) {
        p.pos.y = y
        p.v.y *= -0.21
      }
    }
    mesh.count = particles.length
    particles.forEach((p, i) => {
      cube.position.copy(p.pos)
      cube.scale.setScalar(p.size * min(1, max(0, (p.life / p.maxLife) * 1.64)))
      cube.rotation.set(p.life * 4 + i, p.life * 2 - i, 0)
      cube.updateMatrix()
      mesh.setMatrixAt(i, cube.matrix)
      mesh.setColorAt(i, color.set(p.color))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
  return { tick, burst, explode, clear, absorb }
}
