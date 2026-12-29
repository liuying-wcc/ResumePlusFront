// 正式稿技能条目只使用已确认的富文本格式，HTML 净化由渲染层统一完成。
export function skillsToHtml(items) {
  if (!Array.isArray(items)) return ''
  return items.filter(item => item && typeof item.content === 'string').map(item => item.content).join('')
}
