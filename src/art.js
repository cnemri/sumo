import * as T from 'three'

export const vec = (x, y, z) => new T.Vector3(x, y, z)
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
export function random(seed = 12) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export function texture(w, h, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'), w, h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export const mat = (color, options = {}) =>
  new T.MeshStandardMaterial({ color, roughness: 0.82, ...options })
export function mesh(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, material)
  parent.add(m)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  return m
}
const ball = new T.SphereGeometry(1, 32, 24)
export function egg(parent, m, x, y, z, w, h, d) {
  const e = mesh(parent, ball, m, x, y, z)
  e.scale.set(w, h, d)
  return e
}
export function cylinder(parent, m, x, y, z, rt, rb, h, n = 24) {
  return mesh(parent, new T.CylinderGeometry(rt, rb, h, n), m, x, y, z)
}
export function curve(parent, m, pts, r, sides = 8) {
  const path = new T.CatmullRomCurve3(pts.map((p) => vec(...p)))
  return mesh(parent, new T.TubeGeometry(path, pts.length * 3, r, sides), m)
}
// Elliptical sections, interpolated along a curved spine. Last column controls baked shading.
export function form(parent, m, sections, steps = 40, sub = 3) {
  const a = [],
    c = [],
    i = [],
    uv = []
  const n = (sections.length - 1) * sub
  for (let j = 0; j <= n; j++) {
    const k = Math.min(sections.length - 2, Math.floor(j / sub)),
      t = j / sub - k
    const [y, rx, rz, z = 0, light = 1, x = 0] = sections[k].map((p, l) => {
      const q = sections[k + 1][l],
        b = sections[Math.max(k - 1, 0)][l],
        e = sections[Math.min(k + 2, sections.length - 1)][l]
      return p + 0.5 * t * (q - b + t * (2 * b - 5 * p + 4 * q - e + t * (3 * (p - q) + e - b)))
    })
    for (let s = 0; s < steps; s++) {
      const u = (s / steps) * Math.PI * 2
      a.push(x + Math.sin(u) * rx, y, z + Math.cos(u) * rz)
      uv.push(s / steps, j / n)
      c.push(light, light, light)
      if (j < n) {
        let v = j * steps + s,
          w = j * steps + ((s + 1) % steps)
        i.push(v, w, v + steps, w, w + steps, v + steps)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(i)
  geo.computeVertexNormals()
  const material = m.clone()
  material.vertexColors = true
  return mesh(parent, geo, material)
}
export function glowMap() {
  return texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [t, v] of [
      [0, 1],
      [0.25, 0.78],
      [0.5, 0.4],
      [0.75, 0.09],
      [1, 0],
    ])
      g.addColorStop(t, 'rgba(255,255,255,' + v + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}
export function shade(parent, map, x, z, w, d, opacity = 0.55) {
  const m = new T.MeshBasicMaterial({
    color: 0x471420,
    map,
    transparent: true,
    opacity,
    depthWrite: false,
  })
  const e = mesh(parent, new T.PlaneGeometry(w, d), m, x, 0.012, z)
  e.rotation.x = -Math.PI / 2
  e.castShadow = e.receiveShadow = false
  return e
}
