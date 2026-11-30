if (window === window.top) {
  const selector = '[data-ui-source]'
  const toolbar = document.createElement('div')
  toolbar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483647;display:flex;flex-wrap:wrap;gap:6px;width:max-content;max-width:calc(100% - 24px);pointer-events:none'

  function addToggle(label, borderColor) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.setAttribute('aria-pressed', 'false')
    button.style.cssText = 'pointer-events:auto;padding:7px 10px;border:1px solid ' + borderColor + ';border-radius:6px;background:#182434;color:#fff;font:12px system-ui;cursor:pointer'
    toolbar.append(button)
    return button
  }

  const toggle = addToggle('Inspect raw controls', '#5b86b5')
  const highlight = addToggle('Highlight raw controls', '#ef4444')
  const highlightStyles = document.createElement('style')
  highlightStyles.textContent = 'html[data-highlight-raw-controls] ' + selector
    + ' { outline: 2px solid #ef4444 !important; outline-offset: -2px !important; }'
  document.head.append(highlightStyles)
  highlight.addEventListener('click', () => {
    const active = document.documentElement.toggleAttribute('data-highlight-raw-controls')
    highlight.setAttribute('aria-pressed', String(active))
    highlight.style.backgroundColor = active ? '#7f1d1d' : '#182434'
  })

  const overlay = document.createElement('div')
  overlay.setAttribute('aria-hidden', 'true')
  overlay.style.cssText = 'position:fixed;inset:auto;margin:0;padding:0;border:0;background:transparent;overflow:visible;z-index:2147483647;pointer-events:none;outline:2px solid #4295f5'
  const tooltip = document.createElement('span')
  tooltip.style.cssText = 'position:absolute;display:block;box-sizing:border-box;width:max-content;padding:5px 7px;border-radius:4px;background:#182434;color:#fff;font:12px ui-monospace,monospace;overflow-wrap:anywhere;line-height:1.35'
  overlay.append(tooltip)
  const topLayer = typeof overlay.showPopover === 'function'
  if (topLayer) overlay.popover = 'manual'
  else overlay.style.display = 'none'
  document.body.append(toolbar, overlay)

  let enabled = false
  let current
  let pointer
  let pending = 0

  function hide() {
    current = undefined
    if (topLayer) overlay.hidePopover()
    else overlay.style.display = 'none'
  }

  function draw(element) {
    const rect = element.getBoundingClientRect()
    if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= innerHeight) return hide()
    current = element
    Object.assign(overlay.style, {
      left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px',
    })
    tooltip.textContent = '<' + element.localName + '> ' + element.dataset.uiSource
    tooltip.style.left = Math.max(0, -rect.left) + 'px'
    tooltip.style.maxWidth = Math.max(60, innerWidth - Math.max(0, rect.left) - 8) + 'px'
    tooltip.style.top = rect.top < 48 ? 'calc(100% + 4px)' : 'auto'
    tooltip.style.bottom = rect.top < 48 ? 'auto' : 'calc(100% + 4px)'
    if (topLayer && !overlay.matches(':popover-open')) overlay.showPopover()
    else if (!topLayer) overlay.style.display = 'block'
  }

  function move(event) {
    pointer = [event.clientX, event.clientY]
    const element = event.target.closest?.(selector)
    if (element === current) return
    if (element) draw(element)
    else hide()
  }

  function refresh() {
    if (pending || !pointer) return
    pending = requestAnimationFrame(() => {
      pending = 0
      const element = document.elementFromPoint(...pointer)?.closest(selector)
      if (element && enabled) draw(element)
      else hide()
    })
  }

  toggle.addEventListener('click', () => {
    enabled = !enabled
    toggle.setAttribute('aria-pressed', String(enabled))
    toggle.style.backgroundColor = enabled ? '#1f527e' : '#182434'
    if (enabled) {
      document.addEventListener('pointermove', move, { passive: true })
      document.documentElement.addEventListener('pointerleave', hide)
      window.addEventListener('scroll', refresh, { capture: true, passive: true })
      window.addEventListener('resize', refresh, { passive: true })
    } else {
      document.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', hide)
      window.removeEventListener('scroll', refresh, true)
      window.removeEventListener('resize', refresh)
      hide()
    }
  })
}
