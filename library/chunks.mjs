// MIT · Farshore contributors. Square XZ window, in world units.
export function chunks(size = 64, radius = 2) {
  if (!Number.isFinite(size) || size <= 0 || !Number.isInteger(radius) || radius < 0 || radius > 64)
    throw new RangeError('Invalid cell size or radius')
  let active = new Map(), lastX, lastZ
  return (x, z) => {
    if (![x,z].every(Number.isFinite)) throw new TypeError('Expected finite coordinates')
    const a = Math.floor(x / size), b = Math.floor(z / size)
    if ([a,b].some(n => Math.abs(n) >= Number.MAX_SAFE_INTEGER - radius)) throw new RangeError('Out of bounds')
    const enter = [], leave = []
    if (a === lastX && b === lastZ) return {enter,leave}
    const next = new Map()
    for (let i = a-radius; i <= a+radius; i++) for (let j = b-radius; j <= b+radius; j++) {
      const key = i+','+j
      const cell = active.get(key) ?? Object.freeze({key,x:i,z:j})
      if (!active.has(key)) enter.push(cell)
      next.set(key,cell)
    }
    for (const [key,cell] of active) if (!next.has(key)) leave.push(cell)
    active = next
    lastX = a
    lastZ = b
    return {enter,leave}
  }
}
