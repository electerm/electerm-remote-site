import zh from '../../data/zh-cn.json'

export function initGuide () {
  const modes = document.querySelectorAll('#guide .switch button')
  const steps = document.querySelectorAll('#guide ol li')
  const hint = document.querySelector('#hint')
  const limits = document.querySelector('#free-limits')
  const selfHost = document.querySelector('#self-host')
  const setup = document.querySelector('#setup')
  const command = document.querySelector('#command')
  const copyButton = document.querySelector('#copy-command')
  let copy = zh
  let mode = 0
  let reset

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
    selfHost.hidden = mode !== 2
    setup.hidden = mode !== 2
    copyButton.textContent = copy.copyCommand
  }

  copyButton.addEventListener('click', async () => {
    clearTimeout(reset)
    try {
      await navigator.clipboard.writeText(command.textContent)
      copyButton.textContent = copy.copied
    } catch {
      window.getSelection().selectAllChildren(command)
      copyButton.textContent = copy.copyManually
    }
    reset = setTimeout(() => { copyButton.textContent = copy.copyCommand }, 2500)
  })
  document.querySelector('#deploy-nav').addEventListener('click', () => modes[2].click())
  modes.forEach((button, index) => {
    button.addEventListener('click', () => {
      mode = index
      render(copy)
    })
  })
  return render
}
