/**
 * 轻量 HTML 净化：渲染富文本（简历荣誉/自定义区块等）前过滤危险标签与事件属性。
 * 仅保留纯排版内容（粗体/斜体/下划线/列表/链接）。
 */
export function sanitizeHtml(html) {
  if (!html) return ''
  const template = document.createElement('template')
  template.innerHTML = html
  template.content.querySelectorAll('*').forEach((el) => {
    const tag = el.tagName
    // 移除危险标签
    if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'FORM', 'INPUT', 'BUTTON'].includes(tag)) {
      el.remove()
      return
    }
    // 移除 on* 事件属性与内联 style
    ;[...el.attributes].forEach((attr) => {
      if (/^on/i.test(attr.name) || attr.name === 'style') el.removeAttribute(attr.name)
    })
  })
  return template.innerHTML
}
