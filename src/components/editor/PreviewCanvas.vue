<template>
  <section class="preview-pane" aria-label="简历实时预览">
    <header v-if="diffPreviewData" class="preview-status-bar is-diff" role="status">
      <div class="preview-status-left">
        <strong>写入后预览</strong>
        <span class="unwritten-badge">未写入</span>
      </div>
      <div class="preview-pager" aria-label="预览翻页">
        <button
          type="button"
          class="pager-btn"
          :disabled="currentPage <= 1"
          aria-label="上一页"
          @click="currentPage -= 1"
        >
          <el-icon><ArrowLeft /></el-icon>
        </button>
        <span class="pager-text">{{ currentPage }} / {{ pageCount }}</span>
        <button
          type="button"
          class="pager-btn"
          :disabled="currentPage >= pageCount"
          aria-label="下一页"
          @click="currentPage += 1"
        >
          <el-icon><ArrowRight /></el-icon>
        </button>
      </div>
      <span class="preview-status-note">确认后才会写入正式稿</span>
    </header>

    <header v-else-if="!assistant" class="preview-status-bar">
      <strong class="preview-heading-title">{{ modeLabel }}</strong>
      <div class="preview-pager" aria-label="预览翻页">
        <button
          type="button"
          class="pager-btn"
          :disabled="currentPage <= 1"
          aria-label="上一页"
          @click="currentPage -= 1"
        >
          <el-icon><ArrowLeft /></el-icon>
        </button>
        <span class="pager-text">{{ currentPage }} / {{ pageCount }}</span>
        <button
          type="button"
          class="pager-btn"
          :disabled="currentPage >= pageCount"
          aria-label="下一页"
          @click="currentPage += 1"
        >
          <el-icon><ArrowRight /></el-icon>
        </button>
      </div>
      <span class="preview-status-note">滚轮上下浏览</span>
    </header>

    <header v-if="assistant" class="review-heading">
      <el-dropdown
        trigger="click"
        placement="bottom-start"
        :max-height="300"
        :disabled="locked || !modules.length"
        @command="quoteModule"
      >
        <el-button type="primary" plain size="small" :disabled="locked || !modules.length">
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
        size="small"
        :aria-expanded="expanded"
        @click="expanded = !expanded"
      >
        {{ expanded ? '收起' : '查看' }}修改建议 · {{ cards.length }} 条
      </el-button>
      <span v-else-if="locked">处理中，暂时无法修改</span>
      <span v-else>点击简历中的模块即可引用</span>
      <div v-if="useFitPage" class="preview-pager" aria-label="预览翻页">
        <button
          type="button"
          class="pager-btn"
          :disabled="currentPage <= 1"
          aria-label="上一页"
          @click="currentPage -= 1"
        >
          <el-icon><ArrowLeft /></el-icon>
        </button>
        <span class="pager-text">{{ currentPage }} / {{ pageCount }}</span>
        <button
          type="button"
          class="pager-btn"
          :disabled="currentPage >= pageCount"
          aria-label="下一页"
          @click="currentPage += 1"
        >
          <el-icon><ArrowRight /></el-icon>
        </button>
      </div>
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
          >
            引用建议
          </el-button>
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
      :class="{ 'interactive-preview': canInteract }"
      @click="handleViewportClick"
    >
      <ResumePreview
        v-if="store.hydrated || diffPreviewData"
        class="paper"
        :data="diffPreviewData || store.previewData"
        :config="store.currentTemplate?.configJson"
        :suggestions="inlineSuggestions"
        :suggestion-locked="locked"
        :paged="useFitPage"
        :current-page="currentPage"
        @page-count="handlePageCount"
      />
    </div>
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowDown, ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import { useEditorStore } from '@/stores/editor'
import { moduleTab, moduleTitle, reviewGroups } from '@/templates/content'
import ResumePreview from '@/components/resume/ResumePreview.vue'

const props = defineProps({
  assistant: Boolean,
  editable: Boolean,
  suggestions: { type: Array, default: () => [] },
  locked: Boolean,
  loading: Boolean,
  diffPreviewData: { type: Object, default: null },
  modeLabel: { type: String, default: '实时预览' },
})
const emit = defineEmits(['quote', 'resolve', 'select-module'])
const store = useEditorStore()
const operation = { ADD: '新增', UPDATE: '修改', DELETE: '删除', REORDER: '调整' }
const viewport = ref(null)
const expanded = ref(true)
const currentPage = ref(1)
const pageCount = ref(1)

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
// 展开内联 AI 建议时允许纵向滚动查看建议卡片，其余所有模式均按页翻页浏览
const useFitPage = computed(() => !(props.assistant && expanded.value && props.suggestions.length > 0))
const canInteract = computed(
  () => !props.diffPreviewData && !props.locked && (props.assistant || props.editable),
)

watch(
  () => props.suggestions.length,
  (count) => {
    if (!count) expanded.value = true
  },
)

function handlePageCount(count) {
  pageCount.value = Math.max(1, count)
  if (currentPage.value > pageCount.value) {
    currentPage.value = pageCount.value
  }
}

function quoteModule(id) {
  if (!props.assistant || props.locked) return
  const row = modules.value.find((item) => String(item.id) === String(id))
  if (row) emit('quote', 'RESUME', row, moduleTitle(row))
}

