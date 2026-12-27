// MIT · Farshore contributors. Already running work is allowed to finish.
export async function pool(items, limit, work, signal) {
  if (!Number.isSafeInteger(limit) || limit < 1 || !Array.isArray(items) || typeof work !== 'function')
    throw new TypeError('Expected an array, a positive concurrency limit and a worker')
  const results = new Array(items.length)
  let cursor = 0, stopped = false, reason
  async function worker() {
    while (!stopped && cursor < results.length) {
      try {
        signal?.throwIfAborted()
        const i = cursor++
        results[i] = await work(items[i], i, signal)
      } catch (error) {
        if (!stopped) { stopped = true; reason = error }
      }
    }
  }
  await Promise.all(Array.from({length: Math.min(limit, results.length)}, worker))
  if (stopped) throw reason
  signal?.throwIfAborted()
  return results
}
