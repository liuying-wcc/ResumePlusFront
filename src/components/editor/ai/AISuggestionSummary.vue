<template>
  <section v-if="groups.length" class="suggestion-summary" aria-label="AI 修改建议汇总">
    <header class="summary-head">
      <div class="summary-title-group">
        <span class="summary-badge">{{ AI_TERMS.suggestionCardTitle }}</span>
        <span class="summary-count">{{ groups.length }} 项待审</span>
      </div>
      <button type="button" class="locate-all-link" @click="emit('locate', groups[0].card)">
        右侧对照查看
      </button>
    </header>

    <ul class="summary-list">
      <li
        v-for="{ card, title, stale } in groups"
        :key="card.id"
        class="summary-item"
        :class="{ 'is-delete': card.operation === 'DELETE', 'is-stale': stale }"
      >
        <div class="item-main">
          <button
            type="button"
            class="item-title-btn"
            @click="emit('locate', card)"
          >
            <span class="op-tag" :class="opTone(card.operation)">
              {{ opLabel[card.operation] || '修改' }}
            </span>
            <span class="item-title">{{ title }}</span>
          </button>
          <span v-if="stale" class="stale-tag">{{ AI_TERMS.suggestionStaleBadge }}</span>
          <p v-else class="item-brief">{{ briefFor(card) }}</p>
        </div>

        <div class="item-actions">
          <el-button
            text
            size="small"
            :disabled="locked"
            @click="emit('quote', 'SUGGESTION', card, title)"
          >
            引用
          </el-button>
          <el-button
            text
            size="small"
            :disabled="locked"
            :loading="resolvingId === String(card.id) && pendingAction === 'ignore'"
            @click="handleResolve(card, false)"
          >
            忽略
          </el-button>
          <el-button
            size="small"
            :type="card.operation === 'DELETE' ? 'danger' : 'primary'"
            :disabled="locked || stale"
            :loading="resolvingId === String(card.id) && pendingAction === 'apply'"
            @click="handleResolve(card, true)"
          >
            {{ card.operation === 'DELETE' ? '采纳删除' : '采纳' }}
          </el-button>
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { AI_TERMS } from '@/constants/terms'
import { useEditorStore } from '@/stores/editor'
import { moduleTitle, reviewGroups } from '@/templates/content'

const props = defineProps({
  suggestions: { type: Array, default: () => [] },
  locked: Boolean,
  resolvingId: { type: String, default: null },
})

const emit = defineEmits(['quote', 'resolve', 'locate'])

const store = useEditorStore()
const pendingAction = ref('')
const opLabel = { ADD: '新增', UPDATE: '修改', DELETE: '删除', REORDER: '调整顺序' }

const groups = computed(() =>
  reviewGroups(store.previewData.content, props.suggestions).filter((g) => g.card),
)

function opTone(op) {
  if (op === 'DELETE') return 'is-danger'
  if (op === 'REORDER') return 'is-neutral'
  return 'is-primary'
}

function briefFor(card) {
  if (card.operation === 'DELETE') return '采纳后将删除该自定义模块'
  if (card.operation === 'REORDER') {
    const names = (card.order || [])
      .map((id) => {
        const row = store.content.find((r) => String(r.id) === String(id))
        return row ? moduleTitle(row) : '模块'
      })
      .slice(0, 4)
    return names.length ? `调整顺序：${names.join(' → ')}${card.order.length > 4 ? '…' : ''}` : '调整模块展示顺序'
  }
  if (card.moduleType === 1) {
    const { position, city, salary } = card.moduleData?.intent || {}
    const parts = [position, city, salary].filter(Boolean)
    return parts.length ? `求职意向：${parts.join(' · ')}` : '更新基本信息设置'
  }
  if (Array.isArray(card.moduleData?.items)) {
    return `共 ${card.moduleData.items.length} 条更新内容，可在右侧原模块下方查看完整对照`
  }
  if (card.moduleData?.title) {
    return `自定义模块「${card.moduleData.title}」内容更新`
  }
  return '可在右侧查看修改后完整内容'
}

function handleResolve(card, apply) {
  pendingAction.value = apply ? 'apply' : 'ignore'
  emit('resolve', card, apply)
}
</script>

<style scoped>
.suggestion-summary {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-md) var(--space-lg);
  border: 1px solid var(--color-success-border);
  border-radius: var(--card-radius);
  background: var(--color-success-soft);
}

.summary-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}

.summary-title-group {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}

.summary-badge {
  font-size: var(--font-size-description);
  font-weight: 600;
  color: var(--color-primary-hover);
}

.summary-count {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}

.locate-all-link {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-primary);
  font-size: var(--font-size-caption);
  font-weight: 500;
}

.locate-all-link:hover {
  color: var(--color-primary-hover);
  text-decoration: underline;
}

.summary-list {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.summary-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
}

.summary-item.is-delete {
  border-color: var(--color-danger-border);
}

.summary-item.is-stale {
  background: var(--color-background);
}

.item-main {
  flex: 1;
  min-width: 180px;
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
}

.item-title-btn {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
}

.op-tag {
  padding: var(--space-2xs) var(--space-xs);
  border-radius: var(--radius-xs);
  font-size: var(--font-size-micro);
  font-weight: 600;
}

.op-tag.is-primary {
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
}

.op-tag.is-danger {
  background: var(--color-danger-soft);
  color: var(--color-danger);
}

.op-tag.is-neutral {
  background: var(--color-surface-muted);
  color: var(--color-text-secondary);
}

.item-title {
  font-size: var(--font-size-description);
  font-weight: 600;
  color: var(--color-text);
}

.item-title-btn:hover .item-title {
  color: var(--color-primary);
}

.item-brief {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
  line-height: 1.45;
}

.stale-tag {
  align-self: flex-start;
  font-size: var(--font-size-micro);
  font-weight: 600;
  color: var(--color-warning);
}

.item-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  flex-shrink: 0;
}

.item-actions :deep(.el-button) {
  margin-left: 0;
}
</style>
