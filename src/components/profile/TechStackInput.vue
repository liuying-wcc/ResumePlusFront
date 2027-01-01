<template>
  <div class="tech-stack-input">
    <div class="tag-chips">
      <span v-for="(tag, idx) in modelValue" :key="tag" class="stack-chip">
        <span>{{ tag }}</span>
        <button
          v-if="idx > 0"
          type="button"
          class="chip-op"
          :aria-label="`左移 ${tag}`"
          title="左移"
          @click="move(idx, -1)"
        >
          ‹
        </button>
        <button
          v-if="idx < modelValue.length - 1"
          type="button"
          class="chip-op"
          :aria-label="`右移 ${tag}`"
          title="右移"
          @click="move(idx, 1)"
        >
          ›
        </button>
        <button
          type="button"
          class="chip-op is-close"
          :aria-label="`删除 ${tag}`"
          title="删除"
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
          style="width: 148px"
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
        @click="openAdd"
      >
        +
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

function remove(tag) {
  emit(
    'update:modelValue',
    props.modelValue.filter((item) => item !== tag),
  )
}

function move(index, delta) {
  const target = index + delta
  if (target < 0 || target >= props.modelValue.length) return
  const next = [...props.modelValue]
  ;[next[index], next[target]] = [next[target], next[index]]
  emit('update:modelValue', next)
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
  background: var(--color-background);
  font-size: var(--font-size-description);
  color: var(--color-text);
}

.chip-op {
  border: 0;
  padding: 0 var(--space-2xs);
  background: transparent;
  color: var(--color-text-muted);
  font-size: var(--font-size-caption);
  line-height: 1;
}

.chip-op:hover {
  color: var(--color-primary);
}

.chip-op.is-close:hover {
  color: var(--color-danger);
}

.add-chip-btn {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-secondary);
  font-size: var(--font-size-body);
  line-height: 1;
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
</style>
