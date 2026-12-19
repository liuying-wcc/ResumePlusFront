<template>
  <AppBox class="resume-sections">
    <AppBox as="section"
      v-for="section in sections"
      :key="section.key"
      class="resume-section" data-resume-block="section"
      :data-module="section.type" :data-section-key="section.key"
    >
      <AppHeading class="section-title">
        <el-text class="component-text">{{ config.options.labelLanguage === 'en' && section.english ? section.english : section.title }}</el-text
        ><el-text class="component-text" tag="small" v-if="config.options.labelLanguage !== 'en' && (config.options.showEnglishLabels || config.options.headingSerif)">{{
          section.english
        }}</el-text>
      </AppHeading>
      <AppBox class="section-body"><component :is="section.component" v-bind="section.props" /></AppBox>
    </AppBox>
  </AppBox>
</template>
<script setup>
import { hasRichText } from '@/utils/sanitize'
import { computed } from 'vue'
import { MODULE_REGISTRY } from '@/templates/modules'
const props = defineProps({
  data: { type: Object, required: true },
  config: { type: Object, required: true },
  types: { type: Array, required: true },
})
const sections = computed(() => {
  if (Array.isArray(props.data.content))
    return props.data.content
      .filter((row) => row.moduleType !== 1)
      .map((row) => {
        const module = MODULE_REGISTRY[row.moduleType]
        if (!module) return null
        if (row.moduleType === 6)
          return hasRichText(row.moduleData?.content)
            ? {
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
              type: row.moduleType,
              key: row.id,
              title: module.title,
              english: module.english,
              component: module.component,
              props: module.props(props.data, props.config),
            }
          : null
      })
      .filter(Boolean)
  return props.types.flatMap((type) => {
    const module = MODULE_REGISTRY[type]
    if (!module || !module.visible(props.data)) return []
    if (type === 6)
      return props.data.custom
        .filter((item) => hasRichText(item.content))
        .map((item, i) => ({
          type,
          key: `demo-custom-${i}`,
          title: item.title || module.title,
          english: '',
          component: module.component,
          props: { item },
        }))
    return [
      {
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
