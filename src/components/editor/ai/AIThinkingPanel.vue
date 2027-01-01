<template>
  <div class="thinking">
    <button type="button" :aria-expanded="expanded" @click="manual = !expanded">
      <el-icon :class="{ expanded }"><ArrowRight /></el-icon>
      {{ active ? (paused ? '思考内容' : '正在思考') : interrupted ? '思考中断' : '已思考'
      }}<span v-if="duration != null">（用时 {{ time }} 秒）</span>
    </button>
    <div v-if="expanded" class="summary">{{ content }}</div>
  </div>
</template>
<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowRight } from '@element-plus/icons-vue'
const props = defineProps({
  active: Boolean,
  paused: Boolean,
  interrupted: Boolean,
  duration: Number,
  content: String,
})
const manual = ref(null)
watch(() => props.active, () => { manual.value = null })
const expanded = computed(() => manual.value ?? props.active)
const time = computed(() =>
  props.duration > 0 && props.duration < 1000 && !props.active
    ? '<1'
    : Math.floor(props.duration / 1000),
)
</script>
<style scoped>
.thinking {
  margin: 6px 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
}
button {
  display: flex;
  align-items: center;
  min-height: 36px;
  border: 0;
  border-radius: var(--radius-sm);
  padding: 0 var(--space-sm);
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
button:hover {
  background: var(--color-primary-soft);
  color: var(--color-primary);
}
.el-icon {
  margin-right: 6px;
}
.expanded {
  transform: rotate(90deg);
}
.summary {
  margin: 4px 0 10px 12px;
  border-left: 2px solid var(--color-border-strong);
  padding-left: 14px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.75;
}
</style>
