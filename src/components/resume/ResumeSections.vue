<template>
  <div class="resume-sections">
    <template v-for="entry in entries" :key="entry.key">
      <ResumeSuggestionBlock
        v-if="entry.kind === 'suggestion'"
        :card="entry.card"
        :original="entry.original"
        :title="entry.title"
        :config="config"
        :locked="suggestionLocked"
        :stale="entry.stale"
      />
      <section
        v-else
        class="resume-section"
        :class="{ 'is-replaced-original': entry.hasSuggestion }"
        data-resume-block="section"
        :data-module="entry.type"
        :data-section-key="entry.key"
      >
        <h2 class="section-title">
          <el-text class="component-text">{{
            config.options.labelLanguage === 'en' && entry.english ? entry.english : entry.title
          }}</el-text
          ><el-text
            class="component-text"
            tag="small"
            v-if="
              config.options.labelLanguage !== 'en' &&
              (config.options.showEnglishLabels || config.options.headingSerif)
            "
            >{{ entry.english }}</el-text
          >
        </h2>
        <div class="section-body"
          ><component :is="entry.component" v-bind="entry.props"
        /></div>
      </section>
    </template>
  </div>
</template>
<script setup>
import { hasRichText } from '@/utils/sanitize'
import { computed } from 'vue'
import { MODULE_REGISTRY } from '@/templates/modules'
import { reviewGroups } from '@/templates/content'
import ResumeSuggestionBlock from './ResumeSuggestionBlock.vue'

const props = defineProps({
  data: { type: Object, required: true },
  config: { type: Object, required: true },
  types: { type: Array, required: true },
  suggestions: { type: Array, default: () => [] },
  suggestionLocked: Boolean,
})

function sectionForRow(row) {
  const module = MODULE_REGISTRY[row.moduleType]
  if (!module) return null
  if (row.moduleType === 6)
    return hasRichText(row.moduleData?.content)
      ? {
          kind: 'section',
          type: 6,
          key: row.id,
          title: row.moduleData.title || '未命名模块',
          english: '',
          component: module.component,
          props: { item: row.moduleData },
        }
      : null
  return module.visible(props.data)
    ? {
        kind: 'section',
        type: row.moduleType,
        key: row.id,
        title: module.title,
        english: module.english,
        component: module.component,
        props: module.props(props.data, props.config),
      }
    : null
}

const entries = computed(() => {
  if (Array.isArray(props.data.content)) {
    if (!props.suggestions.length) {
      return props.data.content
        .filter((row) => row.moduleType !== 1)
        .map(sectionForRow)
        .filter(Boolean)
    }
    const items = []
    for (const group of reviewGroups(props.data.content, props.suggestions)) {
      if (group.original?.moduleType === 1) continue
      const card = group.card
      const inlineCard =
        card &&
        card.operation !== 'REORDER' &&
        card.moduleType !== 1 &&
        (Boolean(group.original) || card.operation === 'ADD')
      if (group.original) {
        const section = sectionForRow(group.original)
        if (section) items.push({ ...section, hasSuggestion: Boolean(inlineCard) })
      }
      if (inlineCard) {
        items.push({
          kind: 'suggestion',
          key: `suggestion-${card.id}`,
          card,
          original: group.original ?? null,
          title: group.title,
          stale: Boolean(group.stale),
        })
      }
    }
    return items
  }
  return props.types.flatMap((type) => {
    const module = MODULE_REGISTRY[type]
    if (!module || !module.visible(props.data)) return []
    if (type === 6)
      return props.data.custom
        .filter((item) => hasRichText(item.content))
        .map((item, i) => ({
          kind: 'section',
          type,
          key: `demo-custom-${i}`,
          title: item.title || module.title,
          english: '',
          component: module.component,
          props: { item },
        }))
    return [
      {
        kind: 'section',
        type,
        key: type,
        title: module.title,
        english: module.english,
        component: module.component,
        props: module.props(props.data, props.config),
      },
    ]
  })
})
</script>
