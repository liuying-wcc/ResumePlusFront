/**
 * 全站公共日期与时间格式化工具（兼容后端 yyyy-MM-dd HH:mm:ss 与 ISO T 格式）
 */

function normalizeRaw(raw) {
  return String(raw).trim().replace('T', ' ')
}

/**
 * 短日期展示（如「12 月 31 日」），缺失时返回「—」
 */
export function formatShortDate(raw) {
  if (!raw) return '—'
  const str = normalizeRaw(raw)
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return match ? `${Number(match[2])} 月 ${Number(match[3])} 日` : str.slice(0, 10)
}

/**
 * 最近更新相对日期展示（「今天 HH:mm」/「昨天 HH:mm」/「M 月 D 日」）
 */
export function formatRecentTime(raw) {
  if (!raw) return ''
  const str = normalizeRaw(raw)
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}:\d{2})/)
  if (!match) return formatShortDate(raw)
  const [, year, month, day, hm] = match
  const now = new Date()
  const y = String(now.getFullYear())
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  if (year === y && month === m && day === d) return `今天 ${hm}`

  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  if (
    year === String(yesterday.getFullYear()) &&
    month === String(yesterday.getMonth() + 1).padStart(2, '0') &&
    day === String(yesterday.getDate()).padStart(2, '0')
  ) {
    return `昨天 ${hm}`
  }
  return `${Number(month)} 月 ${Number(day)} 日`
}

/**
 * 按时间字符串倒序比较（最新在前）
 */
export function compareTimeDesc(a, b) {
  return normalizeRaw(b || '').localeCompare(normalizeRaw(a || ''))
}
