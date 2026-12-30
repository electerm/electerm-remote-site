import zh from '../../data/zh-cn.json'

export function initGuide () {
  const modes = document.querySelectorAll('#guide .switch button')
  const steps = document.querySelectorAll('#guide ol li')
  const hint = document.querySelector('#hint')
  const limits = document.querySelector('#free-limits')
  let copy = zh
  let mode = 0

  function render (language) {
    copy = language
    const guide = copy.guides[mode]
    modes.forEach((button, i) => {
      button.textContent = copy.guides[i].name
      button.setAttribute('aria-pressed', String(i === mode))
    })
    steps.forEach((li, i) => {
      li.querySelector('h3').textContent = guide.steps[i].title
      li.querySelector('p').textContent = guide.steps[i].body
    })
    limits.hidden = mode !== 0
    limits.querySelector('[data-i18n=limitsGuide]').hash = copy.limitsAnchor
    hint.textContent = guide.note
    if (mode === 2) {
      const link = document.createElement('a')
      link.href = document.querySelector('#deploy-nav').href
      link.textContent = copy.setup
      hint.append(' ', link)
    }
  }

  modes.forEach((button, index) => {
    button.addEventListener('click', () => {
      mode = index
      render(copy)
    })
  })
  return render
}
