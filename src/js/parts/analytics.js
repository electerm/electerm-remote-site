// Share the Google Analytics property with electerm.org.
export function loadAnalytics () {
  const id = 'G-LCY5SM7M8J'
  const script = document.createElement('script')
  script.async = true
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id
  document.head.appendChild(script)
  window.dataLayer = window.dataLayer || []
  function gtag () { window.dataLayer.push(arguments) }
  gtag('js', new Date())
  gtag('config', id)
}
