// MIT · Farshore contributors. Bounded by entries, not bytes.
export function lru(capacity, dispose = () => {}) {
  if (!Number.isSafeInteger(capacity) || capacity < 1) throw new RangeError('Invalid capacity')
  const entries = new Map()
  function remove(key) {
    const value = entries.get(key)
    if (!entries.delete(key)) return false
    dispose(value, key)
    return true
  }
  return {
    get size() { return entries.size },
    get(key) {
      if (!entries.has(key)) return
      const value = entries.get(key)
      entries.delete(key)
      entries.set(key, value)
      return value
    },
    set(key, value) {
      const replaced = entries.has(key), old = entries.get(key)
      entries.delete(key)
      entries.set(key, value)
      if (entries.size > capacity) remove(entries.keys().next().value)
      if (replaced && !Object.is(old, value)) dispose(old, key)
    },
    remove,
    clear() { for (const key of [...entries.keys()]) remove(key) }
  }
}
