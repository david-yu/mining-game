import { lowerLimit } from './underworld.js'
import { caveRoof } from './tunnel.js'
import { vec, cos, sin, max, min, hypot, abs, floor, clamp } from './blocks.js'
import { ground, solids, canopies } from './world.js'

export const flatDistance = (a, b) => hypot(a.x - b.x, a.z - b.z)
export function floorAt(x, z, r = 0, enemy = false, y = 0) {
  let h = max(ground(x + r, z + r), ground(x + r, z - r), ground(x - r, z + r), ground(x - r, z - r))
  for (const box of solids) {
    if (box.enemyOnly && !enemy) continue
    if (box.roof && y < box.top - 0.15) continue
    if (box.block && box.base >= y + 2.25) continue
    if (abs(x - box.x) < box.w + r && abs(z - box.z) < box.d + r) h = max(h, box.top)
  }
  return h
}
export function walk(pos, dx, dz, step, r = 0.29, enemy = false) {
  const x = clamp(pos.x + dx, -15.55, 15.55)
  if (floorAt(x, pos.z, r, enemy, pos.y) <= pos.y + step) pos.x = x
  const z = clamp(pos.z + dz, lowerLimit + 0.3, 15.55)
  if (floorAt(pos.x, z, r, enemy, pos.y) <= pos.y + step) pos.z = z
}
export function clearSight(a, b) {
  const steps = Math.ceil(flatDistance(a, b) * 2.6)
  for (let i = 1; i < steps; i++) {
    const k = i / steps
    if (ground(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k) > a.y + 1.4 + (b.y - a.y) * k) return false
  }
  return true
}

// The rocklings share a shortest-path field and hop over low obstacles.
const size = 32,
  center = 16,
  depth = -lowerLimit
const idx = (x, z) => (floor(z) + depth) * size + floor(x) + center
const gridX = (i) => (i % size) - center + 0.5
const gridZ = (i) => floor(i / size) - depth + 0.5
const adjacent = [-size, size, -1, 1]
export function routes() {
  const cost = new Int16Array(size * (center + depth))
  const heights = new Float32Array(cost.length)
  function refresh() {
    for (let i = 0; i < heights.length; i++) heights[i] = floorAt(gridX(i), gridZ(i), 0.18, true)
  }
  refresh()
  function calculate(target) {
    cost.fill(9999)
    const start = idx(target.x, target.z)
    cost[start] = 0
    const queue = [start]
    for (let j = 0; j < queue.length; j++) {
      const i = queue[j]
      for (const delta of adjacent) {
        const k = i + delta
        if (cost[k] !== 9999 || abs(gridX(i) - gridX(k)) > 1 || heights[i] - heights[k] > 1.55) continue
        cost[k] = cost[i] + 1
        queue.push(k)
      }
    }
  }
  function direction(pos, player) {
    const current = idx(pos.x, pos.z)
    const target = player.clone().sub(pos)
    target.y = 0
    const length = target.length()
    if (length < 1.7) return target.normalize()
    target.normalize()
    let last = pos.y
    for (let s = 0.24; s < length; s += 0.37) {
      const h = floorAt(pos.x + target.x * s, pos.z + target.z * s, 0.14, true)
      if (h > last + 1.5) {
        let best = current
        for (const d of adjacent) {
          const i = current + d
          if (abs(gridX(i) - gridX(current)) > 1 || heights[i] - heights[current] > 1.55) continue
          if (cost[i] < cost[best]) best = i
        }
        if (best !== current) target.set(gridX(best) - pos.x, 0, gridZ(best) - pos.z).normalize()
        break
      }
      last = h
    }
    return target
  }
  return { calculate, direction, refresh }
}

export function chaseCamera(camera) {
  let zoom = 1
  const focus = vec(),
    offset = vec(),
    cursor = vec()
  return (pos, yaw, pitch, shake, dt, reset = false) => {
    const narrow = clamp(camera.aspect / 1.54, 0.44, 1)
    const radius = 5.42 + 0.84 * (1 - narrow)
    const side = 1.52 * narrow * (pos.z < -46 ? 1 : 1 - 0.51 * clamp((-pos.z - 9) / 4, 0, 1))
    offset.set(
      cos(yaw) * side + sin(yaw) * cos(pitch) * radius,
      sin(pitch) * radius,
      cos(yaw) * cos(pitch) * radius - sin(yaw) * side,
    )
    focus.copy(pos)
    focus.y += 2.047
    let free = 1
    for (let t = 0.06; t <= 1.02; t += 0.04) {
      cursor.copy(focus).addScaledVector(offset, t)
      const { x, y, z } = cursor
      if (
        floorAt(x, z, 0.11, false, y) > y - 0.18 ||
        ((z < -16 || (z < -10.4 && x > 3.1 && x < 8.9)) && y >= caveRoof(z) - 0.6) ||
        canopies.some((c) => y > c.bottom && y < c.top && abs(x - c.x) < c.r && abs(z - c.z) < c.r)
      ) {
        free = max(0.08, t - 0.058)
        break
      }
    }
    zoom = reset ? free : min(free, zoom + dt * 1.9)
    camera.position.copy(focus).addScaledVector(offset, zoom)
    const q = () => shake * (Math.random() - 0.5)
    camera.position.add(vec(q(), q(), q()))
    camera.rotation.set(-pitch - q() * 0.055, yaw + q() * 0.075, 0, 'YXZ')
    camera.updateMatrixWorld()
    return zoom
  }
}
