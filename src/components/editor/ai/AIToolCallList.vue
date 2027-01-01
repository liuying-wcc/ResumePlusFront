<template>
  <div class="read-tools" aria-live="polite">
    <details v-for="tool in tools" :key="tool.toolCallId">
      <summary>{{ label(tool) }}{{ tool.title }}</summary>
      <span v-if="tool.sections">读取 {{ tool.sections }} 个模块</span>
      <span v-if="tool.durationMs != null">耗时 {{ tool.durationMs }} ms</span>
      <span v-if="['FAILED','TIMED_OUT'].includes(tool.status) && !tool.reason">请检查输入或稍后重试</span>
    </details>
  </div>
</template>
<script setup>
defineProps({ tools: Array })
function label(tool) {
  if (tool.reason === 'DUPLICATE_REQUEST') return ''
  return tool.reason && tool.status === 'FAILED' ? '已反馈给 AI · ' : labels[tool.status]
}
const labels = {
  RUNNING: '进行中 · ', SUCCEEDED: '已完成 · ', CANCELLED: '已停止 · ',
  SKIPPED: '已跳过 · ', FAILED: '失败 · ', TIMED_OUT: '超时 · ',
}
</script>
<style scoped>
details { margin: var(--space-sm) 0; padding: var(--space-sm) var(--space-md); background: var(--color-primary-soft); border-radius: var(--radius-md); font-size: var(--font-size-caption); overflow-wrap: anywhere; }
summary { color: var(--color-primary); cursor: pointer; }
span { display: inline-block; margin: 6px 12px 0 0; }
</style>
