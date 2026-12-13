export function createAudio() {
  let ctx,
    bus,
    buffer,
    muted = false
  try {
    muted = localStorage.getItem('muted') === 'true'
  } catch {
    /* Storage is optional for local files. */
  }
  function unlock() {
    if (!window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext()
      bus = ctx.createGain()
      bus.connect(ctx.destination)
      bus.gain.value = muted ? 0 : 0.45
      buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const samples = buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    if (ctx.state === 'suspended') ctx.resume()
  }
  function note(f, end, duration, vol, delay = 0, noise = false) {
    const t = ctx.currentTime + delay,
      gain = ctx.createGain()
    gain.connect(bus)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    const source = noise ? ctx.createBufferSource() : ctx.createOscillator()
    let pitch = source
    if (noise) {
      pitch = ctx.createBiquadFilter()
      pitch.type = 'bandpass'
      source.buffer = buffer
      source.connect(pitch)
    }
    pitch.connect(gain)
    pitch.frequency.setValueAtTime(f, t)
    pitch.frequency.exponentialRampToValueAtTime(end, t + duration * 0.7)
    source.start(t)
    source.stop(t + duration)
  }
  function play(name, win) {
    if (!ctx || muted) return
    switch (name) {
      case 'begin':
        note(164, 48, 0.66, 1)
        note(840, 650, 0.16, 0.29, 0, true)
        for (const f of [390, 580, 907, 1180]) note(f, f * 0.99, 1.4, 0.09, 0.04)
        break
      case 'result':
        note(950, 440, 1.85, 0.34, 0, true)
        for (const [i, f] of (win ? [392, 494, 587, 784] : [392, 330, 247, 196]).entries()) {
          note(f, f, 0.98, 0.3, 0.16 * i)
          note(f * 2, f * 2, 1.25, 0.078, 0.16 * i)
          note(120, 51, 0.36, 0.78, 0.16 * i)
        }
        break
      case 'swing':
        note(1120, 340, 0.19, 0.26, 0, true)
        break
      case 'charge':
        note(240, 1300, 0.51, 0.51, 0, true)
        note(79, 142, 0.31, 0.26)
        break
      case 'block':
      case 'counter':
      case 'clash':
        note(1800, 680, 0.25, 0.6, 0, true)
        note(126, 65, 0.4, 0.89)
        note(550, 534, 0.54, 0.11)
        break
      case 'hit':
      case 'slam':
        note(151, 42, 0.49, 1.36)
        note(2360, 450, 0.24, 0.82, 0, true)
        if (name === 'slam') note(75, 41, 0.63, 1.05, 0.072)
        break
      default:
        note(570, 450, 0.12, 0.17)
    }
  }
  return {
    unlock,
    play,
    get muted() {
      return muted
    },
    toggle() {
      unlock()
      muted = !muted
      try {
        localStorage.setItem('muted', String(muted))
      } catch {
        /* Keep session preference. */
      }
      if (bus) bus.gain.value = muted ? 0 : 0.45
      play('click')
    },
  }
}
