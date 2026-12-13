import * as T from 'three'
import { mat, random } from './art.js'

// Rows beside the ring are close enough for parallax, unlike the distant stands.
export function crowd(scene) {
  const rand = random(132)
  const colors = [0x194887, 0x354575, 0x1e665f, 0x93424d, 0xbc6835, 0x743c67, 0x45214d]
  const skin = [0xd97753, 0xf2a36d, 0xbc5f43, 0xe68c65]
  const guests = []
  const temp = new T.Object3D(),
    part = new T.Object3D(),
    combined = new T.Matrix4()
  for (const s of [-1, 1])
    for (let row = 0; row < 5; row++)
      for (let seat = 0; seat < 14; seat++) {
        guests.push({
          s,
          x: s * (7.58 + row * 0.967),
          z: seat * 0.939 - 5.74 + (row % 2) * 0.455,
          y: -0.47 + row * 0.179 + rand() * 0.125,
          size: 0.73 + 0.19 * rand(),
          robe: colors[Math.floor(rand() * colors.length)],
          skin: skin[Math.floor(rand() * skin.length)],
          phase: rand() * 6.28,
          style: Math.floor(rand() * 3),
        })
      }
  const geo = new T.SphereGeometry(1, 12, 9)
  const material = mat(0xffffff)
  const members = new T.InstancedMesh(geo, material, guests.length * 9)
  const color = new T.Color()
  function update(t, init = false) {
    let idx = 0
    function add(x, y, z, w, h, d, c) {
      part.position.set(x, y, z)
      part.scale.set(w, h, d)
      part.updateMatrix()
      members.setMatrixAt(idx, combined.multiplyMatrices(temp.matrix, part.matrix))
      if (init) members.setColorAt(idx, color.setHex(c).multiplyScalar(0.56))
      idx++
    }
    for (const g of guests) {
      const { x, y, z, s, size, robe, style, phase } = g
      const excitement = Math.sin(t * 3 + phase)
      temp.position.set(x, y + excitement * 0.043, z)
      temp.rotation.y = -s * 1.571 + Math.atan2(-z, Math.abs(x)) * s
      temp.scale.setScalar(size)
      temp.updateMatrix()
      add(0, -0.303, 0, 0.443, 0.512, 0.336, robe)
      add(0, 0.157, 0.043, 0.329, 0.312, 0.322, g.skin)
      add(0, 0.27, -0.036, 0.36, 0.313, 0.361, 0x21172c)
      add(0, 0.374, 0.013, 0.365, 0.071, 0.357, style === 0 ? 0xffebce : style === 1 ? robe : 0x21172c)
      add(0, 0.534, -0.122, 0.16, 0.144, 0.158, 0x21172c)
      for (const sign of [-1, 1]) {
        add(sign * 0.124, 0.149, 0.346, 0.024, 0.035, 0.021, 0x21172c)
        add(sign * 0.31, -0.24 + 0.076 * excitement, 0.262, 0.111, 0.134, 0.112, g.skin)
      }
    }
    members.instanceMatrix.needsUpdate = true
  }
  update(0, true)
  scene.add(members)
  return update
}
