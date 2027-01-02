<template>
  <aside class="unlinked-job-bar" role="note" aria-label="关联岗位提示">
    <span class="bar-text">{{ AI_TERMS.unlinkedJobHint }}</span>
    <el-button
      size="small"
      type="primary"
      plain
      :disabled="disabled"
      @click="emit('bind-job')"
    >
      {{ AI_TERMS.bindJobAction }}
    </el-button>
  </aside>
</template>

<script setup>
import { AI_TERMS } from '@/constants/terms'

defineProps({
  disabled: Boolean,
})

const emit = defineEmits(['bind-job'])
</script>

<style scoped>
.unlinked-job-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-background);
}

.bar-text {
  flex: 1;
  min-width: 180px;
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}
</style>
