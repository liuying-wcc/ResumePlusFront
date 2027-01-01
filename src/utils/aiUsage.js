const reasons = {
  PRICE_UNAVAILABLE: '本次调用没有适用的价格',
  USAGE_INCOMPLETE: '供应商未返回完整用量',
  USAGE_CONFLICT: '供应商返回的统计不一致',
  CALENDAR_UNAVAILABLE: '无法确定调用时段',
  COST_OUT_OF_RANGE: '费用超出可记录范围',
  PRICING_ERROR: '费用计算异常',
}

export function count(value) {
  return value == null ? '—' : Number(value).toLocaleString('zh-CN')
}

// 不经过浮点运算，保留极小金额和真实的零。
export function decimal(value) {
  if (value == null) return '—'
  const raw = String(value)
  const [digits, power] = raw.toLowerCase().split('e')
  const [whole, fraction = ''] = digits.split('.')
  const all = whole + fraction
  const point = whole.length + Number(power || 0)
  if (!Number.isInteger(point) || Math.abs(point) > 100 || !/^\d+$/.test(all)) return '—'
  const left = point <= 0 ? '0' : all.slice(0, point).padEnd(point, '0')
  const right = ('0'.repeat(Math.max(0, -point)) + all.slice(Math.max(0, point))).replace(/0+$/, '')
  return left + (right ? '.' + right : '')
}

export function seconds(ms) {
  return ms == null
    ? '—'
    : (Math.max(0, ms) / 1000).toLocaleString('zh-CN', { maximumFractionDigits: 3 }) + ' 秒'
}

const CURRENCY_SYMBOLS = Object.freeze({
  CNY: '¥',
  USD: 'US$',
  EUR: '€',
  GBP: '£',
  JPY: 'JP¥',
})

const COST_SOURCE_LABELS = Object.freeze({
  ACTUAL: '实际',
  ESTIMATED: '估算',
  UNKNOWN: '未知',
})

const BILLING_STATUS_LABELS = Object.freeze({
  ACTUAL: '实际',
  ESTIMATED: '估算',
  MIXED: '实际 / 估算',
  PARTIAL_UNKNOWN: '部分未知',
  UNKNOWN: '未知',
})

export function formatCurrencyAmount(currency, amount) {
  const num = decimal(amount)
  if (num === '—') return '—'
  const code = String(currency || '').toUpperCase()
  const symbol = CURRENCY_SYMBOLS[code]
  return symbol ? `${symbol} ${num}` : `${num} ${code}`.trim()
}

export function costSourceLabel(source) {
  return COST_SOURCE_LABELS[source] || '未知'
}

export function billingStatusLabel(status) {
  return BILLING_STATUS_LABELS[status] || '未知'
}

export function messageUsage(message) {
  const usage = message.usage || {}
  const cost = message.cost || {}
  const snapshot = cost.pricingSnapshot || {}
  const { prices = {}, quantities = {}, amounts = {} } = snapshot
  const actual = cost.actualCost != null
  const amount = cost.actualCost ?? cost.estimatedCost
  const period = { PEAK: '高峰时段', OFF_PEAK: '空闲时段', STANDARD: '标准价' }[snapshot.period]
  const tier =
    snapshot.tier &&
    '第 ' + snapshot.tier + ' 档' + (snapshot.upTo ? '（输入 ≤ ' + count(snapshot.upTo) + '）' : '')
  const rows = [
    ['cacheRead', '输入 · 缓存命中', usage.cacheReadTokens],
    ['input', '输入 · 未命中', null],
    ['cacheWrite', '输入 · 缓存写入', usage.cacheWriteTokens],
    ['output', '输出', usage.outputTokens],
  ].filter(
    ([key, , tokens]) =>
      key !== 'cacheWrite' || prices[key] != null || tokens != null || quantities[key] != null,
  )
  return {
    label: actual ? '实际费用' : amount != null ? '估算费用' : '费用未知',
    total: amount == null ? '—' : decimal(amount) + ' ' + (cost.currency || ''),
    reason: amount == null ? reasons[snapshot.reason] || '暂无计价信息' : '',
    rule: [period, tier, snapshot.region].filter(Boolean).join(' · '),
    version: snapshot.pricingVersion,
    unit:
      (snapshot.currency || cost.currency || '—') +
      ' / ' +
      (snapshot.unit === 1000000 ? '百万' : count(snapshot.unit)) +
      ' Token',
    cacheRate:
      usage.inputTokens > 0 && usage.cacheReadTokens != null
        ? ((usage.cacheReadTokens / usage.inputTokens) * 100).toFixed(2) + '%'
        : '—',
    rows: rows.map(([key, label, tokens]) => ({
      label,
      price: decimal(prices[key]),
      tokens: count(quantities[key] ?? tokens),
      amount: decimal(amounts[key]),
    })),
    estimate:
      actual && cost.estimatedCost != null
        ? decimal(cost.estimatedCost) + ' ' + (snapshot.currency || cost.currency || '')
        : null,
  }
}
