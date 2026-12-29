// Same publisher and three display modes as electerm.org/src/js/parts/site.js.
export function initAds () {
  const wrapper = document.querySelector('#ethical-ad')
  const unit = wrapper.querySelector('.ethical-ad-unit')
  const mobile = window.matchMedia('(max-width: 479px)')
  const wide = window.matchMedia('(min-width: 1420px)')

  function updateMode () {
    unit.dataset.eaType = mobile.matches ? 'text' : 'image'
    unit.classList.toggle('horizontal', !mobile.matches && !wide.matches)
  }

  function reserveSpace () {
    document.body.style.setProperty('--ad-height', wrapper.offsetHeight + 'px')
  }

  // A single resize can cross both breakpoints.
  let timer
  function resize () {
    clearTimeout(timer)
    timer = setTimeout(() => {
      updateMode()
      window.ethicalads?.reload?.()
    }, 150)
  }

  const observer = new ResizeObserver(reserveSpace)
  function close () {
    clearTimeout(timer)
    observer.disconnect()
    mobile.removeEventListener('change', resize)
    wide.removeEventListener('change', resize)
    wrapper.hidden = true
    document.body.style.removeProperty('--ad-height')
  }

  updateMode()
  observer.observe(wrapper)
  mobile.addEventListener('change', resize)
  wide.addEventListener('change', resize)
  wrapper.querySelector('.ad-close-btn').addEventListener('click', close)
  const script = document.createElement('script')
  script.async = true
  script.src = 'https://media.ethicalads.io/media/client/ethicalads.min.js'
  script.addEventListener('error', close)
  document.body.appendChild(script)
}
