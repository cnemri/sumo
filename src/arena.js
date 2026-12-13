import { crowd } from './crowd.js'
import * as T from 'three'
import { createNoise2D } from 'simplex-noise'
import { cylinder, egg, group, mat, mesh, random, texture } from './art.js'
const { cos, sin, PI } = Math,
  TAU = 2 * PI
export const radius = 5
function clay() {
  const rand = random(72),
    noise = createNoise2D(rand)
  return texture(1536, 1536, (c, w, h) => {
    const data = c.createImageData(w, h)
    for (let i = 0; i < w * h; i++) {
      const x = (((i % w) - w / 2) * 12) / w,
        z = ((Math.floor(i / w) - h / 2) * 12) / h
      const r = Math.hypot(x, z),
        d = Math.abs(r - radius)
      const n =
        noise(x * 1.6, z * 1.6) * 5 +
        noise(x * 5, z * 5) * 3 +
        noise(x * 27, z * 27) * 4 +
        noise(x * 62, z * 62) * 5 +
        (rand() - 0.5) * 18
      const f =
        1 -
        0.31 * Math.exp(-d * 6) -
        0.27 * Math.exp(-d * d * 42) -
        0.12 * Math.max(0, Math.min(1, r - 4.9)) -
        0.15 * Math.min(1, r / 6) ** 3
      const l = n + noise(x * 0.5, z * 0.5) * 6 + 2.7 * sin(r * 110 + n * 0.045)
      data.data.set([235 * f + l, 180 * f + l, 115 * f + l, 255], i * 4)
    }
    c.putImageData(data, 0, 0)
    for (let i = 0; i < 42000; i++) {
      c.fillStyle = rand() < 0.52 ? '#84432348' : '#ffe5ae70'
      c.fillRect(rand() * w, rand() * h, rand() * 3 + 0.7, rand() * 1.7 + 0.6)
    }
    c.translate(w * 0.5, h * 0.5)
    c.scale(128, 128)
    for (let i = 0; i < 2500; i++) {
      c.lineWidth = 0.004 + rand() ** 3 * 0.017
      c.strokeStyle = rand() > 0.42 ? '#72351721' : '#fff8cb36'
      const a = rand() * TAU
      c.beginPath()
      c.arc(0, 0, rand() * 6.2, a, a + 0.021 + rand() * 0.32)
      c.stroke()
    }
    for (let i = 0; i < 1600; i++) {
      const a = rand() * TAU,
        r = 4.78 + rand() * 0.48
      c.fillStyle = rand() < 0.52 ? '#55231566' : '#ffce8088'
      c.beginPath()
      c.arc(cos(a) * r, sin(a) * r, 0.012 + rand() ** 3 * 0.027, 0, TAU)
      c.fill()
    }
    for (const s of [-1, 1]) {
      c.fillStyle = '#ffefd2'
      c.fillRect(s * 1.11 - 0.075, -0.95, 0.15, 1.9)
      for (let j = 0; j < 1750; j++) {
        c.fillStyle = rand() < 0.65 ? '#fff5d5a1' : '#c48d545a'
        c.fillRect(
          s * 1.11 + (rand() - 0.5) * 0.216,
          rand() * 1.94 - 0.981,
          rand() * 0.022,
          rand() * 0.031,
        )
      }
    }
  })
}
function bales(scene) {
  const straw = texture(512, 512, (c, w, h) => {
    c.fillStyle = '#d99548'
    c.fillRect(0, 0, w, h)
    const rand = random(7)
    for (let i = 0; i < 780; i++) {
      const y = rand() * h,
        x = rand() * w
      c.beginPath()
      c.moveTo(x - 260, y)
      c.quadraticCurveTo(x, y + rand() * 12 - 6, x + 260, y + rand() * 8 - 4)
      c.strokeStyle = ['#7b371c8c', '#ffc662cc', '#ffe19dab', '#ac6126a9'][i % 4]
      c.lineWidth = rand() * 5 + 0.8
      c.stroke()
    }
    for (const x of [51, 257, 462]) {
      c.fillStyle = '#63351d99'
      c.fillRect(x - 19, 0, 39, h)
      for (let i = -1; i <= 1; i++) {
        c.fillStyle = '#f0bd76'
        c.fillRect(x + i * 10 - 4, 0, 8, h)
        c.fillStyle = '#ba6927'
        c.fillRect(x + i * 10, 0, 3, h)
        for (let j = 0; j < h; j += 8) {
          c.fillStyle = '#ffdf98'
          c.fillRect(x + i * 10 - 2, j, 5, 4)
        }
      }
    }
  })
  const pos = [],
    uv = [],
    idx = [],
    col = []
  const count = 38
  for (let n = 0; n < count; n++) {
    const start = pos.length / 3
    for (let i = 0; i <= 24; i++) {
      const u = i / 24,
        a = ((n + 0.012 + u * 0.976) * TAU) / count
      let f =
        i === 0 || i === 24
          ? 0.23
          : i === 1 || i === 23
            ? 0.91
            : i === 2 || i === 22
              ? 0.94
              : i === 12
                ? 0.972
                : 1
      for (let j = 0; j <= 16; j++) {
        const b = (j / 16) * TAU
        const r = radius + 0.169 * cos(b) * f
        pos.push(sin(a) * r, 0.027 + 0.159 * sin(b) * f, cos(a) * r)
        const light = 0.62 + 0.38 * sin(b)
        col.push(light, light, light)
        uv.push(u, j / 16)
        const k = start + i * 17 + j
        if (i < 24 && j < 16) idx.push(k, k + 17, k + 1, k + 1, k + 17, k + 18)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  mesh(scene, geo, mat(0xffffff, { map: straw, vertexColors: true, side: T.DoubleSide }))
}
function crest(c, x, y, r) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  c.strokeStyle = c.fillStyle = '#fff0ce'
  c.lineWidth = 0.082
  c.beginPath()
  c.arc(0, 0, 0.98, 0, TAU)
  c.stroke()
  for (let i = 0; i < 5; i++) {
    c.rotate(TAU / 5)
    c.beginPath()
    c.moveTo(0, -0.141)
    c.bezierCurveTo(-0.52, -0.432, -0.272, -0.85, -0.093, -0.833)
    c.lineTo(0, -0.69)
    c.lineTo(0.093, -0.833)
    c.bezierCurveTo(0.272, -0.85, 0.52, -0.432, 0, -0.141)
    c.fill()
  }
  c.restore()
}
function flagMap(red) {
  return texture(256, 896, (c, w, h) => {
    c.fillStyle = red ? '#c01829' : '#153d95'
    c.fillRect(0, 0, w, h)
    const rand = random()
    for (let j = 0; j < 32000; j++) {
      c.fillStyle = rand() < 0.5 ? '#07062221' : '#fffde614'
      c.fillRect(rand() * w, rand() * h, rand() * 8, rand() * 2)
    }
    c.fillStyle = '#ffd38d'
    c.fillRect(10, 0, 4, h)
    c.fillRect(w - 14, 0, 4, h)
    for (const y of [15, 25, h - 30, h - 40]) c.fillRect(0, y, w, 4)
    crest(c, 128, 165, 83)
    c.fillStyle = '#fff2d6'
    c.textAlign = 'center'
    c.font = '900 154px "Hiragino Mincho ProN","Noto Serif CJK JP",serif'
    ;[...'大相撲'].forEach((a, i) => c.fillText(a, 128, 443 + i * 175))
  })
}
function gallery(scene, blur) {
  const wood = mat(0x63282a),
    lacquer = mat(0x311c31),
    brass = mat(0xd68632)
  const paper = texture(128, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#ff440e')
    g.addColorStop(0.45, '#ffcc6b')
    g.addColorStop(1, '#fb360b')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#a32b178f'
    for (let y = 0; y < h; y += 13) c.fillRect(0, y, w, 2)
  })
  const lampMat = new T.MeshBasicMaterial({ map: paper })
  const halo = new T.SpriteMaterial({
    map: blur,
    color: 0xff9635,
    opacity: 0.46,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const wall = texture(256, 152, (c, w, h) => {
    c.fillStyle = '#352341'
    c.fillRect(0, 0, w, h)
    crest(c, w / 2, h / 2, 44)
    for (let x = 0; x < w; x++) {
      c.fillStyle = 'rgba(12,5,30,' + (0.18 + 0.1 * sin(x * 0.13) + 0.08 * cos(x * 0.21)) + ')'
      c.fillRect(x, 0, 1, h)
    }
  })
  wall.wrapS = T.RepeatWrapping
  wall.repeat.x = 14
  mesh(scene, new T.BoxGeometry(28, 1.4, 0.15), mat(0xffffff, { map: wall }), 0, -0.93, -6.8)
  for (const y of [-0.17, -1.07]) mesh(scene, new T.BoxGeometry(28, 0.118, 0.24), wood, 0, y, -6.8)
  for (let i = -6; i <= 6; i++) {
    const x = i * 2
    mesh(scene, new T.BoxGeometry(0.145, 1.65, 0.18), wood, x, -0.73, -6.76)
    mesh(scene, new T.BoxGeometry(0.19, 0.132, 0.205), brass, x, 0.107, -6.76)
    if (i === 0 || Math.abs(i) === 1) continue
    const l = group(scene, x, 0.288, -6.7)
    egg(l, lampMat, 0, 0, 0, 0.244, 0.346, 0.244)
    for (const s of [-1, 1]) cylinder(l, lacquer, 0, s * 0.31, 0, 0.146, 0.146, 0.078, 16)
    const glow = new T.Sprite(halo)
    glow.position.z = 0.2
    glow.scale.setScalar(1.7)
    l.add(glow)
  }
  const flags = []
  // Outer galleries continue down either side of the platform.
  const fabric = mat(0x331d3b)
  mesh(scene, new T.BoxGeometry(54, 1, 25), fabric, 0, -1.7, 4.7)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const z = -5.95 + i * 1.14
      const x = s * 6.28
      mesh(scene, new T.BoxGeometry(0.83, 0.25, 1.08), i % 2 ? lacquer : wood, x, -0.32, z)
      mesh(scene, new T.BoxGeometry(0.125, 0.98, 0.12), wood, s * 6.81, -0.43, z)
      cylinder(scene, brass, s * 6.81, 0.063, z, 0.091, 0.092, 0.098)
    }
    mesh(scene, new T.BoxGeometry(0.14, 0.11, 13), wood, s * 6.81, -0.172, 0)
  }
  for (const s of [-1, 1]) {
    const cloth = mat(0xffffff, { map: flagMap(s > 0), side: T.DoubleSide, emissive: 0x301725 })
    for (const [x, z, height] of [
      [6.47, -5.7, 3.45],
      [8.46, -5.2, 3.12],
    ]) {
      const o = group(scene, s * x, 0, z)
      o.rotation.y = -s * 0.32
      cylinder(o, wood, s * 0.6, height * 0.48, 0, 0.042, 0.062, height * 1.15)
      egg(o, brass, s * 0.6, height * 1.056, 0, 0.095, 0.134, 0.095)
      cylinder(o, lacquer, 0, height, 0, 0.046, 0.046, 1.56).rotation.z = PI / 2
      const geo = new T.PlaneGeometry(height * 0.265, height * 0.903, 10, 26)
      const flag = mesh(o, geo, cloth, 0, height * 0.53, 0)
      flag.castShadow = false
      flags.push({ geo, s, x })
    }
  }
  return (time) => {
    for (const { geo, x, s } of flags) {
      const a = geo.attributes.position
      for (let i = 0; i < a.count; i++) {
        const v = 1 - geo.attributes.uv.getY(i)
        a.setZ(
          i,
          sin(v * 9 - time * 3 + x + s * a.getX(i)) * v * 0.121 +
            sin(a.getX(i) * 14 + time * 2 + v * 5) * 0.034,
        )
      }
      a.needsUpdate = true
      geo.computeVertexNormals()
    }
  }
}
function blossoms(scene) {
  const rand = random(123)
  const petal = new T.SphereGeometry(1, 7, 5)
  const m = mat(0xffffff, { side: T.DoubleSide, emissive: 0x532028 })
  const count = 390,
    obj = new T.Object3D(),
    petals = new T.InstancedMesh(petal, m, count)
  const data = []
  for (let i = 0; i < count; i++) {
    const x = rand() * 18 - 9,
      z = rand() * 14 - 8,
      r = Math.hypot(x, z),
      moving = i < 116
    const size = 0.032 + rand() * 0.063
    petals.setColorAt(i, new T.Color([0xff84aa, 0xffbbca, 0xffd4dd, 0xff96bb][i % 4]))
    obj.scale.set(size, 0.15 * size, 0.56 * size)
    obj.rotation.set(0, rand() * 6, 0)
    obj.position.set(x, 0.023, z)
    if (moving) data.push({ x, y: rand() * 8, z, size, rate: 0.38 + rand() * 0.8 })
    else if ((r < 3.86 && i % 5 !== 0) || r > 5.95) obj.scale.setScalar(0)
    obj.updateMatrix()
    petals.setMatrixAt(i, obj.matrix)
  }
  scene.add(petals)
  return (t) => {
    data.forEach(({ x, y, z, size, rate }, i) => {
      const h = 8 - ((8 - y + t * rate) % 8)
      obj.position.set(((x + 10 + t * 0.77) % 20) - 10 + sin(t + i) * 0.44, h, z + 0.39 * cos(i + t))
      obj.rotation.set(i + t * 2, i + t * rate * 4, sin(i + t * 3))
      obj.scale.set(size, 0.145 * size, 0.578 * size).multiplyScalar(Math.min(h * 2, 1))
      obj.updateMatrix()
      petals.setMatrixAt(i, obj.matrix)
    })
    petals.instanceMatrix.needsUpdate = true
  }
}
export function arena(scene, blur) {
  const floor = mat(0xffffff, { map: clay() })
  const surface = mesh(scene, new T.PlaneGeometry(12, 12), floor)
  surface.rotation.x = -PI / 2
  surface.castShadow = false
  mesh(scene, new T.BoxGeometry(11.998, 1.4, 11.998), mat(0x99512f), 0, -0.701, 0)
  bales(scene)
  const wave = gallery(scene, blur),
    wind = blossoms(scene),
    fans = crowd(scene)
  return (t) => {
    wave(t)
    wind(t)
    fans(t)
  }
}
