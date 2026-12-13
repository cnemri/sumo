const { min, max, hypot, sin, cos, atan2, PI } = Math
const TAU = 2 * PI
export const limit = 4.62
const turn = (v) => (((v % TAU) + 3 * PI) % TAU) - PI
function createFighter(side) {
  return {
    x: -side * 2.08,
    z: 0,
    vx: 0,
    vz: 0,
    angle: side * 1.35,
    action: 'idle',
    clock: 0,
    stamina: 100,
    recover: 0,
    stun: 0,
    landed: false,
    chargeCD: 0,
    pushCD: 0,
    braceCD: 0,
  }
}
function act(p, action) {
  p.action = action
  p.clock = 0
  p.landed = false
}
function spend(p, cost) {
  p.stamina = max(0, p.stamina - cost)
  p.recover = 0.48
}
function toward(p, q) {
  const x = q.x - p.x,
    z = q.z - p.z,
    d = hypot(x, z) || 0.001
  return { x: x / d, z: z / d, d }
}

export class Match {
  constructor(emit = () => {}, rand = Math.random) {
    this.emit = emit
    this.rand = rand
    this.reset()
  }
  reset() {
    this.score = [0, 0]
    this.round = 1
    this.setup()
  }
  setup() {
    this.players = [createFighter(1), createFighter(-1)]
    this.phase = 'ready'
    this.time = 60
    this.elapsed = 0
    this.result = null
    this.ai = { think: 0.62, strafe: 0, plan: 'advance', length: 0.8 }
  }
  begin() {
    if (this.phase === 'result') {
      if (this.result.final) this.reset()
      else {
        this.round++
        this.setup()
      }
    }
    if (this.phase === 'ready') {
      this.phase = 'fight'
      this.emit('begin')
    }
  }
  cpu(dt) {
    const ai = this.ai,
      [q, p] = this.players,
      { x, z, d } = toward(p, q)
    ai.think -= dt
    ai.length -= dt
    const radius = hypot(p.x, p.z)
    const attack = q.action === 'charge' || q.action === 'push'
    const difficulty = min(3, this.round)
    if (ai.length <= 0) {
      ai.strafe = (this.rand() - 0.5) * 1.13
      ai.length = 0.48 + this.rand() * 0.69
      ai.plan = 'advance'
    }
    let push = false,
      charge = false
    if (ai.think <= 0 && p.action === 'idle') {
      const chance = this.rand()
      ai.think = 0.61 + this.rand() * 0.58 - difficulty * 0.076
      if (attack && chance < 0.06 + difficulty * 0.083 && p.stamina > 16) {
        ai.plan = 'guard'
        ai.length = 0.44
      } else if (d < 2.8 && p.stamina >= 18) {
        push = true
        ai.plan = 'advance'
      } else if (d < 5.6 && d > 2.66 && chance < 0.52 && p.stamina >= 35 && p.chargeCD <= 0) {
        charge = true
        ai.plan = 'advance'
      } else if (p.stamina < 22 && radius < 3.2) {
        ai.plan = 'recover'
        ai.length = 0.61
      }
    }
    let speed = ai.plan === 'recover' ? 0.37 : 0.708 + difficulty * 0.05
    const offset = d < 2.45 ? 0 : ai.strafe
    const inward = max(0, radius - 2.95) * 0.27
    return {
      x: speed * x - z * offset - p.x * inward,
      z: speed * z + x * offset - p.z * inward,
      push,
      charge,
      brace: ai.plan === 'guard',
    }
  }
  move(p, q, input, dt) {
    const dir = toward(p, q)
    p.clock += dt
    for (const k of ['chargeCD', 'pushCD', 'braceCD', 'recover', 'stun']) p[k] = max(0, p[k] - dt)
    if (
      (p.action === 'push' && p.clock >= 0.38) ||
      (p.action === 'charge' && p.clock >= 0.48) ||
      (p.action === 'stun' && p.stun <= 0)
    )
      act(p, 'idle')
    if (p.action === 'brace' && (!input.brace || p.stamina <= 0)) {
      act(p, 'idle')
      p.braceCD = 0.23
    }
    if (p.action === 'idle') {
      if (input.brace && p.stamina >= 5 && !p.braceCD) act(p, 'brace')
      else if (input.charge && !p.chargeCD && p.stamina >= 34) {
        act(p, 'charge')
        p.chargeCD = 1.48
        spend(p, 34)
        p.angle = atan2(dir.x, dir.z)
        this.emit('charge', p)
      } else if (input.push && !p.pushCD && p.stamina >= 17) {
        act(p, 'push')
        p.pushCD = 0.515
        spend(p, 17)
        this.emit('swing', p)
      }
    }
    const a = p.action
    if (a === 'brace') spend(p, 15 * dt)
    if (!p.recover) p.stamina = min(100, p.stamina + 24 * dt)
    if (a !== 'charge' && a !== 'stun') {
      p.angle += turn(atan2(dir.x, dir.z) - p.angle) * min(1, dt * 18)
    }
    const norm = max(1, hypot(input.x, input.z))
    let speed = (a === 'brace' ? 0.62 : 3.26) * (p.stamina < 8 ? 0.68 : 1)
    let dx = (input.x / norm) * speed,
      dz = (input.z / norm) * speed
    // A small angular assist makes it possible to press forward on an eight-way keyboard.
    if (p === this.players[0] && dir.d < 3.4 && dx * dir.x + dz * dir.z > 0.72 * speed) {
      dx = speed * dir.x
      dz = speed * dir.z
    }
    let response = a === 'brace' ? 21 : 11
    if (a === 'stun') {
      dx = dz = 0
      response = 6.9
    }
    if (a === 'charge') {
      const surge = p.landed ? 1 : p.clock < 0.115 ? -0.88 : p.clock < 0.4 ? 10.9 : 3.7
      dx = sin(p.angle) * surge
      dz = cos(p.angle) * surge
      response = 28
    }
    if (a === 'push' && p.clock < 0.18 && !p.landed) {
      dx += dir.x * 1.24
      dz += dir.z * 1.24
    }
    const approach = 1 - Math.exp(-response * dt)
    p.vx += (dx - p.vx) * approach
    p.vz += (dz - p.vz) * approach
    p.x += dt * p.vx
    p.z += dt * p.vz
  }
  attack(p, dir) {
    if (p.landed) return 0
    if (p.action === 'push' && p.clock >= 0.073 && p.clock < 0.248 && dir.d < 2.89) return 1
    if (
      p.action === 'charge' &&
      p.clock > 0.128 &&
      p.clock < 0.42 &&
      dir.d < 2.32 &&
      dir.x * sin(p.angle) + dir.z * cos(p.angle) > 0.63
    )
      return 2
    return 0
  }
  stun(p, x, z, speed, time) {
    act(p, 'stun')
    p.stun = time
    p.vx = x * speed
    p.vz = z * speed
  }
  collide() {
    const [a, b] = this.players
    const ab = toward(a, b),
      ba = toward(b, a)
    const { x, z, d } = ab
    const one = this.attack(a, ab),
      two = this.attack(b, ba)
    if (one && one === two) {
      this.stun(a, -x, -z, 5, 0.24)
      this.stun(b, x, z, 5, 0.24)
      this.emit('clash', a, b)
    } else if (one || two) {
      const [p, q, dir] = one > two ? [a, b, ab] : [b, a, ba]
      const heavy = max(one, two) === 2,
        block = q.action === 'brace'
      p.landed = true
      if (block && q.clock < 0.31) {
        this.stun(p, -dir.x, -dir.z, heavy ? 11 : 7.5, 0.36)
        spend(q, 5)
        this.emit('counter', p, q)
      } else {
        const fatigue = min(2.5, 1 + max(0, this.elapsed - 9) * 0.055)
        const power = (heavy ? 10.6 : 6.7) * (q.stamina < 15 ? 1.19 : 1) * fatigue
        if (block) {
          q.vx += dir.x * power * 0.58
          q.vz += dir.z * power * 0.58
          spend(q, heavy ? 23 : 12)
        } else {
          this.stun(q, dir.x, dir.z, power, heavy ? 0.295 : 0.18)
          spend(q, heavy ? 9 : 4)
        }
        p.vx = dir.x * 0.86
        p.vz = dir.z * 0.86
        this.emit(block ? 'block' : heavy ? 'slam' : 'hit', p, q)
      }
    }
    if (d < 2.06) {
      const overlap = 2.06 - d
      const weight = (p) => (p.action === 'brace' ? 3.5 : p.action === 'stun' ? 0.6 : 1)
      const f = weight(b) / (weight(a) + weight(b))
      a.x -= x * overlap * f
      a.z -= z * overlap * f
      b.x += x * overlap * (1 - f)
      b.z += z * overlap * (1 - f)
      const inward = max(0, (a.vx - b.vx) * x + (a.vz - b.vz) * z)
      a.vx -= x * inward * f
      a.vz -= z * inward * f
      b.vx += x * inward * (1 - f)
      b.vz += z * inward * (1 - f)
    }
  }
  update(dt, input) {
    if (this.phase === 'ready') return
    this.elapsed += dt
    if (this.phase === 'result') {
      for (const p of this.players) p.clock += dt
      return
    }
    this.time = max(0, this.time - dt)
    const [a, b] = this.players
    const cpu = this.cpu(dt)
    this.move(a, b, input, dt)
    this.move(b, a, cpu, dt)
    this.collide()
    const r1 = hypot(a.x, a.z),
      r2 = hypot(b.x, b.z)
    if (max(r1, r2) > limit || this.time <= 0) {
      const winner = r1 < r2 ? 0 : 1
      this.score[winner]++
      this.result = {
        winner,
        final: this.score[winner] === 2,
        reason: this.time <= 0 ? 'Center control' : 'Ring out',
      }
      this.phase = 'result'
      this.elapsed = 0
      this.players.forEach((p, i) => {
        p.vx = p.vz = 0
        act(p, i === winner ? 'win' : 'out')
        if (i === winner) p.angle = 0
      })
      this.emit('result', winner)
    }
  }
}
