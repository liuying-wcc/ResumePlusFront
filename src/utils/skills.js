const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char])

// 旧记录和投递快照在读取时转换，编辑后保存富文本。
export function skillsToHtml(items) {
  if (!Array.isArray(items)) return ''
  return items.filter(item => item && typeof item === 'object').map(item => {
    if (typeof item.content === 'string') return item.content
    const names = (Array.isArray(item.skills) ? item.skills : [])
      .filter(skill => typeof skill?.name === 'string' && skill.name.trim())
      .map(skill => `<p>${escapeHtml(skill.name)}</p>`).join('')
    if (!names) return ''
    const category = typeof item.category === 'string' ? item.category.trim() : ''
    return (category ? `<p><strong>${escapeHtml(category)}</strong></p>` : '') + names
  }).join('')
}
