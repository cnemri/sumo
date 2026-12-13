import { createView } from './view.js'
import { Match } from './match.js'
import { createAudio } from './sound.js'

const $ = (q) => document.querySelector(q)
const view = createView($('#game'))
const audio = createAudio()
const keys = new Set()
// Keep fast taps between animation frames, even on slower devices.
const taps = new Set()
const menu = $('#menu')
const action = $('#action'),
  result = $('#result'),
  call = $('#call')
const game = new Match((event, p, q) => {
  audio.play(event, p === 0)
  if (event === 'result') {
    const { winner, reason, final } = game.result
    $('#result small').textContent = final ? 'Match over' : 'Round ' + game.round
    $('#result strong').textContent = winner ? 'Tora wins' : 'You win'
    $('#result div').textContent = reason + '  •  ' + game.score.join(' – ')
    $('#start span').textContent = final ? 'Rematch' : 'Next round'
    call.classList.remove('show')
    call.textContent = ''
    document.body.classList.remove('playing')
    clearKeys()
  }
  if (event === 'begin') announce('Hajime!')
  if (event === 'counter') announce('Counter!')
  if (event === 'clash') announce('Clash!')
  view.effect(event, p, q)
})
function announce(text) {
  call.textContent = text
  call.classList.remove('show')
  void call.offsetWidth
  call.classList.add('show')
}
function start() {
  if (menu.open || game.phase === 'fight' || (game.phase === 'result' && game.elapsed < 0.64)) return
  audio.unlock()
  game.begin()
  updateUI()
  action.hidden = true
  result.hidden = true
  document.body.classList.add('playing')
  document.activeElement?.blur()
}
$('#start').onclick = start
const codes = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'KeyE']
const aliases = {
  ArrowUp: 'KeyW',
  ArrowLeft: 'KeyA',
  ArrowDown: 'KeyS',
  ArrowRight: 'KeyD',
  ShiftRight: 'ShiftLeft',
}
const caps = [...document.querySelectorAll('kbd')]
const stick = $('#stick')
let joyX = 0,
  joyZ = 0
function clearKeys() {
  taps.clear()
  keys.clear()
  joyX = joyZ = 0
  $('#stick i').style.transform = ''
  for (const k of caps) k.classList.remove('down')
}
function press(code, on) {
  if (on) {
    keys.add(code)
    taps.add(code)
  } else keys.delete(code)
  caps[codes.indexOf(code)]?.classList.toggle('down', on)
}
addEventListener('keydown', (e) => {
  if (menu.open) {
    if (e.code === 'KeyP' && !e.repeat) menu.close()
    return
  }
  const code = aliases[e.code] || e.code
  if (
    e.target instanceof HTMLButtonElement &&
    (code === 'Enter' || code === 'Space') &&
    e.target.matches(':focus-visible')
  )
    return
  if (!codes.includes(code) && !['Escape', 'KeyP', 'Enter'].includes(code)) return
  e.preventDefault()
  if (e.repeat) return
  if (code === 'Escape' || code === 'KeyP') {
    openMenu(false)
    return
  }
  if (game.phase !== 'fight') {
    if (code === 'Space' || code === 'Enter') start()
    return
  }
  press(code, true)
})
addEventListener('keyup', (e) => press(aliases[e.code] || e.code, false))
for (const b of document.querySelectorAll('[data-key]')) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId)
    press(b.dataset.key, true)
  }
  b.onlostpointercapture = () => press(b.dataset.key, false)
}
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId)
  joystick(e)
}
stick.onpointermove = joystick
function joystick(e) {
  if (!stick.hasPointerCapture(e.pointerId)) return
  const r = stick.getBoundingClientRect()
  const x = e.clientX - r.left - r.width / 2,
    z = e.clientY - r.top - r.height / 2
  const radius = r.width * 0.34,
    d = Math.max(radius, Math.hypot(x, z))
  joyX = x / d
  joyZ = z / d
  $('#stick i').style.transform = 'translate(' + joyX * radius + 'px,' + joyZ * radius + 'px)'
}
stick.onlostpointercapture = () => {
  joyX = joyZ = 0
  $('#stick i').style.transform = ''
}
function openMenu(help) {
  clearKeys()
  $('#menu h1').textContent = help ? 'How to play' : 'Paused'
  $('#instructions').hidden = !help
  $('#learn').hidden = help
  $('#restart').hidden = game.phase === 'ready'
  $('#resume').textContent = help ? 'Got it' : 'Resume'
  if (!menu.open) menu.showModal()
}
$('#pause').onclick = () => openMenu(false)
$('#help').onclick = $('#learn').onclick = () => openMenu(true)
$('#resume').onclick = () => menu.close()
menu.onclose = () => document.activeElement?.blur()
$('#restart').onclick = () => {
  game.reset()
  menu.close()
  $('#start span').textContent = 'Start bout'
  result.hidden = true
  action.hidden = false
  call.classList.remove('show')
  call.textContent = ''
  document.body.classList.remove('playing')
}
function indicateSound() {
  const b = $('#sound')
  b.classList.toggle('muted', audio.muted)
  b.setAttribute('aria-label', (b.title = audio.muted ? 'Enable sound' : 'Mute sound'))
}
$('#sound').onclick = (e) => {
  audio.toggle()
  indicateSound()
  e.currentTarget.blur()
}
indicateSound()
function blur() {
  clearKeys()
  if (game.phase === 'fight' && !menu.open) openMenu(false)
}
addEventListener('blur', blur)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) blur()
})
const meter = [...document.querySelectorAll('.meter')],
  pips = [...document.querySelectorAll('.score i')]
function updateUI() {
  const seconds = Math.ceil(game.time)
  if ($('#clock span').textContent !== String(seconds)) $('#clock span').textContent = seconds
  $('#clock span').style.color = seconds <= 10 ? '#ff785f' : ''
  const round = 'Round ' + game.round
  if ($('#clock small').textContent !== round) $('#clock small').textContent = round
  game.players.forEach(({ stamina }, i) => {
    const value = Math.round(stamina)
    if (+meter[i].getAttribute('aria-valuenow') !== value) {
      meter[i].setAttribute('aria-valuenow', value)
      meter[i].firstElementChild.style.transform = 'scaleX(' + value / 100 + ')'
    }
    for (let n = 0; n < 2; n++) pips[i * 2 + n].classList.toggle('won', game.score[i] > n)
  })
  if (game.phase === 'result' && game.elapsed > 0.64) result.hidden = action.hidden = false
}
let prev = performance.now(),
  t = 0,
  acc = 0
const step = 1 / 120
function tick(now) {
  const dt = Math.max(0, Math.min(0.1, (now - prev) / 1000))
  prev = now
  if (!menu.open) {
    t += dt
    const input = {
      x: joyX + keys.has('KeyD') - keys.has('KeyA'),
      z: joyZ + keys.has('KeyS') - keys.has('KeyW'),
      push: keys.has('Space') || taps.has('Space'),
      charge: keys.has('ShiftLeft') || taps.has('ShiftLeft'),
      brace: keys.has('KeyE') || taps.has('KeyE'),
    }
    acc += dt
    if (acc >= step) taps.clear()
    while (acc >= step) {
      game.update(step, input)
      acc -= step
    }
    updateUI()
    view.draw(game, t, dt)
  }
  requestAnimationFrame(tick)
}
tick(prev)
