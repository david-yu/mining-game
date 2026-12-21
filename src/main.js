import { pauseMusic } from './sound.js'
import * as T from 'three'
import { makeWorld } from './world.js'
import { Game } from './game.js'
import { directions } from './ui.js'
import { controls } from './input.js'

const canvas = document.querySelector('#world')
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(54, innerWidth / innerHeight, 0.06, 140)
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const sky = makeWorld(scene)
const game = new Game(scene, camera)
const handleInput = controls(game, canvas)
let dirty = true,
  pixelCap = 3000000,
  slowFrames = 0
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.fov = 54 + Math.min(18, Math.max(0, (1.41 - camera.aspect) * 20))
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, 1.7, Math.sqrt(pixelCap / (innerWidth * innerHeight))),
  )
  renderer.setSize(innerWidth, innerHeight, false)
  dirty = true
}
window.addEventListener('resize', resize)
resize()
let last = 0,
  elapsed = 0
function frame(now) {
  const dt = last ? Math.min(0.105, (now - last) / 1000) : 1 / 60
  last = now
  pauseMusic(!game.canPlay || document.hidden)
  if (game.canPlay || dirty) {
    // Leave the interface at full resolution on slower graphics hardware.
    if (game.mode === 'playing' && dt > 0.045) slowFrames++
    else slowFrames = Math.max(0, slowFrames - 1)
    if (slowFrames > 26 && pixelCap > 500000) {
      const pixels = canvas.width * canvas.height
      pixelCap = Math.max(500000, Math.min(1200000, pixels * 0.69))
      slowFrames = 0
      resize()
    }
    handleInput()
    elapsed += dt
    while (elapsed >= 1 / 90) {
      game.tick(1 / 90)
      elapsed -= 1 / 90
    }
    directions(game)
    sky(camera, game.time)
    renderer.shadowMap.autoUpdate =
      game.mode !== 'ready' || dirty || renderer.info.render.frame % 10 === 0
    renderer.render(scene, camera)
    dirty = false
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
