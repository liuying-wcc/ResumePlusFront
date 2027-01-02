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

      <div v-if="cards.length" class="mode-segmented" role="tablist" aria-label="预览模式切换">
        <button
          type="button"
          role="tab"
          class="segmented-btn"
          :class="{ active: reviewMode === 'formal' }"
          :aria-selected="reviewMode === 'formal'"
          @click="reviewMode = 'formal'"
        >
          {{ AI_TERMS.formalMode }}
        </button>
        <button
          type="button"
          role="tab"
          class="segmented-btn"
          :class="{ active: reviewMode === 'suggestion' }"
          :aria-selected="reviewMode === 'suggestion'"
          @click="reviewMode = 'suggestion'"
        >
          {{ AI_TERMS.suggestionMode }}
          <span class="segmented-count">{{ cards.length }}</span>
        </button>
      </div>
      <span v-else-if="loading" role="status" class="review-hint">正在读取建议…</span>
      <span v-else-if="locked" class="review-hint">处理中，暂不可引用</span>
      <span v-else class="review-hint">点击简历中的模块即可引用</span>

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
      v-if="assistant && bannerCards.length && showSuggestions"
      class="banner-review"
      aria-label="顶部修改建议"
    >
      <div
        v-for="{ card, title, stale, original } in bannerCards"
        :key="card.id"
        class="suggestion"
        :class="{ 'is-delete': card.operation === 'DELETE', 'is-stale': stale }"
        :data-suggestion-id="card.id"
      >
        <header>
          <strong>AI 修改建议 · {{ operation[card.operation] }}{{ title }}</strong>
          <span v-if="stale" class="stale-pill">{{ AI_TERMS.suggestionStaleBadge }}</span>
          <el-button
            text
            size="small"
            type="primary"
            :disabled="locked"
            @click="emit('quote', 'SUGGESTION', card, title)"
          >
            引用
          </el-button>
        </header>
        <p v-if="card.operation === 'REORDER'" class="suggestion-desc">
          {{ card.order.map(nameFor).join(' → ') }}
        </p>
        <p v-else-if="card.moduleType === 1" class="suggestion-desc">
          {{ formatBasicSuggestion(card) }}
        </p>
        <p v-else-if="!original" class="danger">原目标模块已删除，无法应用该修改建议。</p>
        <footer>
          <el-button size="small" :disabled="locked" @click="emit('resolve', card, false)">
            忽略
          </el-button>
          <el-button
            size="small"
            :disabled="locked || stale"
            :type="card.operation === 'DELETE' ? 'danger' : 'primary'"
            @click="emit('resolve', card, true)"
          >
            {{ stale ? '已过期' : card.operation === 'DELETE' ? '采纳删除' : '采纳' }}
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
import { computed, nextTick, ref, watch } from 'vue'
import { ArrowDown, ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import { AI_TERMS } from '@/constants/terms'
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
const reviewMode = ref('suggestion')
const currentPage = ref(1)
const pageCount = ref(1)

const modules = computed(() =>
  store.previewData.content.filter((row) => !row.moduleData.headerHidden),
)
const cards = computed(() =>
  reviewGroups(store.previewData.content, props.suggestions).filter((group) => group.card),
)
const showSuggestions = computed(
  () => props.assistant && reviewMode.value === 'suggestion' && cards.value.length > 0,
)
// 顶部横幅仅展示不落于正文模块列表内的建议：REORDER、BASIC 抬头修改、或原模块已删除的孤立建议
const bannerCards = computed(() =>
  cards.value.filter(
    ({ card, original }) =>
      card.operation === 'REORDER' ||
      card.moduleType === 1 ||
      (!original && card.operation !== 'ADD'),
  ),
)
const inlineSuggestions = computed(() => (showSuggestions.value ? props.suggestions : []))
const useFitPage = computed(() => !showSuggestions.value)
const canInteract = computed(
  () => !props.diffPreviewData && !props.locked && (props.assistant || props.editable),
)

watch(
  () => props.suggestions.length,
  (count, prev) => {
    if (count > 0 && !prev) reviewMode.value = 'suggestion'
    if (!count) reviewMode.value = 'formal'
  },
  { immediate: true },
)

function handlePageCount(count) {
  pageCount.value = Math.max(1, count)
  if (currentPage.value > pageCount.value) {
    currentPage.value = pageCount.value
  }
}

function formatBasicSuggestion(card) {
  const parts = []
  if (card.moduleData?.headerHidden === true) parts.push('隐藏基本信息栏')
  if (card.moduleData?.headerHidden === false) parts.push('显示基本信息栏')
  const { position, city, salary, status } = card.moduleData?.intent || {}
  const intent = [position, city, salary, status].filter(Boolean).join(' · ')
  if (intent) parts.push(`求职意向：${intent}`)
  return parts.join('；') || '更新基本信息'
}

function quoteModule(id) {
  if (!props.assistant || props.locked) return
  const row = modules.value.find((item) => String(item.id) === String(id))
  if (row) emit('quote', 'RESUME', row, moduleTitle(row))
}

async function locateCard(card) {
  if (!card?.id) return
  reviewMode.value = 'suggestion'
  await nextTick()
  const el = viewport.value?.querySelector(`[data-suggestion-id="${card.id}"]`)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  } else if (viewport.value) {
    viewport.value.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

defineExpose({ locateCard })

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
      if (!group) return
      if (action === 'quote') emit('quote', 'SUGGESTION', group.card, group.title)
      else if (action === 'ignore') emit('resolve', group.card, false)
      else if (action === 'apply' && !group.stale) emit('resolve', group.card, true)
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
  const row = store.content.find((r) => String(r.id) === String(id))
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
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-lg);
  background: color-mix(in srgb, var(--color-surface-muted), var(--color-surface) 45%);
  border-bottom: 1px solid var(--color-border);
  font-size: var(--font-size-description);
  flex-shrink: 0;
}

