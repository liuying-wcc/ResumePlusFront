<template>
  <div class="bullet-rich-list">
    <div v-if="!hideHeader" class="list-header">
      <div class="list-title-group">
        <span class="list-title">{{ title }}</span>
        <span v-if="canDrag" class="list-drag-hint">可拖动排序</span>
      </div>
      <el-button size="small" :icon="Plus" @click="addItem">添加条目</el-button>
    </div>

    <div v-if="!modelValue.length" class="empty-hint">
      暂无条目，点击右上角「+ 添加条目」开始记录。
    </div>

    <TransitionGroup v-else name="list-motion" tag="div" class="bullet-items">
      <article
        v-for="(item, idx) in modelValue"
        :key="bulletKey(item, idx)"
        :data-drag-key="String(bulletKey(item, idx))"
        class="bullet-item draggable-row"
        :class="[
          { 'is-active': activeIndex === idx },
          drag.rowClasses(bulletKey(item, idx), canDrag),
        ]"
        :style="canDrag ? drag.rowStyle(bulletKey(item, idx)) : undefined"
        @pointerdown="onBulletPointerDown($event, bulletKey(item, idx))"
      >
        <Transition name="panel-fade" mode="out-in">
          <div v-if="activeIndex === idx" key="edit" class="bullet-editor-card">
            <div class="bullet-editor-head">
              <div class="bullet-head-left">
                <span v-if="canDrag" class="drag-grip" data-drag-handle aria-hidden="true">
                  <DragGripIcon />
                </span>
                <span class="bullet-seq is-active">{{ formatIndex(idx) }}</span>
                <span class="bullet-editing-label">正在编辑第 {{ idx + 1 }} 条</span>
              </div>
              <div class="op-buttons" data-drag-ignore>
                <el-button text size="small" :disabled="idx === 0" @click="moveItem(idx, -1)">
                  上移
                </el-button>
                <el-button
                  text
                  size="small"
                  :disabled="idx === modelValue.length - 1"
                  @click="moveItem(idx, 1)"
                >
                  下移
                </el-button>
                <el-button text size="small" @click="duplicateItem(idx)">复制</el-button>
                <el-button
                  text
                  size="small"
                  class="subtle-danger-btn"
                  @click="removeItem(idx)"
                >
                  删除
                </el-button>
              </div>
            </div>

            <div data-drag-ignore>
              <RichTextEditor
                :model-value="item.content"
                :placeholder="placeholder"
                @update:model-value="(val) => updateContent(idx, val)"
              />
            </div>
          </div>

          <div v-else key="preview" class="bullet-preview-shell">
            <span v-if="canDrag" class="drag-grip" data-drag-handle aria-hidden="true">
              <DragGripIcon />
            </span>
            <button
              type="button"
              class="bullet-preview-row"
              :class="{ 'is-drag-cursor': canDrag }"
              @click="handlePreviewClick(idx)"
            >
              <span class="bullet-seq">{{ formatIndex(idx) }}</span>
              <span class="bullet-preview-text">
                {{ previewText(item.content) }}
              </span>
            </button>
          </div>
        </Transition>
      </article>
    </TransitionGroup>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import DragGripIcon from '@/components/common/DragGripIcon.vue'
import RichTextEditor from '@/components/editor/RichTextEditor.vue'
import { stripHtml } from '@/constants/profileCategories'
import { useDragReorder } from '@/composables/useDragReorder'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  title: { type: String, default: '职责与成果' },
  placeholder: { type: String, default: '描述你的具体做法与量化结果…' },
  hideHeader: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])
const activeIndex = ref(0)
const drag = useDragReorder()
const canDrag = computed(() => props.modelValue.length > 1)
const fallbackKeys = new WeakMap()
let fallbackSeq = 1

defineExpose({ addItem })

watch(
  () => props.modelValue.length,
  (len) => {
    if (len === 0) activeIndex.value = -1
    else if (activeIndex.value >= len) activeIndex.value = len - 1
  },
)

function bulletKey(item, idx) {
  if (item?.id) return item.id
  if (item && typeof item === 'object') {
    let key = fallbackKeys.get(item)
    if (!key) {
      key = `row-${fallbackSeq++}`
      fallbackKeys.set(item, key)
    }
    return key
  }
  return `idx-${idx}`
}

function formatIndex(idx) {
  return String(idx + 1).padStart(2, '0')
}

