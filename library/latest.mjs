// MIT · Farshore contributors. Commit synchronously only if still current.
export function latest(load, commit) {
  let active
  function cancel() {
    const old = active
    active = undefined
    old?.abort()
  }
  async function run(input) {
    const prior = active
    const task = active = new AbortController()
    prior?.abort()
    try {
      if (task !== active) return false
      const value = await load(input, task.signal)
      if (task !== active) return false
      commit(value)
      return true
    } catch (error) {
      if (task !== active) return false
      throw error
    } finally {
      if (task === active) active = undefined
    }
  }
  return {run, cancel}
}
