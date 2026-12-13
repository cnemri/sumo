import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { curve, egg, form, group, mat, shade, vec } from './art.js'

const { sin, cos, PI } = Math
const black = mat(0x171323),
  hair = mat(0x181725, { roughness: 0.48 }),
  locks = mat(0x2d2939),
  ivory = mat(0xfff4db),
  gold = mat(0xffb335)
const wrap = mat(0xfff5dd)
const up = vec(0, 1, 0)
function connect(m, a, b) {
  const axis = b.clone().sub(a)
  m.position.copy(a)
  m.scale.y = axis.length()
  m.quaternion.setFromUnitVectors(up, axis.normalize())
}
// Bake the accessories of each rigid body part into a single draw.
function bake(g) {
  g.children.filter((o) => o.isGroup).forEach(bake)
  const parts = g.children.filter((o) => o.isMesh && !o.material.map)
  if (parts.length < 2) return
  const geos = parts.map((o) => {
    o.updateMatrix()
    const geo = o.geometry.clone().applyMatrix4(o.matrix)
    const rgb = o.material.color,
      count = geo.attributes.position.count
    const colors = geo.attributes.color || new T.BufferAttribute(new Float32Array(count * 3).fill(1), 3)
    for (let i = 0; i < count; i++)
      colors.setXYZ(i, colors.getX(i) * rgb.r, colors.getY(i) * rgb.g, colors.getZ(i) * rgb.b)
    geo.setAttribute('color', colors)
    g.remove(o)
    return geo
  })
  const m = new T.Mesh(mergeGeometries(geos), mat(0xffffff, { vertexColors: true, roughness: 0.59 }))
  m.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float edge = pow(1.0-max(0.,dot(normal,normalize(vViewPosition))),2.5);
      float rim = edge * smoothstep(-.4,.78,dot(normal,vec3(-.43,.88,0.)));
      outgoingLight += vec3(1.,.51,.19)*rim*1.17;
      #include <opaque_fragment>`,
    )
  }
  m.castShadow = m.receiveShadow = true
  g.add(m)
}

