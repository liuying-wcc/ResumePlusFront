<template>
  <div class="tech-stack-input">
    <div class="tag-chips">
      <span
        v-for="tag in modelValue"
        :key="tag"
        class="stack-chip"
        :class="{ 'is-deleting': hoverDeleteTag === tag }"
      >
        <span class="chip-label">{{ tag }}</span>
        <button
          type="button"
          class="chip-close"
          :aria-label="`删除 ${tag}`"
          title="删除"
          @mouseenter="hoverDeleteTag = tag"
          @mouseleave="clearDeleteHover(tag)"
          @focus="hoverDeleteTag = tag"
          @blur="clearDeleteHover(tag)"
          @click="remove(tag)"
        >
          ×
        </button>
      </span>

      <div v-if="adding" class="inline-adder">
        <el-input
          ref="inputRef"
          v-model="draft"
          size="small"
          placeholder="输入技术名称回车"
          class="adder-input"
          @keyup.enter="commit"
          @keyup.esc="cancelAdd"
          @blur="commit"
        />
      </div>
      <button
        v-else
        type="button"
        class="add-chip-btn"
        aria-label="添加技术栈"
        title="添加技术栈"
        @click="openAdd"
      >
        + 添加
      </button>
    </div>
  </div>
</template>

<script setup>
import { nextTick, ref } from 'vue'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue'])

const adding = ref(false)
const draft = ref('')
const inputRef = ref(null)
const hoverDeleteTag = ref('')

async function openAdd() {
  adding.value = true
  await nextTick()
  inputRef.value?.focus()
}

function cancelAdd() {
  draft.value = ''
  adding.value = false
}

function commit() {
  const val = draft.value.trim()
  if (val && !props.modelValue.includes(val)) {
    emit('update:modelValue', [...props.modelValue, val])
  }
  draft.value = ''
  adding.value = false
}

function clearDeleteHover(tag) {
  if (hoverDeleteTag.value === tag) hoverDeleteTag.value = ''
}

function remove(tag) {
  hoverDeleteTag.value = ''
  emit(
    'update:modelValue',
    props.modelValue.filter((item) => item !== tag),
  )
}
</script>

<style scoped>
.tech-stack-input {
  display: flex;
  align-items: center;
  min-height: var(--control-height-sm);
}

.tag-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-sm);
}

.stack-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-sm);
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  font-size: var(--font-size-caption);
  color: var(--color-text);
  line-height: var(--line-height-heading);
  transition:
    border-color var(--duration-fast),
    background-color var(--duration-fast),
    color var(--duration-fast),
    box-shadow var(--duration-fast);
}

.stack-chip:hover {
  border-color: var(--color-border-strong);
  background: var(--color-row-hover);
}

.stack-chip.is-deleting,
.stack-chip:has(.chip-close:hover),
.stack-chip:has(.chip-close:focus-visible),
.stack-chip:has(.chip-close:active) {
  border-color: var(--color-danger-border);
  background: var(--color-danger-soft);
  color: var(--color-danger);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-danger), transparent 86%);
}

.chip-label {
  font-weight: 500;
}

.chip-close {
  display: inline-grid;
  place-items: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--color-text-muted);
  font-size: var(--font-size-caption);
  line-height: 1;
  transition:
    color var(--duration-fast),
    background-color var(--duration-fast);
}

.stack-chip.is-deleting .chip-close,
.chip-close:hover,
.chip-close:focus-visible {
  color: var(--color-danger);
  background: color-mix(in srgb, var(--color-danger), transparent 86%);
}

.add-chip-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 30px;
  padding: 0 var(--space-sm);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-secondary);
  font-size: var(--font-size-micro);
  font-weight: 500;
  line-height: 1;
  transition:
    border-color var(--duration-fast),
    color var(--duration-fast),
    background-color var(--duration-fast);
}

.add-chip-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background: var(--color-primary-soft);
}

.inline-adder {
  display: inline-flex;
  align-items: center;
}

.adder-input {
  width: 148px;
}
</style>
