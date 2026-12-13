import * as T from 'three'
import { glowMap } from './art.js'
import { effects } from './fx.js'
import { arena } from './arena.js'
import { wrestler } from './fighter.js'

export function createView(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 80)
  const sky = new T.HemisphereLight(0xfff1ed, 0xe38387, 1.12)
  const sun = new T.DirectionalLight(0xffdfae, 2.66)
  sun.position.set(-5.8, 8, -4.8)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.1, far: 28 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.016
  sun.shadow.bias = -0.00015
  sun.shadow.radius = 3
  const fill = new T.DirectionalLight(0xffeff8, 1.22)
  fill.position.set(1, 3, 5)
  scene.add(sky, sun, fill)
  const blur = glowMap()
  const moveScene = arena(scene, blur)
  const fighters = [wrestler(scene, false, blur), wrestler(scene, true, blur)]
  function portraits() {
    const studio = new T.Scene()
    studio.add(sky.clone(), sun.clone(), fill.clone())
    const cam = new T.PerspectiveCamera(26, 1, 0.1, 10)
    cam.position.set(0, 0.1, 3.77)
    renderer.setSize(240, 240, false)
    const images = document.querySelectorAll('.avatar img')
    fighters.forEach(({ head }, i) => {
      const bust = head.clone()
      bust.rotation.y = i ? -0.56 : 0.56
      bust.position.y = -0.088
      studio.add(bust)
      renderer.render(studio, cam)
      images[i].src = canvas.toDataURL()
      studio.remove(bust)
    })
  }
  const fx = effects(scene, blur)
  portraits()
  function resize() {
    const w = innerWidth,
      h = innerHeight
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, 2100 / w))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = (2 * Math.atan(Math.max(0.264, 0.355 / camera.aspect)) * 180) / Math.PI
    camera.setViewOffset(w, h, 0, -h * 0.134, w, h)
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize)
  resize()
  let moving = 0,
    fit = 0
  const land = document.querySelector('#land')
  function draw(state, t, dt) {
    moveScene(t)
    fighters.forEach((f, i) => f.pose(state.players[i], t, dt, state.phase === 'ready'))
    const shake = fx.update(dt, state.players)
    const [a, b] = state.players
    const damping = 1 - Math.exp(-dt * 4.8)
    moving += ((state.phase === 'ready' ? 0 : 1) - moving) * damping
    const depth = Math.abs(a.z - b.z)
    const target = Math.min(1, depth * 0.23 + Math.max(Math.abs(a.x), Math.abs(b.x)) * 0.105)
    fit += ((state.phase === 'ready' ? 0 : target) - fit) * damping
    const portrait = Math.min(1, Math.max(0, 1.26 - camera.aspect))
    const y = 4.72 + moving * 2.7 + fit * 1.55 + portrait * 3
    camera.position.set(shake * Math.sin(136 * t), y + shake * Math.cos(142 * t), 14.24 + fit * 1.1)
    camera.lookAt(0, 0, 0)
    const base = 46 + portrait * 12
    land.style.height = base - moving * (6.6 - portrait * 5) - fit * 1.4 + '%'
    land.style.bottom = 'auto'
    renderer.render(scene, camera)
  }
  return { draw, effect: fx.burst }
}
