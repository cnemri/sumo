import * as T from 'three'
import { vec, texture } from './art.js'
export function effects(scene, blur) {
  const spark = texture(64, 64, (c) => {
    c.fillStyle = '#fffae0'
    c.beginPath()
    c.moveTo(32, 0)
    c.lineTo(41, 36)
    c.lineTo(32, 64)
    c.lineTo(23, 36)
    c.fill()
  })
  const particles = []
  const pool = Array.from({ length: 94 }, () => {
    const sprite = new T.Sprite(new T.SpriteMaterial({ depthWrite: false, transparent: true }))
    sprite.visible = false
    scene.add(sprite)
    return sprite
  })
  let shake = 0
  function toss(pos, v, size, life, color, flash = false) {
    if (!pool.length) return
    const s = pool.pop()
    s.visible = true
    s.position.copy(pos)
    s.material.map = flash ? spark : blur
    s.material.color.set(color)
    s.material.rotation = flash ? -Math.atan2(v.x, v.y) : 0
    particles.push({ s, v, size, life, age: 0, flash })
  }
  function burst(event, a, b) {
    if (event === 'result') {
      shake = 0.08
      return
    }
    if (!b) return
    shake = event === 'slam' ? 0.153 : 0.086
    const origin = vec((a.x + b.x) * 0.5, 1.52, (a.z + b.z) * 0.5)
    for (let i = 0; i < 30; i++) {
      const d = (Math.PI * 2 * i) / 30,
        force = 2 + Math.random() * 6
      const v = vec(Math.cos(d) * force, Math.sin(d) * force, Math.random() * 3)
      toss(
        origin,
        v,
        0.44 + Math.random() * 0.93,
        0.15 + Math.random() * 0.21,
        i % 2 ? 0xffbe28 : 0xfff9d1,
        true,
      )
    }
    toss(origin, vec(0, 0, 1.5), 2.9, 0.2, 0xffd05e)
  }
  function update(dt, players) {
    shake *= Math.exp(-dt * 14)
    for (const p of players) {
      if (Math.hypot(p.vx, p.vz) < 2.78) continue
      const heavy = ['stun', 'charge'].includes(p.action)
      if (!heavy && Math.random() > 0.16) continue
      const v = vec(Math.random() - 0.5, 0.45 + Math.random(), Math.random() - 0.5)
      const origin = vec(p.x + v.x * 1.72, 0.1, p.z + v.z * 0.97)
      const sand = heavy ? 1.31 : 0.68
      toss(origin, v, sand, 0.51, 0xffd795)
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i],
        { s, size, flash } = p
      p.age += dt
      const f = p.age / p.life
      if (f >= 1) {
        s.visible = false
        pool.push(s)
        particles.splice(i, 1)
      } else {
        s.position.addScaledVector(p.v, dt)
        s.material.opacity = (1 - f) * (flash ? 1.5 : 0.66)
        s.scale.setScalar(size * (flash ? 1 - f : 0.5 + 0.72 * f))
      }
    }
    return shake
  }
  return { burst, update }
}
