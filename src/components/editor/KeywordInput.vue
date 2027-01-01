<template>
  <div class="kw-wrap">
    <el-input
      :model-value="modelValue"
      :type="type"
      :rows="rows"
      :placeholder="placeholder"
      :maxlength="maxlength"
      @update:model-value="onInput"
      @focus="show = true"
      @blur="hide"
    />
    <div v-if="show && visible.length" class="kw-pop">
      <el-text
        v-for="k in visible"
        :key="k"
        class="kw-chip"
        @mousedown.prevent
        @click="pick(k)"
      >{{ k }}</el-text>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  suggestions: { type: Array, default: () => [] },
  placeholder: { type: String, default: '' },
  /** 支持 textarea（多行输入） */
  type: { type: String, default: 'text' },
  rows: { type: Number, default: 2 },
  maxlength: { type: Number, default: 500 },
})
const emit = defineEmits(['update:modelValue'])

const show = ref(false)

const visible = computed(() => {
  const kw = (props.modelValue || '').trim().toLowerCase()
  const list = props.suggestions || []
  if (!kw) return list
  return list.filter((s) => s.toLowerCase().includes(kw))
})

function onInput(v) {
  emit('update:modelValue', v)
}

function pick(k) {
  emit('update:modelValue', k)
  show.value = false
}

// 点击 chip 用 @mousedown.prevent 阻止失焦，这里 blur 时延迟隐藏，避免误触
function hide() {
  setTimeout(() => {
    show.value = false
  }, 120)
}
</script>

<style scoped>
.kw-wrap {
  position: relative;
  width: 100%;
}

.kw-pop {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  z-index: var(--z-dropdown);
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
  margin-top: var(--space-xs);
  padding: var(--space-sm);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-raised);
  max-height: 160px;
  overflow-y: auto;
}

.kw-chip {
  padding: var(--space-xs) var(--space-sm);
  font-size: var(--font-size-micro);
  color: var(--color-primary);
  background: var(--color-primary-soft);
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
}

.kw-chip:hover {
  background: var(--color-primary-soft);
}
</style>