function face(g, skin, red) {
  const blush = mat(red ? 0xb44b35 : 0xef795a),
    nose = mat(red ? 0xdb7145 : 0xff9a62)
  form(g, skin, [
    [-0.59, 0.01, 0.01, 0, 0.4],
    [-0.54, 0.34, 0.36, 0.04, 0.57],
    [-0.4, 0.57, 0.53, 0.04, 0.82],
    [-0.21, 0.68, 0.615, 0.02, 0.99],
    [0.06, 0.65, 0.6, 0, 1],
    [0.39, 0.58, 0.52, -0.03, 1],
    [0.55, 0.03, 0.03, -0.05, 0.8],
  ])
  for (const s of [-1, 1]) {
    egg(g, skin, 0.635 * s, -0.06, -0.015, 0.15, 0.205, 0.117)
    egg(g, blush, 0.69 * s, -0.053, 0.066, 0.074, 0.115, 0.043)
    egg(g, skin, 0.69 * s, -0.09, 0.09, 0.05, 0.067, 0.028)
    const eye = group(g, s * 0.274, -0.016, 0.543)
    eye.rotation.y = s * 0.48
    egg(eye, ivory, 0, 0, 0.006, 0.159, 0.088, 0.05).rotation.z = s * 0.24
    egg(eye, black, -s * 0.026, 0.005, 0.045, 0.067, 0.081, 0.035)
    egg(eye, ivory, -s * 0.04, 0.015, 0.079, 0.014, 0.014, 0.007)
    egg(eye, black, 0, 0.102, 0.008, 0.252, 0.069, 0.086).rotation.z = s * 0.38
    egg(eye, black, -s * 0.083, 0.079, 0.02, 0.13, 0.06, 0.074).rotation.z = s * 0.35
    egg(eye, blush, s * 0.064, -0.147, 0.024, 0.125, 0.043, 0.028).rotation.z = s * 0.1
    egg(g, hair, 0.567 * s, 0.126, 0.159, 0.078, 0.238, 0.14).rotation.x = 0.26
  }
  egg(g, nose, 0, -0.106, 0.617, 0.13, 0.093, 0.092)
  if (red) {
    form(g, hair, [
      [-0.633, 0.04, 0.04, 0.15, 0.6],
      [-0.56, 0.387, 0.39, 0.135, 0.8],
      [-0.423, 0.548, 0.515, 0.092, 1],
      [-0.26, 0.66, 0.59, 0.044, 1],
      [-0.19, 0.67, 0.59, 0.037, 0.81],
      [-0.22, 0.55, 0.42, 0, 0.8],
    ])
    for (const s of [-1, 1]) {
      egg(g, hair, s * 0.17, -0.223, 0.614, 0.214, 0.078, 0.054).rotation.z = -s * 0.32
      egg(g, hair, s * 0.562, -0.16, 0.245, 0.096, 0.23, 0.157).rotation.x = -0.48
    }
    egg(g, skin, 0, -0.312, 0.626, 0.174, 0.072, 0.036)
  }
  curve(
    g,
    black,
    [
      [-0.155, -0.34, 0.618],
      [0, -0.294, 0.655],
      [0.155, -0.34, 0.618],
    ],
    0.025,
  )
  // Sculpted slicked hair, tied into a folded topknot.
  form(g, hair, [
    [0.146, 0.564, 0.473, -0.09, 0.72],
    [0.23, 0.665, 0.61, -0.028, 0.88],
    [0.413, 0.605, 0.564, -0.06, 1],
    [0.558, 0.435, 0.409, -0.09, 1],
    [0.634, 0.19, 0.207, -0.082, 0.92],
    [0.65, 0.01, 0.01, -0.05, 0.78],
  ])
  egg(g, hair, 0, 0.028, -0.313, 0.61, 0.504, 0.414)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const a = 0.48 + i * 0.42
      curve(
        g,
        locks,
        [
          [s * sin(a) * 0.662, 0.245, cos(a) * 0.612 - 0.028],
          [s * sin(a) * 0.608, 0.41, cos(a) * 0.568 - 0.06],
          [s * sin(a) * 0.434, 0.56, cos(a) * 0.41 - 0.09],
          [s * 0.08, 0.645, -0.095],
        ],
        0.009,
      )
    }
  }
  egg(g, hair, 0, 0.681, -0.118, 0.17, 0.182, 0.167)
  egg(g, gold, 0, 0.708, -0.105, 0.18, 0.062, 0.183)
  egg(g, hair, 0, 0.816, -0.014, 0.301, 0.145, 0.29).rotation.x = 0.21
  egg(g, hair, 0, 0.827, 0.147, 0.324, 0.132, 0.16).rotation.x = 0.19
}
function belt(g, red) {
  const cloth = mat(red ? 0xdb1826 : 0x1556da),
    fold = mat(red ? 0x921029 : 0x102f8a)
  egg(g, fold, 0, -0.242, -0.029, 0.51, 0.288, 0.608)
  form(g, cloth, [
    [-0.48, 0.21, 0.23, 0.052, 0.58],
    [-0.33, 0.266, 0.52, 0.084, 0.79],
    [-0.19, 0.32, 0.6, 0.096, 0.98],
    [0.09, 0.42, 0.643, 0.12, 1],
  ])
  for (let i = 0; i < 3; i++) {
    let h = i * 0.109 - 0.211,
      w = 0.841 + i * 0.022,
      d = 0.728 + i * 0.027
    form(g, cloth, [
      [h - 0.01, w - 0.054, d - 0.052, 0.015, 0.6],
      [h + 0.014, w, d, 0.015, 0.82],
      [h + 0.091, w, d, 0.015, 1],
      [h + 0.13, w - 0.031, d - 0.023, 0.015, 1],
    ])
  }
  for (const s of [-1, 1]) {
    egg(g, cloth, s * 0.151, -0.064, -0.723, 0.221, 0.124, 0.11).rotation.z = s * 0.34
    egg(g, fold, s * 0.136, -0.235, -0.719, 0.088, 0.211, 0.066).rotation.z = s * 0.32
    for (let j = 0; j < 4; j++) {
      const x = s * (0.11 + j * 0.089)
      curve(
        g,
        j === 0 || j === 3 ? gold : cloth,
        [
          [x, -0.14, 0.757 - x * x * 0.55],
          [x * 1.14, -0.27, 0.78 - x * x * 0.42],
          [x * 1.24, -0.526 + 0.04 * j, 0.805 - x * x * 0.48],
        ],
        0.023,
      )
    }
  }
  egg(g, cloth, 0, -0.046, -0.81, 0.119, 0.14, 0.098)
}
function hand(g, skin, s) {
  egg(g, skin, 0, 0, 0, 0.218, 0.221, 0.16)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.097
    egg(g, skin, x, 0.161, 0.026, 0.067, 0.152 - 0.023 * Math.abs(j - 1), 0.101).rotation.x = 0.27
  }
  egg(g, skin, -s * 0.18, 0.015, 0.096, 0.096, 0.153, 0.102).rotation.z = s * 0.55
}
export function wrestler(scene, red, blur) {
  const root = group(scene),
    body = group(root),
    head = group(body)
  const skin = mat(red ? 0xd98253 : 0xffaa72)
  shade(root, blur, 0, 0, 3.8, 2.9, 0.45)
  shade(root, blur, 0, 0, 2.4, 1.8, 0.42)
  form(body, skin, [
    [-0.38, 0.03, 0.03, 0, 0.6],
    [-0.27, 0.655, 0.53, 0.02, 0.69],
    [0.02, 0.824, 0.714, 0.07, 0.63],
    [0.19, 0.874, 0.823, 0.096, 0.95],
    [0.434, 0.897, 0.835, 0.113, 1],
    [0.678, 0.847, 0.727, 0.133, 1],
    [0.884, 0.864, 0.652, 0.147, 0.93],
    [1.048, 0.718, 0.534, 0.183, 0.84],
    [1.18, 0.493, 0.446, 0.238, 0.64],
    [1.37, 0.35, 0.33, 0.31, 0.52],
    [1.42, 0.01, 0.01, 0.31, 0.55],
  ])
  belt(body, red)
  face(head, skin, red)
  const legs = [],
    arms = []
  for (const s of [-1, 1]) {
    const thigh = group(root),
      shin = group(root),
      foot = group(root)
    form(
      thigh,
      skin,
      [
        [-0.33, 0, 0, 0, 0.48],
        [-0.16, 0.36, 0.36, 0, 0.58],
        [0.28, 0.445, 0.459, 0, 0.82],
        [0.8, 0.385, 0.39, 0, 1],
        [1, 0.341, 0.353, 0, 1],
        [1.34, 0.21, 0.21, 0, 0.89],
        [1.44, 0.001, 0.001, 0, 0.8],
      ],
      24,
    )
    form(
      shin,
      skin,
      [
        [-0.44, 0.01, 0.01, 0, 0.71],
        [-0.19, 0.259, 0.26, 0, 0.82],
        [0.24, 0.315, 0.321, 0, 0.91],
        [0.67, 0.262, 0.245, 0, 0.9],
        [1, 0.196, 0.206, 0, 0.8],
        [1.07, 0, 0, 0, 0.6],
      ],
      24,
    )
    egg(foot, skin, 0, 0.148, 0.053, 0.257, 0.153, 0.379)
    form(
      shin,
      wrap,
      [
        [0.697, 0.252, 0.24, 0, 0.6],
        [0.704, 0.264, 0.251, 0, 0.78],
        [0.82, 0.245, 0.238, 0, 0.99],
        [0.83, 0.237, 0.231, 0, 0.79],
        [0.84, 0.249, 0.241, 0, 0.95],
        [0.94, 0.229, 0.234, 0, 1],
        [0.96, 0.21, 0.21, 0, 0.68],
      ],
      24,
      2,
    )
    egg(foot, skin, 0, 0.12, 0.255, 0.27, 0.12, 0.222)
    for (let i = 0; i < 5; i++)
      egg(
        foot,
        skin,
        s * (i * 0.098 - 0.191),
        0.088,
        0.432 - i * 0.025,
        0.077 - i * 0.005,
        0.083,
        0.123 - i * 0.009,
      )
    const shadow = shade(root, blur, 0, 0, 1.21, 1.48, 0.72)
    legs.push({ s, thigh, shin, foot, shadow })
    const upper = group(root),
      lower = group(root),
      palm = group(root)
    form(
      upper,
      skin,
      [
        [-0.41, 0.005, 0.005, 0, 0.7],
        [-0.24, 0.267, 0.255, 0, 0.92],
        [0.02, 0.35, 0.362, 0, 1],
        [0.42, 0.343, 0.332, 0, 1],
        [0.83, 0.301, 0.297, 0, 0.89],
        [1.08, 0.246, 0.246, 0, 0.87],
        [1.34, 0.002, 0.002, 0, 0.79],
      ],
      28,
    )
    form(
      lower,
      skin,
      [
        [-0.39, 0.005, 0.005, 0, 0.75],
        [-0.23, 0.224, 0.228, 0, 0.85],
        [0.13, 0.3, 0.294, 0, 1],
        [0.42, 0.279, 0.268, 0, 1],
        [0.82, 0.201, 0.193, 0, 0.89],
        [1, 0.165, 0.167, 0, 0.81],
        [1.16, 0.01, 0.01, 0, 0.72],
      ],
      28,
    )
    for (let j = 0; j < 3; j++) {
      const y = 0.578 + j * 0.108,
        w = 0.275 - j * 0.018
      form(
        lower,
        wrap,
        [
          [y, w - 0.02, w - 0.02, 0, 0.6],
          [y + 0.021, w, w, 0, 0.9],
          [y + 0.102, w - 0.013, w - 0.013, 0, 1],
          [y + 0.13, w - 0.03, w - 0.03, 0, 0.89],
        ],
        24,
        1,
      )
    }
    hand(palm, skin, s)
    arms.push({ s, upper, lower, palm })
  }
  root.scale.setScalar(0.925)
  bake(root)
  let step = 0
  function pose(p, t, dt, ready) {
    let { x, z, angle, action, clock, vx, vz } = p
    const push = action === 'push' ? Math.pow(sin(PI * Math.min(clock / 0.38, 1)), 2) : 0
    const charge = action === 'charge' ? 1 : 0,
      guard = action === 'brace' ? 1 : 0
    const hit = action === 'stun' ? Math.min(1, p.stun * 5) : 0
    const win = action === 'win' ? Math.min(clock * 2.7, 1) : 0,
      fall = action === 'out' ? Math.min(1, clock * 2.4) : 0
    const breath = sin(t * 3.4 + (red ? 1.7 : 0))
    let speed = Math.min(1, Math.hypot(vx, vz) * 0.34)
    step += dt * (6 + speed * 8)
    const bob = breath * 0.039 + speed * 0.074 * Math.abs(sin(step))
    const h = 0.98 + bob - 0.145 * guard - 0.13 * charge + 0.09 * push + 0.2 * win
    root.position.set(x, fall * 0.26 + Math.max(0, hit - 0.3) * 0.07, z)
    for (const o of root.children) if (o.material?.map) o.visible = !fall
    root.rotation.order = 'YXZ'
    root.rotation.set(fall * -1.31, angle, hit * 0.078, 'YXZ')
    body.position.set(0, h, -0.051)
    body.rotation.x =
      0.127 + 0.027 * breath + 0.17 * push + 0.27 * charge - 0.34 * hit - 0.2 * win + 0.086 * guard
    head.position.set(0, 1.426, 0.378)
    head.rotation.set(0.022 + guard * 0.14 - 0.08 * win, ready ? (red ? 0.21 : -0.21) : 0, 0)
    for (const { s, thigh, shin, foot, shadow } of legs) {
      const f = vec(
        s * (0.86 + 0.116 * guard - 0.155 * win),
        0,
        -0.101 + s * (red ? -0.287 : 0.287) + speed * 0.31 * sin(step) * s,
      )
      foot.position.copy(f)
      foot.rotation.y = s * 0.628
      foot.position.y = 0.2 * speed * Math.max(0, s * cos(step))
      shadow.position.set(f.x, 0.018, f.z + 0.08)
      const knee = vec(
        s * (0.857 + 0.09 * guard - 0.103 * win),
        h - 0.29 + 0.085 * win + foot.position.y,
        0.411 + s * (red ? -0.18 : 0.18) + speed * 0.14 * sin(step) * s,
      )
      connect(thigh, vec(s * 0.438, h - 0.12, -0.104), knee)
      connect(shin, knee, f.add(vec(0, 0.212 + foot.position.y, 0)))
    }
    for (const { s, upper, lower, palm } of arms) {
      const near = s === (red ? 1 : -1)
      const lean = near ? -0.132 : 0.132,
        swing = s * 0.059 * sin(step) * speed
      const shoulder = vec(s * 0.708, h + 0.827, 0.211 + 0.16 * push + 0.24 * charge - 0.228 * hit)
      const elbow = vec(
        s * (1.062 - 0.19 * push - 0.057 * guard),
        h + 0.329 + lean * 0.53 + swing + 0.412 * push + 0.223 * guard + win * 0.906,
        0.589 + lean + 0.47 * push - 0.213 * hit + 0.12 * charge,
      )
      const wrist = vec(
        s * (0.833 - 0.27 * push - 0.399 * guard + win * 0.19),
        h + 0.495 + lean * 1.17 + breath * 0.045 + swing + 0.39 * push + 0.339 * guard + win * 1.383,
        1.235 + lean + 0.608 * push - 0.11 * guard - 0.28 * hit - 0.952 * win,
      )
      connect(upper, shoulder, elbow)
      connect(lower, elbow, wrist)
      palm.position.copy(wrist)
      palm.rotation.set(0.33 - 0.24 * push - 0.62 * win, -s * 0.64, s * 0.18, 'YXZ')
    }
  }
  return { root, head, pose }
}
