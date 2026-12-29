import zh from '../../data/zh-cn.json'
import en from '../../data/en.json'

export function initLanguage (renderGuide, renderStatus) {
  const toggle = document.querySelector('#lang')
  const labels = document.querySelectorAll('[data-i18n]')
  toggle.addEventListener('click', () => {
    const english = document.documentElement.lang !== 'en'
    const copy = english ? en : zh
    document.documentElement.lang = english ? 'en' : 'zh-CN'
    document.title = copy.title
    document.querySelector('h1').innerHTML = copy.heading
    document.querySelector('.primary').href = copy.downloadUrl
    document.querySelector('.ad-close-btn').setAttribute('aria-label', copy.closeAd)
    for (const label of labels) label.textContent = copy[label.dataset.i18n]
    toggle.querySelector('span').textContent = english ? '中文' : 'EN'
    toggle.lang = english ? 'zh-CN' : 'en'
    renderGuide(copy)
    renderStatus(copy)
  })
}
