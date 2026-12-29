import zh from '../../data/zh-cn.json'

export function initStatus () {
  const health = document.querySelector('#health')
  let copy = zh
  let state = 'unknown'
  let pending = false

  function render (language) {
    copy = language
    health.textContent = copy.states[state]
    health.dataset.status = state
  }

  async function refresh () {
    if (document.hidden || pending) return
    pending = true
    try {
      const response = await fetch('https://remote-status.electerm.org/api/status', {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(5000)
      })
      const report = await response.json()
      const fresh = Math.abs(Date.now() - Date.parse(report.checkedAt)) <= 60000
      state = response.ok && fresh && Object.hasOwn(copy.states, report.status) ? report.status : 'unavailable'
    } catch {
      state = 'unavailable'
    } finally {
      pending = false
      render(copy)
    }
  }

  refresh()
  document.addEventListener('visibilitychange', refresh)
  setInterval(refresh, 30000)
  return render
}
