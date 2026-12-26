const ALLOWED_TAGS = new Set([
  'P', 'DIV', 'SPAN', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S',
  'UL', 'OL', 'LI', 'A', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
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

export function sanitizeHtml(html, preview = false) {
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
    const start = tag === 'OL' ? el.getAttribute('start') : null
    const href = tag === 'A' ? el.getAttribute('href')?.trim() : ''
    ;[...el.attributes].forEach((attr) => el.removeAttribute(attr.name))
    if (start && /^[0-9]+$/.test(start)) el.setAttribute('start', start)
    if (style) el.setAttribute('style', style)
    if (href && /^(https?:\/\/|mailto:|tel:)/i.test(href)) {
      el.setAttribute('href', href)
      el.setAttribute('target', '_blank')
      el.setAttribute('rel', 'noopener noreferrer')
    }
  })
  // 仅在建议和正式预览中去掉列表尾部占位行，保留编辑器里的光标位置。
  if (preview) {
    for (const list of template.content.querySelectorAll('ul, ol')) {
      while (list.lastElementChild?.matches('li') && !list.lastElementChild.textContent.trim()) {
        list.lastElementChild.remove()
      }
    }
  }
  return template.innerHTML
}

export function hasRichText(html) {
  const template = document.createElement('template')
  template.innerHTML = sanitizeHtml(html)
  return Boolean(template.content.textContent.replace(/[\s\u200B-\u200D\uFEFF]/g, ''))
}
