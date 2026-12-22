import './style.css'
import { portrait, heart, foe, pick, stick, mouse, orb, shield, sword, ingot, log } from './icons.js'

export const el = (id) => document.getElementById(id)
const speaker = `<svg viewBox="0 0 24 20" width="24" height="20" fill="currentColor" aria-hidden="true">
  <path d="M0 6h4V4h3V2h3V0h2v20h-2v-2H7v-2H4v-2H0z"/>
  <path d="M14 5h2v2h2v6h-2v2h-2V12h2V8h-2zM18 1h2v2h2v3h2v8h-2v3h-2v2h-2v-3h2v-3h2V7h-2V4h-2z"/>
</svg>`
el('hud').innerHTML = `
  <div class="top left panel vitals">
    <div class="avatar">${portrait}</div>
    <div class="meters">
      <div id="health" role="meter" aria-label="Health" aria-valuemin="0" aria-valuemax="5">${heart.repeat(5)}</div>
      <div id="stamina" role="meter" aria-label="Sprint energy" aria-valuemin="0" aria-valuemax="100"><div></div></div>
    </div>
  </div>
  <button class="panel left" id="orbs" title="Travel to the next diamond orb" aria-label="Find diamond orbs for the shield">${orb}${shield}<span id="orbCount"></span></button>
  <button class="panel" id="build" title="Build with wood or iron (B)"><span>${ingot}<b id="ironCount">0</b></span><span>${log}<b id="woodCount">0</b></span>Build <kbd>B</kbd></button>
  <button class="panel" id="climb" hidden><span id="climbText">Climb</span><kbd>C</kbd></button>
  <div id="buildBar" hidden>
    <div id="instructions"></div>
    <div class="palette">
      <button class="panel" id="iron">Mine iron <kbd>I</kbd></button>
      <button class="panel" data-piece="block">Block <span>${ingot}1</span></button>
      <button class="panel" data-piece="tower">Tower <span>${ingot}10</span></button>
      <button class="panel" id="chop">Chop tree <kbd>T</kbd></button>
      <button class="panel" data-piece="plank">Plank <span>${log}1</span></button>
      <button class="panel" data-piece="house">House <span>${log}10</span></button>
      <button class="panel" data-piece="remove">Remove</button>
      <button class="panel" id="place">Place</button>
      <button class="panel" id="done">Done</button>
    </div>
  </div>
  <button id="return" class="panel" hidden><span id="area"></span> · Exit ↗</button>
  <div class="top right actions">
    <div class="panel" id="dragon" hidden><span>Cinderwing</span><div id="bossHealth" role="meter" aria-label="Dragon health" aria-valuemin="0" aria-valuemax="16"><div></div></div></div>
    <div class="panel progress">
      <strong id="wave">Wave 1</strong>
      <span class="divider"></span>
      ${foe}<span id="score">0/5</span>
    </div>
    <button class="panel" id="pause" aria-label="Pause game" title="Pause (Esc)"><i></i><i></i></button>
    <button class="panel" id="audioStart">${speaker}Enable sound</button>
  </div>
  <div id="cross"></div>
  <div class="keys bottom left"><kbd>WASD / ↑↓←→</kbd> Move &nbsp;<kbd id="jumpKey">Space</kbd> Jump</div>
  <button id="help" class="keys bottom right"><kbd>H</kbd> Controls</button>
  <div class="tools bottom">
    <button class="panel" id="mine" aria-label="Mine ore" title="Mine nearby ore (E)">${pick}<span>Mine</span>${mouse(false)}</button>
    <button class="panel" id="throw" title="Throw dynamite (F)" aria-label="Throw dynamite"><div class="ammo">${stick}<b id="count">2</b></div><span>Throw</span>${mouse(true)}</button>
    <button class="panel" id="blade">${sword}<span id="bladeName">Forge</span><kbd id="bladeKey">R</kbd></button>
  </div>
  <div id="move"><i></i></div>
  <button class="panel" id="jump" aria-label="Jump">↑</button>
  <div id="alert" aria-live="polite"></div>
  <div id="damage"></div>
  <div id="overlay" hidden>
    <section class="panel" role="dialog" aria-labelledby="title">
      <h1 id="title">Paused</h1>
      <p id="description"></p>
      <div id="controls"></div>
      <div class="options">
        <button id="resume">Resume</button>
        <button id="music" title="Toggle music (M)">Music on</button>
        <button id="sound">Sound on</button>
        <button id="retry">Restart</button>
        <button id="testSound">${speaker}<span>Test sound</span></button>
      </div>
      <small id="audioStatus" role="status"></small>
    </section>
  </div>`

