import { el } from './ui.js'
import { unlock, toggleSound } from './sound.js'
import { clamp, hypot, max, vec } from './blocks.js'

export function controls(game, canvas) {
  const keys = new Set()
  const pad = { x: 0, z: 0 }
  const input = game.input
  let drag = null,
    modeBeforePause = 'ready',
    held = null,
    tapTimer = 0
  const touch = matchMedia('(pointer: coarse)').matches
  if (touch) el('hud').classList.add('touch')
  function clear() {
    keys.clear()
    drag = held = null
    clearTimeout(tapTimer)
    pad.x = pad.z = 0
    el('move').firstChild.style.transform = ''
  }
  function showMenu(mode) {
    const failed = mode === 'lost',
      won = mode === 'win',
      ended = failed || won
    el('overlay').hidden = false
    el('hud').classList.add('paused')
    el('title').textContent = won ? 'Hollow cleared!' : failed ? 'Game over' : 'Paused'
    const { wave, kills, ore, boss, sword } = game.state
    const total = kills + (wave > 1 ? 5 : 0) + (wave === 3 ? 7 : 0)
    el('description').textContent = ended
      ? (won
          ? 'You defeated Cinderwing!'
          : boss
            ? 'Cinderwing won this round.'
            : 'You reached wave ' + wave + '.') +
        ' ' +
        total +
        ' rocklings defeated and ' +
        ore +
        ' crystals mined.'
      : 'Mine red ore for dynamite. Clear three waves and defeat Cinderwing!'
    const rows = touch
      ? [
          ['Move', 'Left stick'],
          ['Look around', 'Drag the view'],
          ['Jump', '↑'],
          ['Forge / Slash', 'Sword button'],
          ['Mine nearby ore', 'Hold the pickaxe'],
          ['Throw at a rockling', 'Tap dynamite'],
        ]
      : [
          ['Move', 'Click, arrows or WASD'],
          ['Look around', 'Drag'],
          ['Jump / Sprint', sword ? 'J / Shift' : 'J or Space / Shift'],
          [sword ? 'Swing sword' : 'Find diamond / Forge', sword ? 'Space or R' : 'R or sword button'],
          ['Mine nearby ore', 'Left click or E'],
          ['Throw dynamite', 'Right click or F'],
          ['Pause / Resume', 'Esc or H'],
        ]
    el('controls').innerHTML = ended
      ? ''
      : rows.map(([action, key]) => '<div><b>' + key + '</b>' + action + '</div>').join('') +
        '<small>Tap the sword to travel to diamond ore. Tap again to forge it. Follow the orb counter to collect five orbs for a shield. Dodge fire and slash the dragon when it lands.</small>'
    el('resume').textContent = failed && boss ? 'Retry boss' : ended ? 'Play again' : 'Resume'
    el('retry').hidden = ended && !(failed && boss)
    clear()
  }
  game.onMenu = showMenu
  function pause() {
    if (!game.canPlay) return
    modeBeforePause = game.mode
    game.mode = 'paused'
    showMenu(game.mode)
  }
  function resume() {
    if (game.mode === 'paused') {
      game.mode = modeBeforePause
      el('overlay').hidden = true
      el('hud').classList.remove('paused')
    } else if (game.mode === 'lost' && game.state.boss) game.startBoss()
    else if (!game.canPlay) game.reset()
  }
  function toggle() {
    if (game.mode === 'paused') resume()
    else pause()
  }
  el('pause').onclick = el('help').onclick = pause
  el('orbs').onclick = () => game.findOrb()
  el('return').onclick = () => {
    game.travel({ kind: 'exit', point: vec(5.98, 0, -6.9) })
  }
  el('resume').onclick = resume
  el('retry').onclick = () => game.reset()
  el('sound').onclick = () => (el('sound').textContent = toggleSound() ? 'Sound on' : 'Sound off')
  document.addEventListener('contextmenu', (event) => event.preventDefault())
  document.addEventListener('pointerdown', unlock, true)
  document.addEventListener('keydown', (ev) => {
    const key = ev.code
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return
    if (
      ![
        'KeyR',
        'KeyJ',
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'KeyP',
        'KeyH',
        'KeyF',
        'KeyE',
        'Space',
        'ShiftLeft',
        'ShiftRight',
        'Escape',
        'Enter',
      ].includes(key)
    )
      return
    if (!game.canPlay && ev.target instanceof HTMLButtonElement && ['Enter', 'Space'].includes(key))
      return
    ev.preventDefault()
    if (ev.repeat) return
    unlock()
    if (['Escape', 'KeyP', 'KeyH'].includes(key)) return toggle()
    if (!game.canPlay) {
      if (key === 'Enter') resume()
      return
    }
    keys.add(key)
    if (key === 'KeyR' || (key === 'Space' && game.state.sword)) game.blade()
    else if (key === 'Space' || key === 'KeyJ') game.jump()
    if (key === 'KeyF') game.throw()
    if (key === 'KeyE') game.mine()
  })
  document.addEventListener('keyup', (ev) => keys.delete(ev.code))
  const pointer = (ev) => ({
    x: (ev.clientX * 2) / innerWidth - 1,
    y: 1 - (ev.clientY * 2) / innerHeight,
  })
  canvas.addEventListener('pointerdown', (ev) => {
    if (!game.canPlay || drag) return
    if (ev.button === 2) return game.throw(pointer(ev))
    if (ev.button !== 0) return
    canvas.setPointerCapture(ev.pointerId)
    drag = {
      x: ev.clientX,
      y: ev.clientY,
      id: ev.pointerId,
      point: pointer(ev),
      moved: false,
      pressed: false,
    }
    if (ev.pointerType === 'mouse')
      tapTimer = setTimeout(() => {
        if (!drag || drag.moved) return
        drag.pressed = true
        const item = game.click(drag.point)
        if (item?.kind === 'ore') held = item
      }, 180)
  })
  canvas.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== drag?.id) return
    const x = ev.clientX - drag.x,
      y = ev.clientY - drag.y
    if (!drag.moved && hypot(x, y) < 4) return
    drag.moved = true
    clearTimeout(tapTimer)
    held = null
    game.look((x * 4.1) / innerHeight, (y * 2.65) / innerHeight)
    drag.x = ev.clientX
    drag.y = ev.clientY
  })
  canvas.addEventListener('pointerup', (ev) => {
    if (ev.pointerId !== drag?.id) return
    if (!drag.moved && !drag.pressed) game.click(drag.point)
    held = drag = null
    clearTimeout(tapTimer)
  })
  canvas.addEventListener('pointercancel', clear)
  for (const name of ['mine', 'throw', 'jump', 'blade']) {
    const btn = el(name)
    btn.addEventListener('pointerdown', (ev) => {
      ev.preventDefault()
      btn.setPointerCapture(ev.pointerId)
      if (name === 'mine') held = true
      game[name]()
    })
    btn.addEventListener('click', (ev) => {
      if (ev.detail === 0) game[name]()
    })
    btn.addEventListener('lostpointercapture', () => {
      if (name === 'mine') held = null
    })
  }
  const joystick = el('move')
  function stick(ev) {
    if (!joystick.hasPointerCapture(ev.pointerId)) return
    const rect = joystick.getBoundingClientRect()
    const dx = (ev.clientX - rect.x - rect.width / 2) / 40,
      dy = (ev.clientY - rect.y - rect.height / 2) / 40
    const scale = max(1, hypot(dx, dy))
    pad.x = dx / scale
    pad.z = dy / scale
    joystick.firstChild.style.transform = 'translate(' + pad.x * 33 + 'px,' + pad.z * 33 + 'px)'
  }
  joystick.onpointerdown = (ev) => {
    joystick.setPointerCapture(ev.pointerId)
    stick(ev)
  }
  joystick.onpointermove = stick
  joystick.onlostpointercapture = () => {
    pad.x = pad.z = 0
    joystick.firstChild.style.transform = ''
  }
  window.addEventListener('blur', () => {
    clear()
    if (game.mode === 'playing') pause()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.mode === 'playing') pause()
  })
  return () => {
    input.x = clamp(
      pad.x + (keys.has('KeyD') || keys.has('ArrowRight')) - (keys.has('KeyA') || keys.has('ArrowLeft')),
      -1,
      1,
    )
    input.z = clamp(
      pad.z + (keys.has('KeyS') || keys.has('ArrowDown')) - (keys.has('KeyW') || keys.has('ArrowUp')),
      -1,
      1,
    )

    input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || hypot(pad.x, pad.z) > 0.97
    if (!game.path.target && (held === true || keys.has('KeyE') || held?.charges))
      game.mine(held === true ? undefined : held)
    if (keys.has('Space') && game.state.sword) game.blade()
  }
}
