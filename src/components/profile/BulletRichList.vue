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
            <div
              class="bullet-editor-head"
              role="button"
              tabindex="0"
              aria-expanded="true"
              @click="toggleActive(idx)"
              @keydown.enter.prevent="toggleActive(idx)"
            >
              <div class="bullet-head-left">
                <span v-if="canDrag" class="drag-grip" data-drag-handle aria-hidden="true">
                  <DragGripIcon />
                </span>
                <span class="bullet-seq is-active">{{ formatIndex(idx) }}</span>
                <span class="bullet-editing-label">第 {{ idx + 1 }} 条（点击收起）</span>
              </div>
              <div class="op-buttons" data-drag-ignore @click.stop>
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

            <div class="bullet-editor-body" data-drag-ignore>
              <el-input
                v-if="plain"
                :model-value="plainDraft"
                type="textarea"
                :autosize="{ minRows: 1, maxRows: 2 }"
                resize="none"
                maxlength="200"
                :placeholder="placeholder"
                @update:model-value="(val) => handlePlainInput(idx, val)"
              />
              <CompactRichInput
                v-else
                :model-value="item.content"
                :placeholder="placeholder"
                @update:model-value="(val) => updateContent(idx, val)"
              />
            </div>
          </div>

          <div
            v-else
            key="preview"
            class="bullet-preview-shell"
            role="button"
            tabindex="0"
            aria-expanded="false"
            @click="handlePreviewClick(idx)"
            @keydown.enter.prevent="handlePreviewClick(idx)"
          >
            <span v-if="canDrag" class="drag-grip" data-drag-handle aria-hidden="true">
              <DragGripIcon />
            </span>
            <span class="bullet-seq">{{ formatIndex(idx) }}</span>
            <div
              v-if="hasRichText(item.content)"
              class="bullet-preview-text workbench-rich-text"
              v-html="sanitizeHtml(item.content)"
            />
            <span v-else class="bullet-preview-placeholder">（点击展开编辑内容）</span>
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
import CompactRichInput from '@/components/common/CompactRichInput.vue'
import { stripHtml } from '@/constants/profileCategories'
import { wrapPlainAsHtml } from '@/models/resume'
import { hasRichText, sanitizeHtml } from '@/utils/sanitize'
import { useDragReorder } from '@/composables/useDragReorder'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  title: { type: String, default: '职责与成果' },
  placeholder: { type: String, default: '描述你的具体做法与量化结果…' },
  hideHeader: { type: Boolean, default: false },
  plain: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])
const activeIndex = ref(0)
const plainDraft = ref('')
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

watch(
  () => [props.plain, activeIndex.value, props.modelValue[activeIndex.value]?.content],
  ([isPlain, idx, html]) => {
    if (!isPlain || idx < 0) return
    const stripped = stripHtml(html)
    if (stripped !== plainDraft.value.trim()) {
      plainDraft.value = stripped
    }
  },
  { immediate: true },
)

function handlePlainInput(idx, val) {
  plainDraft.value = val
  updateContent(idx, wrapPlainAsHtml(val))
}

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

function toggleActive(idx) {
  if (drag.wasRecentlyDragging()) return
  activeIndex.value = activeIndex.value === idx ? -1 : idx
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
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
  text-align: center;
}

.bullet-items {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.bullet-item {
  border-radius: var(--radius-sm);
  border: 1px solid transparent;
}

.bullet-editor-card {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  overflow: hidden;
  box-shadow: var(--shadow-card);
}

.bullet-editor-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  flex-wrap: wrap;
  padding: var(--space-xs) var(--space-md);
  background: var(--color-primary-soft);
  cursor: pointer;
}

.bullet-head-left {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.bullet-editing-label {
  font-size: var(--font-size-caption);
  font-weight: 600;
  color: var(--color-primary-hover);
}

.bullet-editor-body {
  padding: var(--space-sm) var(--space-md) var(--space-md);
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
  align-items: flex-start;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  cursor: pointer;
  transition:
    border-color var(--duration-fast),
    background-color var(--duration-fast);
}

.bullet-preview-shell:hover {
  border-color: var(--color-border-strong);
  background: var(--color-row-hover);
}

.bullet-item.is-drag-enabled .bullet-preview-shell {
  border-color: var(--color-border);
}

.bullet-seq {
  display: inline-grid;
  place-items: center;
  min-width: 26px;
  height: 22px;
  padding: 0 var(--space-xs);
  border-radius: var(--radius-xs);
  background: var(--color-surface-muted);
  color: var(--color-text-secondary);
  font-size: var(--font-size-micro);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
  margin-top: var(--space-2xs);
}

.bullet-seq.is-active {
  background: var(--color-primary);
  color: var(--color-surface);
  margin-top: 0;
}

.bullet-preview-text {
  flex: 1;
  min-width: 0;
}

.bullet-preview-placeholder {
  flex: 1;
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
}
</style>
