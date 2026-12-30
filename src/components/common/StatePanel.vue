<template>
  <div
    class="state-panel"
    :class="[`is-${variant}`, { 'is-compact': compact }]"
    :role="variant === 'error' ? 'alert' : 'status'"
  >
    <div class="state-icon" aria-hidden="true">
      <slot name="icon">
        <el-icon :size="compact ? 22 : 26">
          <component :is="defaultIcon" />
        </el-icon>
      </slot>
    </div>

    <strong class="state-title">{{ title }}</strong>
    <p v-if="description" class="state-desc">{{ description }}</p>

    <div v-if="actionText || $slots.actions" class="state-actions">
      <slot name="actions">
        <el-button
          :type="resolvedActionType"
          :size="compact ? 'small' : 'default'"
          :icon="variant === 'error' ? RefreshRight : undefined"
          :loading="loading"
          :disabled="loading"
          @click="emit('action')"
        >
          {{ actionText }}
        </el-button>
      </slot>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Document, RefreshRight, Search, Warning } from '@element-plus/icons-vue'

const props = defineProps({
  variant: {
    type: String,
    default: 'empty',
    validator: (v) => ['empty', 'unmatched', 'error'].includes(v),
  },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  actionText: { type: String, default: '' },
  actionType: { type: String, default: '' },
  loading: { type: Boolean, default: false },
  compact: { type: Boolean, default: false },
})

const emit = defineEmits(['action'])

const defaultIcon = computed(() => {
  if (props.variant === 'error') return Warning
  if (props.variant === 'unmatched') return Search
  return Document
})

const resolvedActionType = computed(() => {
  if (props.actionType) return props.actionType
  return props.variant === 'unmatched' ? 'default' : 'primary'
})
</script>

<style scoped>
.state-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-sm);
  padding: var(--space-2xl) var(--space-xl);
  text-align: center;
}

.state-panel.is-compact {
  min-height: 220px;
  padding: var(--space-xl) var(--space-md);
}

.state-icon {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  margin-bottom: var(--space-xs);
}

.state-panel.is-compact .state-icon {
  width: 48px;
  height: 48px;
}

.state-panel.is-empty .state-icon {
  background: var(--color-primary-soft);
  color: var(--color-primary);
}

.state-panel.is-unmatched .state-icon {
  background: var(--color-surface-muted);
  color: var(--color-text-secondary);
}

.state-panel.is-error .state-icon {
  background: var(--color-accent-soft);
  color: var(--color-warning);
}

.state-title {
  font-size: var(--font-size-section);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.state-panel.is-compact .state-title {
  font-size: var(--font-size-card);
}

.state-desc {
  max-width: 360px;
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
  line-height: var(--line-height-body);
}

.state-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-sm);
  margin-top: var(--space-sm);
}

.state-actions :deep(.el-button) {
  margin-left: 0;
}
</style>
