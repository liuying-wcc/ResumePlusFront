const ALLOWED_TAGS = new Set([
  'P', 'DIV', 'SPAN', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S',
  'UL', 'OL', 'LI', 'A', 'BLOCKQUOTE',
])
const REMOVED_TAGS = new Set([
  'SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META',
  'FORM', 'INPUT', 'BUTTON', 'SVG', 'MATH', 'TEMPLATE',
])

function safeStyle(style) {
  const rules = []
  if (/^(left|center|right|justify)$/.test(style.textAlign)) {
    rules.push(`text-align: ${style.textAlign}`)
  }
  for (const [property, value] of [['margin-left', style.marginLeft], ['margin-right', style.marginRight]]) {
    if (/^(?:0|(?:[1-9]\d?|[12]\d{2}|3[01]\d|320)px)$/.test(value)) {
      rules.push(`${property}: ${value}`)
    }
  }
  if (/^(bold|700)$/.test(style.fontWeight)) rules.push('font-weight: bold')
  if (style.fontStyle === 'italic') rules.push('font-style: italic')
  if (style.textDecorationLine === 'underline') rules.push('text-decoration: underline')
  return rules.join('; ')
}

export function sanitizeHtml(html) {
  if (!html) return ''
  const template = document.createElement('template')
  template.innerHTML = html
  template.content.querySelectorAll('*').forEach((el) => {
    const tag = el.tagName
    if (REMOVED_TAGS.has(tag)) {
      el.remove()
      return
    }
    if (!ALLOWED_TAGS.has(tag)) {
      el.replaceWith(...el.childNodes)
      return
    }
    const style = safeStyle(el.style)
    const href = tag === 'A' ? el.getAttribute('href')?.trim() : ''
    ;[...el.attributes].forEach((attr) => el.removeAttribute(attr.name))
    if (style) el.setAttribute('style', style)
    if (href && /^(https?:\/\/|mailto:|tel:)/i.test(href)) {
      el.setAttribute('href', href)
      el.setAttribute('target', '_blank')
      el.setAttribute('rel', 'noopener noreferrer')
    }
  })
  return template.innerHTML
}

export function hasRichText(html) {
  const template = document.createElement('template')
  template.innerHTML = sanitizeHtml(html)
  return Boolean(template.content.textContent.replace(/[\s\u200B-\u200D\uFEFF]/g, ''))
}

// Display-only normalization. Editing retains empty blocks for the caret;
// printed documents must not turn them into empty bullets or page gaps.
export function resumeHtml(html) {
  const template = document.createElement('template')
  template.innerHTML = sanitizeHtml(html)
  const meaningful = node => Boolean(node.textContent.replace(/[\s\u200B-\u200D\uFEFF]/g, ''))
  for (const item of [...template.content.querySelectorAll('li')].reverse()) {
    if (!meaningful(item)) item.remove()
  }
  for (const list of [...template.content.querySelectorAll('ul,ol')].reverse()) {
    if (!meaningful(list)) list.remove()
  }
  for (const container of [...template.content.querySelectorAll('div,blockquote,li'), template.content]) {
    while (container.firstElementChild?.matches('p,div') && !meaningful(container.firstElementChild)) container.firstElementChild.remove()
    while (container.lastElementChild?.matches('p,div') && !meaningful(container.lastElementChild)) container.lastElementChild.remove()
  }
  return template.innerHTML
}
