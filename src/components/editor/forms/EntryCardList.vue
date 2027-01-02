<template>
  <div class="entry-list-form">
    <ModuleFormHeader
      :title="title"
      :pick-category="pickCategory"
      @pick-material="emit('pick-material', $event)"
    >
      <template #actions>
        <span v-if="canDrag" class="list-drag-hint">可拖动排序</span>
        <el-button size="small" :icon="Plus" @click="addItem">{{ addLabel }}</el-button>
      </template>
    </ModuleFormHeader>

    <TransitionGroup v-if="items.length" name="list-motion" tag="div" class="entry-cards">
      <article
        v-for="(item, idx) in items"
        :key="entryKey(item, idx)"
        :data-drag-key="entryKey(item, idx)"
        class="entry-card draggable-row"
        :class="[
          { 'is-open': expandedIdx === idx },
          drag.rowClasses(entryKey(item, idx), canDrag),
        ]"
        :style="canDrag ? drag.rowStyle(entryKey(item, idx)) : undefined"
        @pointerdown="onCardPointerDown($event, entryKey(item, idx))"
      >
        <div
          class="entry-card-head"
          :class="{ 'is-drag-cursor': canDrag }"
          role="button"
          tabindex="0"
          :aria-expanded="expandedIdx === idx"
          @click="handleHeadClick(idx)"
          @keydown.enter.prevent="toggle(idx)"
        >
          <span v-if="canDrag" class="drag-grip" data-drag-handle aria-hidden="true">
            <DragGripIcon />
          </span>
          <span class="entry-index">{{ String(idx + 1).padStart(2, '0') }}</span>
          <div class="entry-summary">
            <strong class="entry-title">{{ summaryTitle(item) || emptyItemTitle }}</strong>
            <span v-if="summarySub(item)" class="entry-sub">{{ summarySub(item) }}</span>
          </div>
          <div class="entry-head-ops" data-drag-ignore @click.stop>
            <el-button
              text
              size="small"
              class="subtle-danger-btn"
              @click="removeItem(idx)"
            >
              删除
            </el-button>
            <el-icon class="expand-arrow" :class="{ rotated: expandedIdx === idx }">
              <ArrowDown />
            </el-icon>
          </div>
        </div>

        <div class="collapse-panel" :class="{ 'is-open': expandedIdx === idx }" data-drag-ignore>
          <div class="collapse-panel-inner">
            <div class="entry-card-body">
              <el-form label-position="top" @submit.prevent>
                <slot :item="item" :index="idx" />
              </el-form>
            </div>
          </div>
        </div>
      </article>
    </TransitionGroup>

    <div v-else class="empty-module-box">
      <p class="empty-module-text">暂无{{ title }}（空白模块不会显示在预览或导出的 PDF 中）</p>
      <div class="empty-module-actions">
        <el-button size="small" :icon="Plus" @click="addItem">{{ addLabel }}</el-button>
        <el-button
          v-if="pickCategory"
          size="small"
          type="primary"
          plain
          @click="emit('pick-material', pickCategory)"
        >
          从基础简历选取
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowDown, Plus } from '@element-plus/icons-vue'
import { useDragReorder } from '@/composables/useDragReorder'
import DragGripIcon from '@/components/common/DragGripIcon.vue'
import ModuleFormHeader from './ModuleFormHeader.vue'

const props = defineProps({
  title: { type: String, required: true },
  addLabel: { type: String, required: true },
  emptyItemTitle: { type: String, default: '未填写条目' },
  pickCategory: { type: String, default: '' },
  items: { type: Array, required: true },
  summaryTitle: { type: Function, required: true },
  summarySub: { type: Function, default: () => '' },
})

const emit = defineEmits(['add', 'remove', 'reorder', 'pick-material'])

const expandedIdx = ref(props.items.length ? 0 : -1)
const drag = useDragReorder()
const canDrag = computed(() => props.items.length > 1)
const itemKeys = new WeakMap()
let keySeq = 1

