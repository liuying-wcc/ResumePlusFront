<template>
  <div class="body">
    <template v-if="row.moduleType === 1">
      <p v-if="row.moduleData.headerHidden">隐藏基本信息</p>
      <p v-if="row.operation && row.moduleData.headerHidden === false">恢复显示基本信息</p>
      <p v-if="row.operation ? row.moduleData.intent : !row.moduleData.headerHidden">
        {{ intent || '未填写求职意向' }}
      </p>
    </template>
    <component v-else-if="block" :is="block.component" v-bind="block.props" />
    <p v-else class="empty">暂无内容</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { MODULE_REGISTRY } from '@/templates/modules'
import { normalizeResumeData } from '@/templates/model'
import { contentProps } from '@/templates/content'
import '@/assets/rich-text.css'

const props = defineProps({ row: { type: Object, required: true } })
const intent = computed(() => {
  const { position, city, salary, status } = props.row.moduleData.intent ?? {}
  return [position, city, salary, status].filter(Boolean).join(' · ')
})
const block = computed(() => {
  const row = props.row
  const module = MODULE_REGISTRY[row.moduleType]
  const data = normalizeResumeData(contentProps([row]))
  if (!module?.visible(data)) return null
  const values =
    row.moduleType === 6
      ? { item: row.moduleData }
      : module.props(data, { options: { labelLanguage: 'zh' } })
  return { component: module.component, props: values }
})
</script>

<style scoped>
.body :deep(.entry-heading) {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px;
}
.body :deep(.entry-name) {
  font-size: 14px;
}
.body :deep(.resume-entry + .resume-entry) {
  margin-top: 14px;
}
.body :deep(.entry-highlights) {
  padding-left: 20px;
  list-style: disc;
}
.body :deep(.entry-date),
.empty {
  color: var(--color-text-muted);
  font-size: 13px;
}
</style>
