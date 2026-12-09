import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeTemplateConfig, resolveResumeConfig, TEMPLATE_PRESETS, mergeConfig, MODULE_ORDER } from '../src/templates/config.js'

test('obsolete skill styles are ignored and no longer offered by templates', () => {
  assert.equal('skillStyle' in normalizeTemplateConfig({ skillStyle: 'levels' }), false)
  for (const preset of TEMPLATE_PRESETS) assert.equal('skillStyle' in preset.configJson, false)
})

test('all presets render each known module exactly once', () => {
  assert.ok(TEMPLATE_PRESETS.length >= 8)
  assert.equal(new Set(TEMPLATE_PRESETS.map(t => t.key)).size, TEMPLATE_PRESETS.length)
  for (const preset of TEMPLATE_PRESETS) {
    const config = normalizeTemplateConfig(preset.configJson)
    assert.deepEqual(config.warnings, [])
    const regions = config.layoutType === 'sidebar' ? [...config.regions.sidebar, ...config.regions.main] : config.sectionOrder
    assert.equal(new Set(regions).size, 6)
    assert.deepEqual([...regions].sort(), [...MODULE_ORDER].sort())
    assert.deepEqual(config.regions.sidebar, [])
    assert.deepEqual(config.regions.main, config.sectionOrder)
  }
})
test('incomplete and duplicate region assignments cannot hide content', () => {
  const config = normalizeTemplateConfig({ layoutType: 'sidebar', sectionOrder: [3, 3, 99], regions: { sidebar: [3, 5, 3], main: [3, 4] } })
  assert.deepEqual(config.regions.sidebar, [])
  assert.deepEqual(config.regions.main, [3, 2, 4, 5, 6, 8])
})

test('resume preferences override templates without mutating them and keep all content in the main column', () => {
  const template = TEMPLATE_PRESETS.find(preset => preset.configJson.layoutType === 'sidebar').configJson
  const before = JSON.stringify(template)
  const presentation = { sectionOrder: [8, 5, 3, 2, 4, 6], fontSize: '10pt', lineHeight: 1.4, sectionGap: '32px', pageMargins: { Top: 10, Bottom: 10, Left: 10, Right: 10 } }
  const resolved = resolveResumeConfig(template, presentation)
  assert.deepEqual(resolved.sectionOrder, normalizeTemplateConfig(template).sectionOrder)
  assert.deepEqual(resolved.regions, { sidebar: [], main: resolved.sectionOrder })
  assert.equal(resolved.font.size, '10pt')
  assert.equal(resolved.font.lineHeight, 1.4)
  assert.equal(resolved.spacing.sectionGap, '32px')
  assert.deepEqual(Object.values(resolved.layout), ['10mm', '10mm', '10mm', '10mm'])
  assert.equal(JSON.stringify(template), before)
  assert.equal(resolveResumeConfig(template, { fontSize: '18pt' }).font.size, '18pt')
})

test('invalid saved preferences fall back safely and incomplete orders retain honors', () => {
  const resolved = resolveResumeConfig(null, { sectionOrder: [8, 8, 99], fontSize: '100pt', lineHeight: 0, sectionGap: '-1px', pageMargins: { Top: 999, Left: -10 } })
  assert.deepEqual(resolved.sectionOrder, MODULE_ORDER)
  assert.equal(resolved.font.size, '14px')
  assert.equal(resolved.font.lineHeight, 1.5)
  assert.equal(resolved.spacing.sectionGap, '16px')
  assert.equal(resolved.layout.marginTop, '16mm')
  assert.equal(resolved.layout.marginLeft, '17mm')
  assert.doesNotThrow(() => resolveResumeConfig(null, null))
})
test('unknown future versions and layouts fall back to usable layouts', () => {
  assert.equal(normalizeTemplateConfig({ schemaVersion: 99, layoutType: 'future' }).layoutType, 'single')
  assert.ok(normalizeTemplateConfig({ schemaVersion: 99 }).warnings.length)
  assert.equal(normalizeTemplateConfig({ layoutType: 'future' }).layoutType, 'single')
  assert.equal(normalizeTemplateConfig({ layoutType: 'banner' }).headerStyle, 'banner')
})
test('invalid nested data is safe and configs never mutate presets or input', () => {
  const before = JSON.stringify(TEMPLATE_PRESETS)
  const input = { font: null, colors: [], options: { futureFeature: { enabled: true } }, regions: false }
  const copy = JSON.stringify(input)
  assert.equal(normalizeTemplateConfig(input).options.futureFeature.enabled, true)
  normalizeTemplateConfig({ colors: { text: 'invalid' }, font: { lineHeight: 99 } })
  assert.equal(JSON.stringify(TEMPLATE_PRESETS), before)
  assert.equal(JSON.stringify(input), copy)
  assert.equal(mergeConfig({}, JSON.parse('{"__proto__":{"polluted":true}}')).polluted, undefined)
  assert.equal(normalizeTemplateConfig({ font: { size: '9999px' } }).font.size, '14px')
  assert.equal(normalizeTemplateConfig({ layout: { marginTop: '9999mm' } }).layout.marginTop, '16mm')
})


test('all template skins share document typography and right-aligned dates', () => {
  const baseline = resolveResumeConfig(TEMPLATE_PRESETS[0].configJson)
  for (const preset of TEMPLATE_PRESETS) {
    const resolved = resolveResumeConfig(preset.configJson)
    assert.deepEqual(resolved.font, baseline.font)
    assert.deepEqual(resolved.spacing, baseline.spacing)
    assert.deepEqual(resolved.layout, baseline.layout)
    assert.equal(resolved.colors.text, baseline.colors.text)
    assert.equal(resolved.options.entryVariant, 'date-right')
  }
})
