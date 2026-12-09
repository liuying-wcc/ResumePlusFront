import catalog from './catalog.json' with { type: 'json' }

export const TEMPLATE_CAPABILITIES = catalog.capabilities
export const MODULE_ORDER = [...catalog.defaults.sectionOrder.filter(type => type !== 8), 8]
const record = value => value && typeof value === 'object' && !Array.isArray(value)
const clone = value => Array.isArray(value) ? value.map(clone) : record(value) ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clone(item)])) : value
export function mergeConfig(base, patch = {}) {
  const result = record(base) ? clone(base) : {}
  for (const [key, value] of Object.entries(patch || {})) {
    if (['__proto__', 'constructor', 'prototype'].includes(key)) continue
    result[key] = value && typeof value === 'object' && !Array.isArray(value)
      ? mergeConfig(base?.[key] || {}, value) : value
  }
  return result
}
export const TEMPLATE_PRESETS = catalog.templates.map(t => ({
  ...t,
  thumbnail: t.thumbnail || `/templates/${t.key}.webp`,
  configJson: mergeConfig(catalog.defaults, { ...t.config, templateKey: t.key, description: t.description, audience: t.audience }),
}))
const uniqueModules = values => [...new Set((Array.isArray(values) ? values : []).filter(x => MODULE_ORDER.includes(x)))]
export function normalizeTemplateConfig(input) {
  const source = input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const warnings = []
  if (source.schemaVersion != null && source.schemaVersion !== 1) warnings.push('模板配置版本暂不支持，已使用基础排版')
  // 旧投递快照仍可查看；兼容只集中在此处，不渗入布局组件。
  const legacy = source.layoutType === 'classic' ? { layoutType: 'single' }
    : source.layoutType === 'banner' ? { layoutType: 'single', headerStyle: 'banner', colors: { ...source.colors, headerText: source.colors?.headerText || '#FFFFFF' } }
      : source.layoutType === 'sidebar' && source.schemaVersion == null
        ? { headerStyle: 'compact', regions: source.regions || { sidebar: [5, 6], main: [2, 3, 4] }, colors: { ...source.colors, headerBg: source.colors?.headerBg || source.colors?.primary || '#19334D', headerText: source.colors?.headerText || '#FFFFFF' } } : {}
  const config = mergeConfig(catalog.defaults, warnings.length ? {} : { ...source, ...legacy })
  delete config.skillStyle // 忽略历史模板中的已废弃字段。
  for (const key of ['font', 'colors', 'layout', 'section', 'spacing', 'options', 'regions']) {
    if (!record(config[key])) config[key] = clone(catalog.defaults[key])
  }
  for (const [field, capability] of Object.entries({ layoutType: 'layouts', headerStyle: 'headers', sectionStyle: 'sections' })) {
    if (!TEMPLATE_CAPABILITIES[capability].includes(config[field])) {
      warnings.push(`不支持的${field}，已使用默认值`)
      config[field] = catalog.defaults[field]
    }
  }
  const order = uniqueModules(config.sectionOrder)
  config.sectionOrder = [...order, ...MODULE_ORDER.filter(x => !order.includes(x))]
  // 侧栏只承载个人信息；所有内容模块共用一个展示顺序。
  config.regions = { sidebar: [], main: [...config.sectionOrder] }
  const length = (value, fallback, min, max, units) => {
    if (value === '0' && min === 0) return '0mm'
    const match = typeof value === 'string' && value.match(/^(\d+(?:\.\d+)?)(px|pt|mm)$/)
    return match && Number(match[1]) >= min && Number(match[1]) <= max && units.includes(match[2]) ? value : fallback
  }
  for (const key of Object.keys(catalog.defaults.colors)) {
    if (!/^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(config.colors[key] || '')) config.colors[key] = catalog.defaults.colors[key]
  }
  const fontMatch = typeof config.font.size === 'string' && config.font.size.match(/^(\d+(?:\.\d+)?)(px|pt)$/)
  const fontPixels = fontMatch ? Number(fontMatch[1]) * (fontMatch[2] === 'pt' ? 4 / 3 : 1) : 0
  if (fontPixels < catalog.rendering.bodyFontPixels.min || fontPixels > catalog.rendering.bodyFontPixels.max) config.font.size = '14px'
  config.font.lineHeight = Number(config.font.lineHeight) >= 1.2 && Number(config.font.lineHeight) <= 2.2 ? Number(config.font.lineHeight) : catalog.defaults.font.lineHeight
  for (const key of Object.keys(catalog.defaults.layout)) config.layout[key] = length(config.layout[key], catalog.defaults.layout[key], 0, 28, ['mm'])
  for (const key of Object.keys(catalog.defaults.spacing)) config.spacing[key] = length(config.spacing[key], catalog.defaults.spacing[key], 4, 40, ['px'])
  config.section.titleFontSize = length(config.section.titleFontSize, catalog.defaults.section.titleFontSize, 14, 22, ['px', 'pt'])
  const width = Number.parseFloat(config.options.sidebarWidth)
  config.options.sidebarWidth = Number.isFinite(width) ? `${Math.min(38, Math.max(24, width))}%` : '29%'
  config.options.photoPosition = ['left', 'right', 'center'].includes(config.options.photoPosition) ? config.options.photoPosition : 'none'
  config.options.photoShape = config.options.photoShape === 'circle' ? 'circle' : 'square'
  if (!/^#[\da-f]{6}$/i.test(config.options.gradientEnd || '')) config.options.gradientEnd = config.colors.headerBg
  if (config.options.renderVersion === 2) {
    for (const [field, group] of Object.entries({ headerVariant: 'headers', sectionVariant: 'sections', entryVariant: 'entries' })) {
      if (!catalog.rendering[group].includes(config.options[field])) warnings.push(`不支持的展示组件：${field}`)
    }
    for (const [key, rule] of Object.entries(catalog.rendering.tokens)) {
      const value = config.options.tokens?.[key]
      if (value != null && (typeof value !== 'number' || value < rule.min || value > rule.max)) warnings.push(`排版参数无效：${key}`)
    }
  } else if (config.options.renderVersion != null && config.options.renderVersion !== 1) warnings.push('不支持的渲染版本')
  config.warnings = warnings
  return config
}

// 简历自己的排版参数随 BASIC 模块一起保存、分享和快照，不修改公共模板。
export function resolveResumeConfig(template, presentation = {}) {
  const config = normalizeTemplateConfig(template)
  // Template identity controls decoration. Body typography is a document policy
  // shared by all skins; explicit resume preferences remain the final override.
  const body = catalog.documentTypography
  config.font = clone(body.font)
  config.spacing = { ...config.spacing, ...body.spacing }
  config.layout = clone(body.layout)
  config.section.titleFontSize = body.section.titleFontSize
  config.colors.text = body.colors.text
  config.colors.muted = body.colors.muted
  config.options.entryVariant = 'date-right'
  const settings = record(presentation) ? presentation : {}
  if (settings.fontSize != null) config.font.size = settings.fontSize
  if (settings.lineHeight != null) config.font.lineHeight = settings.lineHeight
  if (settings.sectionGap != null) config.spacing.sectionGap = settings.sectionGap
  if (record(settings.pageMargins)) {
    for (const side of ['Top', 'Bottom', 'Left', 'Right']) {
      if (settings.pageMargins[side] != null) config.layout[`margin${side}`] = `${settings.pageMargins[side]}mm`
    }
  }
  return normalizeTemplateConfig(config)
}
