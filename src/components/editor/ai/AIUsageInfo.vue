<template>
  <div class="usage">
    <el-tooltip
      :content="contextHint"
      placement="top"
      :trigger="['hover', 'focus']"
      :popper-style="{ maxWidth: 'min(300px,90vw)' }"
    >
      <button type="button" class="usage-item" :aria-label="contextHint">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="6" stroke="var(--color-border)" />
          <circle
            cx="8"
            cy="8"
            r="6"
            :stroke="
              ratio >= 60
                ? 'var(--color-danger)'
                : ratio >= 50
                  ? 'var(--color-warning)'
                  : 'var(--color-primary)'
            "
            pathLength="100"
            transform="rotate(-90 8 8)"
            :stroke-dasharray="ratio + ' 100'"
          />
        </svg>
        上下文 {{ current?.estimated ? '约 ' : '' }}{{ label }}
      </button>
    </el-tooltip>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({ usage: Object, model: String, name: String })
const current = computed(() =>
  props.usage?.tokens != null && props.usage.model === props.model && props.usage?.limit > 0
    ? props.usage
    : null,
)
const ratio = computed(() =>
  current.value ? Math.min(100, (100 * current.value.tokens) / current.value.limit) : 0,
)
const label = computed(() => {
  if (!current.value) return '—'
  const value = ratio.value > 0 && ratio.value < 0.01 ? '<0.01' : Number(ratio.value.toFixed(2))
  return value + '%'
})
const contextHint = computed(() => {
  const item = current.value
  return (
    (props.name || '当前模型') +
    ' · ' +
    (item
      ? (item.estimated ? '下次请求预计占用（含系统指令和工具定义，不含新输入）' : '当前会话已使用上下文 ') +
        item.tokens.toLocaleString() +
        ' / ' +
        item.limit.toLocaleString() +
        ' Token'
      : '当前会话用量暂不可用') +
    '。超过 65% 后请新建会话。'
  )
})
</script>

<style scoped>
.usage,
.usage-item {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}
.usage {
  gap: var(--space-xs) var(--space-md);
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  font-variant-numeric: tabular-nums;
}
.usage-item {
  gap: var(--space-xs);
  background: none;
  border: 0;
  font: inherit;
  color: inherit;
  padding: 0;
  min-height: var(--control-height-sm);
  cursor: help;
}
svg {
  fill: none;
  stroke-width: 2;
}
</style>
