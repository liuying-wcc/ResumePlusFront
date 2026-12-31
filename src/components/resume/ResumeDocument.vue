<template>
  <div class="resume-document">
    <article
      class="a4-page"
      :class="classes" :data-render-version="visual.version"
      :style="pageStyle"
      :aria-label="data.basic.headerHidden ? '简历' : `${data.basic.name || '未填写姓名'}的简历`"
    >
      <component
        :is="layoutComponent"
        :config="config"
        :data="data"
        :suggestions="suggestions"
        :suggestion-locked="suggestionLocked"
      />
    </article>
  </div>
</template>
<script setup>
import { resolveVisualConfig } from '@/templates/rendering'
import { contentProps } from '@/templates/content'
import { computed } from 'vue'
import { resolveResumeConfig } from '@/templates/config'
import { normalizeResumeData } from '@/templates/model'
import { LAYOUT_REGISTRY } from '@/templates/layouts'
import '@/assets/resume-document.css'
import '@/assets/rich-text.css'
const props = defineProps({
  content: { type: Array, default: undefined },
  basic: { type: Object, default: () => ({}) },
  summary: { type: Array, default: () => [] },
  work: { type: Array, default: () => [] },
  intern: { type: Array, default: () => [] },
  edu: { type: Array, default: () => [] },
  honors: { type: Array, default: () => [] },
  project: { type: Array, default: () => [] },
  opensource: { type: Array, default: () => [] },
  skill: { type: Array, default: () => [] },
  custom: { type: Array, default: () => [] },
  templateConfig: { type: Object, default: null },
  suggestions: { type: Array, default: () => [] },
  suggestionLocked: Boolean,
})
const config = computed(() =>
  {
    const value = resolveResumeConfig(props.templateConfig, resolved.value.basic?.presentation)
    if (typeof resolved.value.basic?.language === 'string') value.options.labelLanguage = resolved.value.basic.language.startsWith('en') ? 'en' : 'zh'
    return value
  },
)
const resolved = computed(() => (props.content ? contentProps(props.content) : props))
const data = computed(() => ({ ...normalizeResumeData(resolved.value), content: props.content, language: config.value.options.labelLanguage }))
const layoutComponent = computed(
  () => LAYOUT_REGISTRY[config.value.layoutType] || LAYOUT_REGISTRY.single,
)
const visual = computed(() => resolveVisualConfig(config.value))
const classes = computed(() => [
  `layout-${config.value.layoutType}`,
  ...(visual.value.version === 2 ? ['visual-v2', `visual-header-${visual.value.header}`, `visual-section-${visual.value.section}`, `visual-entry-${visual.value.entry}`] : []),
  { 'language-en': config.value.options.labelLanguage === 'en' },
  `section-${config.value.sectionStyle}`,
  { 'heading-serif': config.value.options.headingSerif },
])
const pageStyle = computed(() => {
  const c = config.value
  return {
    ...Object.fromEntries(Object.entries(visual.value.tokens).map(([key, value]) => [`--visual-${key}`, `${value}px`])),
    fontFamily: c.font.family,
    fontSize: c.font.size,
    lineHeight: c.font.lineHeight,
    '--resume-primary': c.colors.primary,
    '--resume-text': c.colors.text,
    '--resume-muted': c.colors.muted,
    '--resume-background': c.colors.background,
    '--resume-heading': c.colors.sectionTitle,
    '--resume-header-bg': c.colors.headerBg,
    '--resume-header-text': c.colors.headerText,
    '--resume-subtle': c.colors.subtle,
    '--resume-border': c.colors.border,
    '--resume-title-size': c.section.titleFontSize,
    '--resume-section-gap': c.spacing.sectionGap,
    '--resume-entry-gap': c.spacing.entryGap,
    '--resume-paragraph-gap': c.spacing.paragraphGap || '2px',
    '--resume-sidebar-width': c.options.sidebarWidth,
    '--resume-top': c.layout.marginTop,
    '--resume-bottom': c.layout.marginBottom,
    '--resume-left': c.layout.marginLeft,
    '--resume-right': c.layout.marginRight,
  }
})
</script>