function entryKey(item, idx) {
  if (item && typeof item === 'object') {
    let key = itemKeys.get(item)
    if (!key) {
      key = `entry-${keySeq++}`
      itemKeys.set(item, key)
    }
    return key
  }
  return `entry-idx-${idx}`
}

watch(
  () => props.items.length,
  (len, prev) => {
    if (len > prev) expandedIdx.value = len - 1
    else if (expandedIdx.value >= len) expandedIdx.value = len - 1
  },
)

function toggle(idx) {
  expandedIdx.value = expandedIdx.value === idx ? -1 : idx
}

function handleHeadClick(idx) {
  if (drag.wasRecentlyDragging()) return
  toggle(idx)
}

function addItem() {
  emit('add')
}

function removeItem(idx) {
  emit('remove', idx)
}

function applyReordered(nextList) {
  const expandedKey =
    expandedIdx.value >= 0 ? entryKey(props.items[expandedIdx.value], expandedIdx.value) : null
  emit('reorder', nextList)
  if (expandedKey != null) {
    const nextIdx = nextList.findIndex((item, idx) => entryKey(item, idx) === expandedKey)
    if (nextIdx >= 0) expandedIdx.value = nextIdx
  }
}

function onCardPointerDown(event, key) {
  if (!canDrag.value) return
  drag.onPointerDown(event, key, {
    enabled: canDrag.value,
    getItems: () => props.items,
    getKey: entryKey,
    onPreviewOrder: (nextList) => {
      applyReordered(nextList)
    },
    onCancel: (initialList) => {
      applyReordered(initialList)
    },
  })
}
</script>

<style scoped>
.entry-list-form {
  display: flex;
  flex-direction: column;
}
.entry-cards {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}
.entry-card {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  overflow: hidden;
  transition:
    border-color var(--duration-fast),
    box-shadow var(--duration-fast);
}
.entry-card:hover:not(.is-open):not(.is-drag-enabled) {
  border-color: var(--color-border-strong);
}
.entry-card.is-open {
  border-color: var(--color-primary);
  box-shadow: var(--shadow-card);
}
.entry-card-head {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  cursor: pointer;
  user-select: none;
  transition: background-color var(--duration-fast);
}
.entry-card-head.is-drag-cursor {
  cursor: inherit;
}
.entry-card:not(.is-open):not(.is-drag-enabled) .entry-card-head:hover {
  background: var(--color-row-hover);
}
.entry-card.is-open .entry-card-head {
  background: var(--color-primary-soft);
}
.entry-index {
  display: inline-grid;
  place-items: center;
  min-width: 26px;
  height: 22px;
  padding: 0 var(--space-xs);
  border-radius: var(--radius-xs);
  background: var(--color-surface-muted);
  font-size: var(--font-size-micro);
  font-weight: 600;
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}
.entry-card.is-open .entry-index {
  background: var(--color-primary);
  color: var(--color-surface);
}
.entry-summary {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
}
.entry-title {
  font-size: var(--font-size-description);
  font-weight: 600;
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.entry-card.is-open .entry-title {
  color: var(--color-primary-hover);
}
.entry-sub {
  font-size: var(--font-size-micro);
  color: var(--color-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.entry-head-ops {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  flex-shrink: 0;
}
.expand-arrow {
  color: var(--color-text-muted);
  transition: transform var(--duration-fast) ease-out;
}
.expand-arrow.rotated {
  transform: rotate(180deg);
  color: var(--color-primary);
}
.entry-card-body {
  padding: var(--space-md);
  border-top: 1px solid var(--color-border);
  background: var(--color-background);
}
.empty-module-box {
  padding: var(--space-2xl) var(--space-lg);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--card-radius);
  background: var(--color-background);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-md);
  text-align: center;
}
.empty-module-text {
  margin: 0;
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
}
.empty-module-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-sm);
}
</style>