function previewText(html) {
  return stripHtml(html) || '（点击此处编辑内容）'
}

function handlePreviewClick(idx) {
  if (drag.wasRecentlyDragging()) return
  activeIndex.value = idx
}

function updateContent(idx, val) {
  const next = props.modelValue.map((item, i) => {
    if (i !== idx) return item
    const prevKey = bulletKey(item, i)
    const updated = { ...item, content: val }
    if (!updated.id) fallbackKeys.set(updated, prevKey)
    return updated
  })
  emit('update:modelValue', next)
}

function addItem() {
  const next = [...props.modelValue, { id: `b-${Date.now()}-${Math.random()}`, content: '' }]
  emit('update:modelValue', next)
  activeIndex.value = next.length - 1
}

function duplicateItem(idx) {
  const src = props.modelValue[idx]
  const copy = { id: `b-${Date.now()}-${Math.random()}`, content: src.content }
  const next = [...props.modelValue]
  next.splice(idx + 1, 0, copy)
  emit('update:modelValue', next)
  activeIndex.value = idx + 1
}

function removeItem(idx) {
  const next = props.modelValue.filter((_, i) => i !== idx)
  emit('update:modelValue', next)
  activeIndex.value = Math.min(idx, next.length - 1)
}

function moveItem(idx, delta) {
  const target = idx + delta
  if (target < 0 || target >= props.modelValue.length) return
  const next = [...props.modelValue]
  ;[next[idx], next[target]] = [next[target], next[idx]]
  emit('update:modelValue', next)
  activeIndex.value = target
}

function applyReorderedBullets(nextList) {
  const activeKey =
    activeIndex.value >= 0 ? bulletKey(props.modelValue[activeIndex.value], activeIndex.value) : null
  emit('update:modelValue', nextList)
  if (activeKey != null) {
    const nextActive = nextList.findIndex((item, i) => bulletKey(item, i) === activeKey)
    if (nextActive >= 0) activeIndex.value = nextActive
  }
}

function onBulletPointerDown(event, key) {
  if (!canDrag.value) return
  drag.onPointerDown(event, key, {
    enabled: canDrag.value,
    getItems: () => props.modelValue,
    getKey: bulletKey,
    onPreviewOrder: (nextList) => {
      applyReorderedBullets(nextList)
    },
    onCancel: (initialList) => {
      applyReorderedBullets(initialList)
    },
  })
}
</script>

<style scoped>
.bullet-rich-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.list-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
}

.list-title-group {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-sm);
}

.list-title {
  font-size: var(--font-size-description);
  font-weight: 600;
  color: var(--color-text);
}

.empty-hint {
  padding: var(--space-md);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-description);
  color: var(--color-text-muted);
  text-align: center;
}

.bullet-items {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.bullet-item {
  border-radius: var(--card-radius);
  border: 1px solid transparent;
}

.bullet-editor-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-md);
  border: 1px solid var(--color-primary);
  border-radius: var(--card-radius);
  background: var(--color-background);
}

.bullet-editor-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  flex-wrap: wrap;
}

.bullet-head-left {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.bullet-editing-label {
  font-size: var(--font-size-description);
  font-weight: 600;
  color: var(--color-primary);
}

.op-buttons {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.op-buttons .el-button {
  margin-left: 0;
}

.bullet-preview-shell {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-md) var(--space-xs) var(--space-xs);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-background);
  transition:
    border-color var(--duration-fast),
    background-color var(--duration-fast);
}

.bullet-preview-shell:hover {
  border-color: var(--color-primary);
  background: var(--color-row-hover);
}

.bullet-item.is-drag-enabled .bullet-preview-shell {
  border-color: transparent;
  background: transparent;
}

.bullet-item:not(.is-active) {
  border-color: var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-background);
}

.bullet-preview-row {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-sm) 0;
  border: 0;
  background: transparent;
  text-align: left;
}

.bullet-preview-row.is-drag-cursor {
  cursor: inherit;
}

.bullet-seq {
  display: inline-grid;
  place-items: center;
  min-width: 28px;
  height: 24px;
  padding: 0 var(--space-xs);
  border-radius: var(--radius-xs);
  background: var(--color-surface-muted);
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.bullet-seq.is-active {
  background: var(--color-primary);
  color: var(--color-surface);
}

.bullet-preview-text {
  font-size: var(--font-size-body);
  color: var(--color-text);
  line-height: var(--line-height-body);
  word-break: break-word;
}
</style>