.preview-status-bar.is-diff {
  background: var(--color-accent-soft);
  border-bottom-color: color-mix(in srgb, var(--color-warning), var(--color-surface) 65%);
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
  border: 1px solid color-mix(in srgb, var(--color-warning), var(--color-surface) 55%);
  color: var(--color-warning);
  font-size: var(--font-size-micro);
  font-weight: 600;
}

.preview-status-note {
  justify-self: end;
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}

.mode-segmented {
  display: inline-flex;
  align-items: center;
  padding: var(--space-2xs);
  border-radius: var(--radius-sm);
  background: var(--color-surface-muted);
  border: 1px solid var(--color-border);
  gap: var(--space-2xs);
}

.segmented-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  height: 28px;
  padding: 0 var(--space-md);
  border: 0;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  font-weight: 500;
  white-space: nowrap;
  transition:
    background-color var(--duration-fast),
    color var(--duration-fast),
    box-shadow var(--duration-fast);
}

.segmented-btn.active {
  background: var(--color-surface);
  color: var(--color-primary-hover);
  font-weight: 600;
  box-shadow: var(--shadow-card);
}

.segmented-count {
  padding: 0 var(--space-xs);
  border-radius: var(--radius-xs);
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-size: var(--font-size-micro);
  font-variant-numeric: tabular-nums;
}

.review-hint {
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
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
  transition:
    background-color var(--duration-fast),
    color var(--duration-fast);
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

.suggestion.is-stale {
  background: var(--color-accent-soft);
  border-color: color-mix(in srgb, var(--color-warning), var(--color-surface) 60%);
  border-left-color: var(--color-warning);
}

.suggestion + .suggestion {
  margin-top: var(--space-sm);
}

.suggestion strong {
  margin-right: auto;
  font-size: var(--font-size-description);
  color: var(--color-primary-hover);
}

.stale-pill {
  padding: var(--space-2xs) var(--space-sm);
  border-radius: var(--radius-xs);
  background: var(--color-surface);
  color: var(--color-warning);
  font-size: var(--font-size-micro);
  font-weight: 600;
}

.suggestion-desc {
  font-size: var(--font-size-description);
  color: var(--color-text);
}

.danger {
  color: var(--color-danger);
  font-size: var(--font-size-description);
}

.suggestion footer {
  margin-top: var(--space-sm);
  justify-content: flex-end;
  flex-wrap: wrap;
}

.suggestion .el-button + .el-button {
  margin-left: 0;
}
</style>
