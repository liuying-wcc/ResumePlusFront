<template>
  <div
    class="feedback-banner"
    :class="[`is-${tone}`, { 'is-compact': compact }]"
    :role="isAlert ? 'alert' : 'status'"
  >
    <div class="banner-main">
      <strong v-if="title" class="banner-title">{{ title }}</strong>
      <span v-if="description" class="banner-desc">{{ description }}</span>
      <slot />
    </div>

    <div v-if="actionText || dismissible || $slots.actions" class="banner-actions">
      <slot name="actions">
        <el-button
          v-if="actionText"
          :type="resolvedActionType"
          :link="actionLink"
          :plain="actionPlain"
          size="small"
          :loading="actionLoading"
          :disabled="actionLoading"
          @click="emit('action')"
        >
          {{ actionText }}
        </el-button>
      </slot>
      <el-button
        v-if="dismissible"
        text
        size="small"
        aria-label="关闭提示"
        @click="emit('dismiss')"
      >
        关闭
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  tone: {
    type: String,
    default: 'info',
    validator: (v) => ['info', 'success', 'warning', 'danger'].includes(v),
  },
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  actionText: { type: String, default: '' },
  actionType: { type: String, default: '' },
  actionLink: { type: Boolean, default: false },
  actionPlain: { type: Boolean, default: false },
  actionLoading: { type: Boolean, default: false },
  dismissible: { type: Boolean, default: false },
  compact: { type: Boolean, default: false },
})

const emit = defineEmits(['action', 'dismiss'])

const isAlert = computed(() => props.tone === 'danger' || props.tone === 'warning')
const resolvedActionType = computed(() => {
  if (props.actionType) return props.actionType
  if (props.actionLink) return 'primary'
  return props.tone === 'danger' ? 'primary' : 'default'
})
</script>

<style scoped>
.feedback-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-lg);
  padding: var(--space-md) var(--space-lg);
  border-radius: var(--card-radius);
  border: 1px solid var(--color-border);
  background: var(--color-background);
}

.feedback-banner.is-compact {
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-sm);
}

.feedback-banner.is-info {
  background: var(--color-primary-soft);
  border-color: var(--color-border);
}

.feedback-banner.is-success {
  background: var(--color-primary-soft);
  border-color: color-mix(in srgb, var(--color-success), white 60%);
}

.feedback-banner.is-warning {
  background: var(--color-accent-soft);
  border-color: color-mix(in srgb, var(--color-warning), white 65%);
}

.feedback-banner.is-danger {
  background: color-mix(in srgb, var(--color-danger), white 92%);
  border-color: color-mix(in srgb, var(--color-danger), white 65%);
}

.banner-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
}

.banner-title {
  font-size: var(--font-size-body);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.feedback-banner.is-danger .banner-title {
  color: var(--color-danger);
}

.feedback-banner.is-warning .banner-title {
  color: var(--color-warning);
}

.banner-desc {
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
  line-height: var(--line-height-body);
}

.banner-actions {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.banner-actions :deep(.el-button) {
  margin-left: 0;
}
</style>
