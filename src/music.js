import { parseMidi } from 'midi-file'

// Crystal Rush uses a single tempo and a small General MIDI instrument set.
// Render a stereo buffer once so animation frame rate can't affect the beat.
const rate = 24000,
  tau = 2 * Math.PI
const { sin, exp, min, max } = Math
const patches = {
  80: [0.133, 0.07], // square lead
  38: [0.213, 0], // synth bass
  5: [0.072, -0.45], // electric piano
  62: [0.074, 0.36], // brass
  10: [0.059, 0.54], // music box
}

function sample(program, note) {
  const drums = program === -1
  const count = rate * (drums ? 1 : 1.3)
  const data = new Float32Array(count)
  const freq = 440 * 2 ** ((note - 69) / 12)
  let seed = 39,
    previous = 0,
    lp = 0
  for (let j = 0; j < count; j++) {
    const t = j / rate
    if (drums) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const noise = seed / 2147483648 - 1,
        bright = noise - previous
      lp += 0.42 * (noise - lp)
      previous = noise
      if (note === 36) {
        data[j] =
          0.43 * exp(-14 * t) * sin(tau * (54 * t + 1.95 * (1 - exp(-56 * t)))) +
          0.167 * exp(-395 * t) * noise
      } else if (note === 38) {
        data[j] =
          0.22 * exp(-23 * t) * sin(1230 * t) +
          0.32 * exp(-17 * t) * (noise - lp) +
          0.17 * exp(-10 * t) * lp
      } else if (note === 42 || note === 46 || note === 49) {
        data[j] = bright * exp(-(note === 42 ? 58 : note === 46 ? 15 : 5) * t) * 0.116
      } else {
        data[j] =
          0.227 * exp(-13 * t) * sin(tau * (freq * t + 1.1 * (1 - exp(-37 * t)))) +
          0.04 * noise * exp(-30 * t)
      }
      continue
    }
    const phase = t * tau * freq
    let wave
    if (program === 80) {
      const p = phase + 0.12 * sin(34 * t) * min(t * 5, 1)
      wave =
        (sin(p) + 0.27 * sin(p * 3) + 0.13 * sin(p * 5) + 0.14 * sin(p * 1.994)) *
        (0.76 + 0.22 * exp(-12 * t))
    } else if (program === 38) {
      wave =
        sin(phase + 0.43 * exp(-16 * t) * sin(phase * 2)) +
        0.37 * sin(phase * 2) +
        0.36 * exp(-18 * t) * sin(3 * phase)
    } else if (program === 5) {
      wave = exp(-4 * t) * sin(phase + 1.55 * exp(-14 * t) * sin(phase * 3.008))
    } else if (program === 62) {
      wave = (sin(phase) + 0.5 * sin(phase * 2.006) + 0.27 * sin(phase * 2.982)) * min(t * 49, 1)
    } else {
      wave = exp(-6 * t) * (sin(phase) + 0.48 * sin(phase * 2.71))
    }
    data[j] = wave * min(1, t * 270)
  }
  return data
}

export function renderTheme(bytes) {
  const { header, tracks } = parseMidi(bytes)
  const tempo = tracks[0].find((e) => e.type === 'setTempo').microsecondsPerBeat
  const ticks = tracks[0].reduce((sum, e) => sum + e.deltaTime, 0)
  const frames = Math.round((ticks * tempo * rate) / 1e6 / header.ticksPerBeat)
  const left = new Float32Array(frames),
    right = new Float32Array(frames)
  const bank = new Map()
  const delay = Math.round((rate * tempo * 0.75) / 1e6)
  function play(program, note, velocity, start, duration) {
    const key = program * 128 + note
    if (!bank.has(key)) bank.set(key, sample(program, note))
    const data = bank.get(key)
    const [level, pan] = patches[program] || [1, 0]
    const gain = (level * velocity) / 110
    const release = program === 5 || program === 10 ? 0.17 : 0.031
    const count = program === -1 ? data.length : min(data.length, duration + Math.round(rate * release))
    for (let j = 0; j < count; j++) {
      const k = (start + j) % frames
      const v = data[j] * gain * (program === -1 ? 1 : min(1, (count - j) / (rate * release)))
      left[k] += v * (1 - pan)
      right[k] += v * (1 + pan)
      if (program === 80 || program === 10) {
        left[(k + delay) % frames] += v * 0.218
        right[(k + 2 * delay) % frames] += v * 0.148
      }
    }
  }
  for (const track of tracks.slice(1)) {
    let time = 0,
      instrument = 0
    const held = new Map()
    for (const event of track) {
      time += event.deltaTime
      const frame = Math.round((time * frames) / ticks)
      if (event.type === 'programChange') instrument = event.programNumber
      if (event.type === 'noteOn') {
        if (!held.has(event.noteNumber)) held.set(event.noteNumber, [])
        held.get(event.noteNumber).push({ frame, velocity: event.velocity })
      }
      if (event.type === 'noteOff') {
        const start = held.get(event.noteNumber).shift()
        play(
          event.channel === 9 ? -1 : instrument,
          event.noteNumber,
          start.velocity,
          start.frame,
          frame - start.frame,
        )
      }
    }
  }
  let peak = 0.001
  for (let i = 0; i < frames; i++) peak = max(peak, Math.abs(left[i]), Math.abs(right[i]))
  for (let i = 0; i < frames; i++) {
    left[i] *= 0.88 / peak
    right[i] *= 0.88 / peak
  }
  return { rate, left, right }
}
