import catalog from './catalog.json' with { type: 'json' }
export const RENDER_CONTRACT = catalog.rendering
export function resolveVisualConfig(config) {
  const options = config.options || {}
  if (options.renderVersion !== 2) return { version: 1, tokens: {} }
  const pick = (key, values) => values.includes(options[key]) ? options[key] : values[0]
  const tokens = Object.fromEntries(Object.entries(RENDER_CONTRACT.tokens).map(([key, rule]) => {
    const value = Number(options.tokens?.[key])
    return [key, Number.isFinite(value) && value >= rule.min && value <= rule.max ? value : rule.default]
  }))
  return { version: 2, header: pick('headerVariant', RENDER_CONTRACT.headers), section: pick('sectionVariant', RENDER_CONTRACT.sections), entry: pick('entryVariant', RENDER_CONTRACT.entries), tokens }
}

export const RENDER_LABELS = { 'wave-portrait': '弧形色带与叠放照片', 'gradient-portrait': '渐变横幅与照片', 'compact-topline': '紧凑顶线', 'compact-centered': '紧凑居中', 'center-rule': '居中细线', 'accent-band': '强调色带', 'outside-card': '标题在内容块外', 'compact-rule': '紧凑细线', 'date-right': '日期在右侧', 'date-left': '日期在左列' }
