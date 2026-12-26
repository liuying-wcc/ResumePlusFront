<template>
  <AppBox
    as="section"
    class="resume-section resume-suggestion"
    :class="{ 'is-delete': card.operation === 'DELETE' }"
    data-resume-block="suggestion"
    :data-suggestion-id="card.id"
    :data-suggestion-op="card.operation"
  >
    <AppHeading class="section-title suggestion-header">
      <span class="suggestion-heading-text">
        <span class="suggestion-badge">AI 修改建议</span>
        <span class="suggestion-name">{{ operationLabel[card.operation] }}{{ title }}</span>
        <span v-if="card.operation === 'ADD'" class="suggestion-meta"
          >第 {{ card.position + 1 }} 位</span
        >
      </span>
      <span class="suggestion-actions">
        <button
          type="button"
          class="suggestion-btn"
          data-suggestion-action="quote"
          :data-suggestion-id="card.id"
          :disabled="locked"
        >
          引用建议
        </button>
        <button
          type="button"
          class="suggestion-btn"
          data-suggestion-action="ignore"
          :data-suggestion-id="card.id"
          :disabled="locked"
        >
          忽略
        </button>
        <button
          type="button"
          class="suggestion-btn"
          :class="card.operation === 'DELETE' ? 'is-danger' : 'is-primary'"
          data-suggestion-action="apply"
          :data-suggestion-id="card.id"
          :disabled="locked"
        >
          {{ card.operation === 'DELETE' ? '采纳删除' : '采纳' }}
        </button>
      </span>
    </AppHeading>
    <AppBox class="section-body">
      <p v-if="card.operation === 'DELETE'" class="suggestion-note is-danger">
        采纳后将删除整个模块及其中的全部内容。
      </p>
      <template v-else-if="card.moduleType === 1">
        <p v-if="card.moduleData?.headerHidden" class="suggestion-note">隐藏基本信息</p>
        <p v-if="card.moduleData?.headerHidden === false" class="suggestion-note">
          恢复显示基本信息
        </p>
        <p v-if="card.moduleData?.intent" class="suggestion-note">
          求职意向：{{ intentText || '未填写' }}
        </p>
      </template>
      <template v-else>
        <p
          v-if="card.moduleType === 6 && original && card.moduleData?.title !== title"
          class="suggestion-note"
        >
          新标题：{{ card.moduleData.title }}
        </p>
        <component v-if="block" :is="block.component" v-bind="block.props" />
        <p v-else class="suggestion-note">暂无内容</p>
      </template>
    </AppBox>
  </AppBox>
</template>

<script setup>
import { computed } from 'vue'
import { MODULE_REGISTRY } from '@/templates/modules'
import { normalizeResumeData } from '@/templates/model'
import { contentProps } from '@/templates/content'

const props = defineProps({
  card: { type: Object, required: true },
  original: { type: Object, default: null },
  title: { type: String, default: '' },
  config: { type: Object, required: true },
  locked: Boolean,
})

const operationLabel = { ADD: '新增', UPDATE: '修改', DELETE: '删除', REORDER: '调整' }

const intentText = computed(() => {
  const { position, city, salary, status } = props.card.moduleData?.intent ?? {}
  return [position, city, salary, status].filter(Boolean).join(' · ')
})

const block = computed(() => {
  const row = props.card
  const module = MODULE_REGISTRY[row.moduleType]
  if (!module) return null
  const data = normalizeResumeData(contentProps([row]))
  if (!module.visible(data)) return null
  const values =
    row.moduleType === 6
      ? { item: row.moduleData }
      : module.props(data, props.config)
  return { component: module.component, props: values }
})
</script>
