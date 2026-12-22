import * as T from 'three'
import { vec, clamp, sin, abs, hypot, min, max } from './blocks.js'
import { floorAt, flatDistance } from './motion.js'
import { lowerLimit } from './underworld.js'
import { ground } from './world.js'

// A half-block grid leaves enough room for the miner between cave posts.
const n = 63,
  first = lowerLimit * 2 + 1,
  count = n * (32 - first)
const col = (i) => i % n
const cell = (x, z) =>
  Math.round(clamp(z * 2, first, 31) - first) * n + Math.round(clamp(x * 2, -31, 31)) + 31
const xAt = (i) => (col(i) - 31) * 0.5
const zAt = (i) => (Math.floor(i / n) + first) * 0.5
const offsets = [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1]

function pathFinder() {
  const heights = Float32Array.from({ length: count }, (_, i) => floorAt(xAt(i), zAt(i), 0.32))
  const previous = new Int16Array(count),
    cost = new Float32Array(count)
  function find(origin, goal) {
    const start = cell(origin.x, origin.z),
      end = cell(goal.x, goal.z)
    let best = start,
      bestDist = Infinity
    cost.fill(Infinity)
    cost[start] = 0
    previous[start] = -1
    const queue = [start]
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const i = queue[cursor]
      const d =
        hypot(xAt(i) - goal.x, zAt(i) - goal.z) + max(0, heights[i] - ground(goal.x, goal.z)) * 0.84
      if (d < bestDist) {
        best = i
        bestDist = d
      }
      const y = i === start ? origin.y : heights[i]
      for (const offset of offsets) {
        const j = i + offset
        if (j < 0 || j >= count || abs(col(j) - col(i)) > 1) continue
        const diagonal = abs(offset) !== 1 && abs(offset) !== n
        const step = heights[j] - y
        if (step > 1.35) continue
        if (diagonal) {
          const dx = col(j) - col(i)
          if (max(heights[i + dx], heights[j - dx]) > max(y, heights[j]) + 0.1) continue
        }
        const newCost = cost[i] + (diagonal ? 1.414 : 1) + (step > 0.15 ? 5 : 0)
        if (cost[j] <= newCost + 0.001) continue
        previous[j] = i
        cost[j] = newCost
        queue.push(j)
      }
    }
    if (heights[end] <= ground(goal.x, goal.z) + 0.15 && Number.isFinite(cost[end])) best = end
    const route = []
    for (let i = best; i !== start; i = previous[i]) route.push(vec(xAt(i), heights[i], zAt(i)))
    return route.reverse()
  }
  return find
}

export function navigation(scene) {
  let plan = pathFinder()
  const ray = new T.Raycaster()
  const marker = new T.Mesh(
    new T.RingGeometry(0.34, 0.415, 16),
    new T.MeshBasicMaterial({ color: 0xffe768, depthWrite: false, side: T.DoubleSide }),
  )
  marker.rotation.x = -Math.PI / 2
  scene.add(marker)
  marker.visible = false
  let path = [],
    target = null,
    timeout = 0,
    refresh = 0,
    lastPoint = vec(),
    lastPos = vec()
  function pick(point, camera, hero, building = false) {
    ray.setFromCamera(point, camera)
    const objects = []
    // The visible glow stays clickable as the gem bobs up and down inside it.
    let orb = null,
      orbDistance = Infinity
    const glow = new T.Sphere(vec(), 0.48),
      intersection = vec()
    scene.updateMatrixWorld()
    scene.traverseVisible((o) => {
      if (!building && o.userData.subject?.kind === 'orb') {
        glow.center.copy(o.position).y += 0.98
        if (ray.ray.intersectSphere(glow, intersection)) {
          const distance = intersection.distanceTo(camera.position)
          if (distance < orbDistance) {
            orbDistance = distance
            orb = o.userData.subject
          }
        }
      }
      if (
        o.isMesh &&
        o !== marker &&
        !o.isInstancedMesh &&
        o.material.depthWrite &&
        !o.material.isShaderMaterial
      )
        objects.push(o)
    })
    for (const hit of ray.intersectObjects(objects, false)) {
      let node = hit.object,
        subject = null
      while (node && node !== hero) {
        if (node.userData.subject) {
          subject = node.userData.subject
          break
        }
        node = node.parent
      }
      if (node === hero) continue
      if (orbDistance < hit.distance) return orb
      if (building) return { subject, point: hit.point, normal: hit.face.normal }
      if (subject?.kind === 'block' || subject?.kind === 'plank')
        return { kind: 'floor', point: hit.point }
      if (subject) return subject
      const p = hit.point.clone()
      // Aim for the floor on the near side of a wall, trunk or crate.
      p.addScaledVector(ray.ray.direction, -0.1)
      if (p.x >= 4 && p.x <= 8 && p.z < -9.9 && camera.position.z > -7 && p.y < 4)
        return { kind: 'floor', point: vec(6, 0, -11.7) }
      return { kind: 'floor', point: p }
    }
    return orb
  }
  function cancel() {
    target = null
    marker.visible = false
    path = []
  }
  function go(origin, item) {
    cancel()
    if (!item) return
    target = item
    const goal = item.point || item.root.position
    path = plan(origin, goal)
    const last = path.at(-1) || origin
    marker.position.set(last.x, last.y + 0.04, last.z)
    marker.visible = path.length > 0
    lastPoint.copy(goal)
    lastPos.copy(origin)
    timeout = 0
    refresh = 0.37
  }
  function steer(game, dt) {
    if (!target) return null
    const item = target,
      p = game.pos,
      goal = item.point || item.root.position
    if (item.root && !item.root.visible) {
      cancel()
      return null
    }
    const distance = flatDistance(p, goal)
    const finish =
      item.kind === 'tree'
        ? 1.76
        : item.kind === 'ore'
          ? item.diamond
            ? 2.65
            : 2.15
          : item.kind === 'chest'
            ? 1.82
            : item.kind === 'orb'
              ? 1.05
              : item.kind === 'enemy'
                ? game.state.sword
                  ? 2.6
                  : 3.85
                : item.kind === 'dragon'
                  ? 4.8
                  : 0.26
    refresh -= dt
    if (item.root && refresh <= 0 && flatDistance(goal, lastPoint) > 0.72) go(p, item)
    while (path.length && flatDistance(p, path[0]) < 0.145) path.shift()
    if (!path.length || (distance <= finish && abs(goal.y - p.y) < 2.2)) {
      cancel()
      if (item.kind === 'tower' && distance <= 0.84) game.build.climb(item)
      if ((item.kind === 'ore' || item.kind === 'tree') && distance < 3.45) game.mine(item)
      if ((item.kind === 'enemy' || item.kind === 'dragon') && game.state.sword) game.blade(item)
      return null
    }
    const next = path[0],
      delta = next.clone().sub(p)
    delta.y = 0
    delta.normalize()
    if (next.y > p.y + 0.13 || floorAt(p.x + delta.x * 0.24, p.z + delta.z * 0.24, 0.29) > p.y + 0.13)
      game.jump()
    if (flatDistance(p, lastPos) < 0.09) timeout += dt
    else {
      timeout = 0
      lastPos.copy(p)
    }
    if (timeout > 0.92) cancel()
    marker.scale.setScalar(1 + sin(game.time * 6) * 0.14)
    return delta
  }
  return {
    go,
    refresh() {
      plan = pathFinder()
    },
    cancel,
    pick,
    steer,
    get target() {
      return target
    },
  }
}
