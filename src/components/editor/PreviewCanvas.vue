<template>
  <div class="preview-pane">
    <header v-if="assistant" class="review-heading">
      <el-dropdown
        trigger="click"
        placement="bottom-start"
        :max-height="300"
        :disabled="locked || !modules.length"
        @command="quoteModule"
      >
        <el-button type="primary" plain :disabled="locked || !modules.length">
          引用模块<el-icon class="el-icon--right"><ArrowDown /></el-icon>
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item v-for="row in modules" :key="row.id" :command="row.id">
              {{ moduleTitle(row) }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <span v-if="loading" role="status">正在读取建议…</span>
      <el-button
        v-else-if="cards.length"
        type="primary"
        text
        :aria-expanded="expanded"
        @click="expanded = !expanded"
      >
        {{ expanded ? '收起' : '查看' }}修改建议 · {{ cards.length }} 条
      </el-button>
      <span v-else-if="locked">处理中，暂时无法修改</span>
      <span v-else>点击简历中的模块即可引用</span>
    </header>
    <section
      v-if="assistant && bannerCards.length && expanded"
      class="banner-review"
      aria-label="全局修改建议"
    >
      <div
        v-for="{ card, title, stale } in bannerCards"
        :key="card.id"
        class="suggestion"
        :class="{ 'is-delete': card.operation === 'DELETE' }"
      >
        <header>
          <strong>AI 修改建议 · {{ operation[card.operation] }}{{ title }}</strong>
          <el-button
            text
            type="primary"
            :disabled="locked || stale"
            @click="emit('quote', 'SUGGESTION', card, title)"
            >引用建议</el-button
          >
        </header>
        <p v-if="card.operation === 'REORDER'">
          {{ card.order.map(nameFor).join(' → ') }}
        </p>
        <p v-else class="danger">原目标模块已删除，无法应用该修改建议。</p>
        <footer>
          <el-button :disabled="locked" @click="emit('resolve', card, false)">忽略</el-button>
          <el-button
            :disabled="locked || stale"
            :type="card.operation === 'DELETE' ? 'danger' : 'primary'"
            @click="emit('resolve', card, true)"
          >
            {{ stale ? '目标已删除' : card.operation === 'DELETE' ? '采纳删除' : '采纳' }}
          </el-button>
        </footer>
      </div>
    </section>
    <div
      ref="viewport"
      class="viewport"
      :class="{ quotable: assistant && !locked }"
      @click="handleViewportClick"
    >
      <ResumePreview
        class="paper"
        :data="store.previewData"
        :config="store.currentTemplate?.configJson"
        :suggestions="inlineSuggestions"
        :suggestion-locked="locked"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowDown } from '@element-plus/icons-vue'
import { useEditorStore } from '@/stores/editor'
import { moduleTitle, reviewGroups } from '@/templates/content'
import ResumePreview from '@/components/resume/ResumePreview.vue'

const props = defineProps({
  assistant: Boolean,
  suggestions: { type: Array, default: () => [] },
  locked: Boolean,
  loading: Boolean,
})
const emit = defineEmits(['quote', 'resolve'])
const store = useEditorStore()
const operation = { ADD: '新增', UPDATE: '修改', DELETE: '删除', REORDER: '调整' }
const viewport = ref(null)
const expanded = ref(true)
const modules = computed(() =>
  store.previewData.content.filter((row) => !row.moduleData.headerHidden),
)
const cards = computed(() =>
  reviewGroups(store.previewData.content, props.suggestions).filter((group) => group.card),
)
const bannerCards = computed(() =>
  cards.value.filter(({ card, stale }) => stale || card.operation === 'REORDER'),
)
const inlineSuggestions = computed(() =>
  props.assistant && expanded.value ? props.suggestions : [],
)
watch(
  () => props.suggestions.length,
  (count) => {
    if (!count) expanded.value = true
  },
)

function quoteModule(id) {
  if (!props.assistant || props.locked) return
  const row = modules.value.find((item) => String(item.id) === String(id))
  if (row) emit('quote', 'RESUME', row, moduleTitle(row))
}

// 分页会克隆模块节点。委托给预览容器，续页和重新排版后仍按同一个模块 ID 引用或操作建议。
const blockSelector =
  '.resume-pages .resume-header, .resume-pages .resume-section:not(.resume-suggestion)'
function blockId(block) {
  return block.dataset.sectionKey ?? modules.value.find((row) => row.moduleType === 1)?.id
}
function handleViewportClick(event) {
  if (!props.assistant || props.locked) return
  const actionBtn = event.target.closest('[data-suggestion-action]')
  if (actionBtn) {
    event.stopPropagation()
    const action = actionBtn.dataset.suggestionAction
    const id = actionBtn.dataset.suggestionId
    const group = cards.value.find((item) => String(item.card.id) === String(id))
    if (!group || group.stale) return
    if (action === 'quote') emit('quote', 'SUGGESTION', group.card, group.title)
    else if (action === 'ignore') emit('resolve', group.card, false)
    else if (action === 'apply') emit('resolve', group.card, true)
    return
  }
  if (event.target.closest('a, button, .resume-suggestion')) return
  if (!window.getSelection()?.isCollapsed) return
  const block = event.target.closest(blockSelector)
  if (block) quoteModule(blockId(block))
}

function nameFor(id) {
  const row = store.content.find((r) => String(r.id) === id)
  return row ? moduleTitle(row) : '已删除模块'
}
</script>

<style scoped>
.preview-pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
  min-height: 0;
}
.viewport {
  flex: 1;
  min-height: 0;
  padding: 0 8px 8px;
  overflow: auto;
  scrollbar-gutter: stable;
  overscroll-behavior: contain;
}
.paper {
  max-width: 210mm;
  margin-inline: auto;
}
.quotable :deep(.resume-pages :is(.resume-header, .resume-section:not(.resume-suggestion)):hover) {
  cursor: pointer;
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
.banner-review {
  margin: 0 8px 8px;
  overflow-wrap: anywhere;
}
header,
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.review-heading {
  margin: 0 8px 8px;
  padding: 6px 12px;
  background: var(--color-surface);
  border-radius: var(--radius-sm);
  flex-wrap: wrap;
}
.suggestion header {
  margin-bottom: 6px;
  flex-wrap: wrap;
}
.suggestion {
  padding: 10px 14px 12px;
  border-radius: var(--radius-sm);
  background: #eaf7ee;
  border: 1px solid #a7dcb7;
  border-left: 4px solid #2e8b57;
}
.suggestion.is-delete {
  background: #fdf2f2;
  border-color: #f3c4c4;
  border-left-color: var(--color-danger);
}
.suggestion + .suggestion {
  margin-top: 8px;
}
strong {
  margin-right: auto;
  color: var(--color-primary-hover);
}
.danger {
  color: var(--color-danger);
}
footer {
  margin-top: 10px;
  justify-content: flex-end;
  flex-wrap: wrap;
}
footer span,
.review-heading span {
  color: var(--color-text-secondary);
  font-size: 12px;
}
footer span {
  margin-right: auto;
}
.suggestion .el-button + .el-button {
  margin-left: 0;
}
</style>
