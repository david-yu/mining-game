import themeUrl from './crystal-rush.mid?inline'
import { renderTheme } from './music.js'

const effectsLevel = 0.31
const musicLevel = 0.32
let ctx, master, music, volume
let stateChanged = () => {}
export function onAudioChange(callback) {
  stateChanged = callback
  callback()
}
export function audioReady() {
  return ctx?.state === 'running'
}

let musicOn = true,
  paused = false,
  loading = false
async function prepareMusic(context) {
  loading = true
  try {
    const response = await fetch(themeUrl)
    const bytes = new Uint8Array(await response.arrayBuffer())
    if (context !== ctx) return
    const { rate, left, right } = renderTheme(bytes)
    const buffer = ctx.createBuffer(2, left.length, rate)
    buffer.copyToChannel(left, 0)
    buffer.copyToChannel(right, 1)
    music = ctx.createBufferSource()
    music.buffer = buffer
    music.loop = true
    volume = ctx.createGain()
    music.connect(volume).connect(ctx.destination)
    volume.gain.value = 0
    updateMusic()
    music.start()
  } catch (error) {
    if (context === ctx) {
      loading = false
      music = null
    }
    console.warn('Music unavailable', error)
  }
}
function updateMusic() {
  if (!music) return
  const playing = musicOn && !paused
  volume.gain.setTargetAtTime(playing ? musicLevel : 0, ctx.currentTime, 0.016)
  music.playbackRate.setValueAtTime(playing ? 1 : 0, ctx.currentTime)
}
export function pauseMusic(value) {
  if (paused === value) return
  paused = value
  updateMusic()
}
export function toggleMusic() {
  // The first press of M should start the music even on a silent title screen.
  if (audioReady() || !musicOn) musicOn = !musicOn
  if (musicOn) unlock()
  updateMusic()
  return musicOn
}
let enabled = true
export function unlock() {
  if (!enabled && !musicOn) return
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return
  try {
    if (!ctx || ctx.state === 'closed') {
      ctx = new Audio()
      ctx.onstatechange = () => stateChanged()
      master = ctx.createGain()
      master.gain.value = enabled ? effectsLevel : 0
      master.connect(ctx.destination)
      music = null
      loading = false
    }
    // Resume within the gesture, before any asynchronous MIDI work. Mobile
    // browsers can interrupt an existing context when another app takes audio.
    if (!audioReady()) ctx.resume().catch((error) => console.warn('Audio resume failed', error))
    if (musicOn && !loading) prepareMusic(ctx)
    stateChanged()
  } catch (error) {
    console.warn('Audio unavailable', error)
  }
}
export function toggleSound() {
  enabled = !enabled
  if (enabled) unlock()
  if (master) master.gain.value = enabled ? effectsLevel : 0
  return enabled
}
export function testSound() {
  if (!enabled) toggleSound()
  else unlock()
  if (!ctx) return
  tone(523, 523, 0.3, 0.39)
  tone(659, 659, 0.32, 0.39, 'triangle', 0.13)
  tone(784, 784, 0.42, 0.39, 'triangle', 0.26)
}
function tone(from, to, duration, volume, type = 'triangle', delay = 0) {
  const start = ctx.currentTime + delay
  const osc = ctx.createOscillator(),
    gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, start)
  osc.frequency.exponentialRampToValueAtTime(to, start + duration)
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.connect(gain).connect(master)
  osc.start(start)
  osc.stop(start + duration)
}
function noise(duration, volume, cutoff) {
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain()
  src.buffer = buf
  filter.type = 'lowpass'
  filter.frequency.value = cutoff
  gain.gain.setValueAtTime(volume, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
  src.connect(filter).connect(gain).connect(master)
  src.start()
}
export function sound(name) {
  if (!ctx || !enabled) return
  switch (name) {
    case 'slash':
      noise(0.19, 0.77, 3700)
      tone(830, 110, 0.18, 0.18)
      break
    case 'gem':
      tone(1320, 1350, 0.3, 0.24)
      tone(1650, 1720, 0.34, 0.27, 'triangle', 0.083)
      break
    case 'forge':
      noise(0.19, 0.58, 2600)
      ;[659, 989, 1318, 1640].forEach((f, i) => tone(f, f, 0.38, 0.29, 'triangle', 0.099 * i))
      break
    case 'dragon':
      noise(1.8, 1.9, 373)
      tone(131, 36, 1.92, 0.56, 'sawtooth')
      break
    case 'chop':
      noise(0.24, 0.86, 1370)
      tone(269, 72, 0.235, 0.88)
      tone(117, 48, 0.36, 0.72, 'triangle', 0.082)
      break
    case 'pick':
      noise(0.17, 1.4, 1710)
      tone(340, 98, 0.2, 0.46)
      tone(1130, 780, 0.29, 0.21)
      tone(1410, 1550, 0.35, 0.17, 'triangle', 0.065)
      break
    case 'throw':
      noise(0.28, 0.49, 1700)
      tone(163, 452, 0.22, 0.31)
      break
    case 'boom':
      noise(0.85, 2.4, 1100)
      noise(0.34, 1.2, 2800)
      tone(145, 26, 0.68, 1.35, 'sine')
      break
    case 'step':
      noise(0.115, 0.48, 675)
      break
    case 'jump':
      tone(153, 420, 0.24, 0.35)
      break
    case 'ouch':
      tone(178, 48, 0.41, 0.4, 'sawtooth')
      break
    case 'empty':
      tone(119, 91, 0.14, 0.3, 'square')
      break
    case 'win':
    case 'wave':
    case 'lost': {
      const notes =
        name === 'lost'
          ? [330, 247, 196, 164]
          : name === 'wave'
            ? [523, 659, 784]
            : [392, 523, 659, 784, 1047]
      notes.forEach((hz, i) => tone(hz, hz, 0.47, 0.49, 'triangle', 0.124 * i))
    }
  }
}