const blockSelector =
  '.resume-pages .resume-header, .resume-pages .resume-section:not(.resume-suggestion)'
function blockId(block) {
  return block.dataset.sectionKey ?? modules.value.find((row) => row.moduleType === 1)?.id
}
function handleViewportClick(event) {
  if (!canInteract.value) return
  if (props.assistant) {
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
  }
  if (event.target.closest('a, button, .resume-suggestion')) return
  if (!window.getSelection()?.isCollapsed) return
  const block = event.target.closest(blockSelector)
  if (!block) return
  const id = blockId(block)
  if (props.assistant) {
    quoteModule(id)
  } else if (props.editable) {
    const row = modules.value.find((item) => String(item.id) === String(id))
    if (row) emit('select-module', moduleTab(row))
  }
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
  background: var(--color-surface-muted);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  overflow: hidden;
}

.preview-status-bar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-lg);
  background: color-mix(in srgb, var(--color-surface-muted), white 45%);
  border-bottom: 1px solid var(--color-border);
  font-size: var(--font-size-description);
  flex-shrink: 0;
}

.preview-status-bar.is-diff {
  background: var(--color-accent-soft);
  border-bottom-color: color-mix(in srgb, var(--color-warning), white 65%);
}

.preview-heading-title {
  color: var(--color-text);
  font-weight: 600;
}

.preview-status-left {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}

.unwritten-badge {
  padding: var(--space-2xs) var(--space-sm);
  border-radius: var(--radius-xs);
  background: var(--color-surface);
  border: 1px solid color-mix(in srgb, var(--color-warning), white 55%);
  color: var(--color-warning);
  font-size: var(--font-size-micro);
  font-weight: 600;
}

.preview-status-note {
  justify-self: end;
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}

.preview-pager {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
}

.pager-btn {
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--color-text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color var(--duration-fast), color var(--duration-fast);
}

.pager-btn:hover:not(:disabled) {
  background: color-mix(in srgb, var(--color-primary), transparent 92%);
  color: var(--color-primary);
}

.pager-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.pager-text {
  min-width: 44px;
  text-align: center;
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.viewport {
  flex: 1;
  min-height: 0;
  padding: var(--space-md) var(--space-lg);
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.viewport::-webkit-scrollbar {
  display: none;
}

.paper {
  max-width: 210mm;
  margin-inline: auto;
}

.interactive-preview :deep(.resume-pages :is(.resume-header, .resume-section:not(.resume-suggestion))) {
  position: relative;
  cursor: pointer;
}

.interactive-preview :deep(.resume-pages :is(.resume-header, .resume-section:not(.resume-suggestion))::after) {
  content: '';
  position: absolute;
  inset: -5px -7px;
  border-radius: var(--radius-xs);
  pointer-events: none;
  opacity: 0;
  background-color: color-mix(in srgb, var(--resume-primary, var(--color-primary)), transparent 95%);
  background-image:
    repeating-linear-gradient(90deg, var(--resume-primary, var(--color-primary)) 0 10px, transparent 10px 16px),
    repeating-linear-gradient(90deg, var(--resume-primary, var(--color-primary)) 0 10px, transparent 10px 16px),
    repeating-linear-gradient(0deg, var(--resume-primary, var(--color-primary)) 0 10px, transparent 10px 16px),
    repeating-linear-gradient(0deg, var(--resume-primary, var(--color-primary)) 0 10px, transparent 10px 16px);
  background-size: 100% 1.5px, 100% 1.5px, 1.5px 100%, 1.5px 100%;
  background-position: 0 0, 0 100%, 0 0, 100% 0;
  background-repeat: no-repeat;
  transition: opacity var(--duration-fast) ease-out;
}

.interactive-preview :deep(.resume-pages :is(.resume-header, .resume-section:not(.resume-suggestion)):hover::after) {
  opacity: 0.88;
}

.banner-review {
  margin: var(--space-sm) var(--space-md) 0;
  overflow-wrap: anywhere;
}

.review-heading,
.suggestion header,
.suggestion footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}

.review-heading {
  padding: var(--space-sm) var(--space-md);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
  flex-wrap: wrap;
  flex-shrink: 0;
}

.suggestion header {
  margin-bottom: var(--space-xs);
  flex-wrap: wrap;
}

.suggestion {
  padding: var(--space-sm) var(--space-md) var(--space-md);
  border-radius: var(--radius-sm);
  background: var(--color-success-soft);
  border: 1px solid var(--color-success-border);
  border-left: 4px solid var(--color-success);
}

.suggestion.is-delete {
  background: var(--color-danger-soft);
  border-color: var(--color-danger-border);
  border-left-color: var(--color-danger);
}

.suggestion + .suggestion {
  margin-top: 8px;
}

.suggestion strong {
  margin-right: auto;
  color: var(--color-primary-hover);
}

.danger {
  color: var(--color-danger);
}

.suggestion footer {
  margin-top: 10px;
  justify-content: flex-end;
  flex-wrap: wrap;
}

.suggestion footer span,
.review-heading span {
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
}

.suggestion footer span {
  margin-right: auto;
}

.suggestion .el-button + .el-button {
  margin-left: 0;
}
</style>