export function meters(state) {
  const { health, energy, ammo, wave, kills, total } = state
  el('ironCount').textContent = state.iron
  el('woodCount').textContent = state.wood
  el('orbCount').textContent = state.shield
    ? state.cooldown
      ? Math.ceil(state.cooldown) + 's'
      : 'Ready'
    : state.orbs + '/5'
  el('orbs').classList.toggle('armed', state.shield)
  el('orbs').title = state.shield
    ? 'Diamond shield · recharges in 6 seconds'
    : 'Travel to the next diamond orb'
  el('bladeName').textContent = state.sword ? 'Slash' : 'Forge'
  el('bladeKey').textContent = state.sword ? 'Space' : 'R'
  el('jumpKey').textContent = state.sword ? 'J' : 'Space'
  el('blade').classList.toggle('ready', state.diamond)
  const action = state.sword
    ? 'Swing diamond sword (Space)'
    : state.diamond
      ? 'Forge diamond sword (R)'
      : 'Travel to the diamond vein to forge a sword (R)'
  el('blade').title = action
  el('blade').setAttribute('aria-label', action)
  el('dragon').hidden = !state.boss
  document.querySelector('.progress').hidden = state.boss
  el('bossHealth').setAttribute('aria-valuenow', state.dragonHP)
  el('bossHealth').firstChild.style.transform = 'scaleX(' + state.dragonHP / 16 + ')'
  el('health').setAttribute('aria-valuenow', health)
  ;[...el('health').children].forEach((img, i) => img.classList.toggle('empty', i >= health))
  el('stamina').setAttribute('aria-valuenow', Math.round(energy * 100))
  el('stamina').firstChild.style.transform = 'scaleX(' + energy + ')'
  el('count').textContent = ammo
  el('throw').classList.toggle('empty', !ammo)
  el('wave').textContent = state.underworld ? 'Underworld' : 'Wave ' + wave
  el('hud').classList.toggle('depths', state.underworld)
  el('score').textContent = kills + '/' + total
}

let alertTimer
export function notify(message, ms = 1450) {
  clearTimeout(alertTimer)
  el('alert').textContent = message
  el('alert').classList.add('show')
  alertTimer = setTimeout(() => el('alert').classList.remove('show'), ms)
}
export function flash(id) {
  el(id).classList.remove('flash')
  void el(id).offsetWidth
  el(id).classList.add('flash')
}

// Mark nearby enemies outside the view, and point out a vein when the belt is empty.
const indicators = document.createElement('div')
indicators.id = 'indicators'
indicators.innerHTML =
  '<div class="threat left" hidden>' +
  foe +
  '</div><div class="threat right" hidden>' +
  foe +
  '</div><div id="refill" hidden>' +
  pick +
  '</div>'
el('hud').append(indicators)
const [left, right, refill] = indicators.children
export function directions(game) {
  if (game.mode !== 'playing' || game.build.active) {
    indicators.hidden = true
    return
  }
  indicators.hidden = false
  const side = [Infinity, Infinity]
  const { pos, camera, yaw } = game
  const lateral = (p) => (p.x - pos.x) * Math.cos(yaw) - (p.z - pos.z) * Math.sin(yaw)
  const project = (p, h) => {
    const q = p.clone()
    q.y += h
    return q.project(camera)
  }
  for (const e of game.foes) {
    if (!e.alive || e.delay > 0) continue
    const p = e.root.position,
      q = project(p, e.giant ? 2.1 : 1.45)
    const distance = p.distanceTo(pos)
    const behind = (p.x - pos.x) * Math.sin(yaw) + (p.z - pos.z) * Math.cos(yaw) > 0
    if (!behind && q.z < 1 && q.z > -1 && Math.abs(q.x) < 0.96 && Math.abs(q.y) < 0.94) continue
    const i = lateral(p) > 0 ? 1 : 0
    side[i] = Math.min(side[i], distance)
  }
  for (const [i, item] of [left, right].entries()) {
    item.hidden = side[i] > (game.state.total - game.state.kills <= 2 ? 40 : 7)
    item.classList.toggle('close', side[i] < 3.2)
  }
  refill.hidden = true
  if (game.state.ammo || game.breakTime || game.shot) return
  let target = null,
    dist = Infinity
  for (const o of game.ores) {
    const d = o.root.position.distanceTo(pos)
    if (o.root.position.z < -46 === game.state.underworld && !o.diamond && o.charges && d < dist) {
      target = o.root.position
      dist = d
    }
  }
  if (!target) return
  const q = project(target, 2.08)
  const x = q.z > 1 || q.z < -1 ? Math.sign(lateral(target)) * 2 : q.x
  refill.hidden = false
  refill.style.left = Math.max(28, Math.min(innerWidth - 28, (innerWidth * (1 + x)) / 2)) + 'px'
  refill.style.top =
    Math.max(105, Math.min(innerHeight - 135, (innerHeight * (1 - (Math.abs(x) > 1 ? 0 : q.y))) / 2)) +
    'px'
  refill.style.setProperty('--rotate', x > 1 ? '-90deg' : x < -1 ? '90deg' : '0deg')
}
