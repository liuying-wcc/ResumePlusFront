<template>
  <section class="overview-stat-card" :class="[`is-${tone}`, { 'is-stacked': stacked }]">
    <span class="stat-label">{{ label }}</span>
    <div v-if="$slots.default" class="stat-custom">
      <slot />
    </div>
    <span v-else class="stat-value">
      <strong class="stat-count">{{ count }}</strong>
      <span v-if="unit" class="stat-unit">{{ unit }}</span>
    </span>
    <p v-if="caption" class="stat-caption">{{ caption }}</p>
  </section>
</template>

<script setup>
defineProps({
  label: { type: String, required: true },
  count: { type: [Number, String], default: '' },
  unit: { type: String, default: '' },
  caption: { type: String, default: '' },
  stacked: { type: Boolean, default: false },
  tone: {
    type: String,
    default: 'default',
    validator: (v) => ['default', 'soft'].includes(v),
  },
})
</script>

<style scoped>
.overview-stat-card {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-md);
  padding: var(--space-xl);
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: var(--card-radius);
  box-shadow: var(--shadow-card);
  cursor: default;
}

.overview-stat-card.is-stacked {
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-md);
  padding: var(--space-lg) var(--space-xl);
  box-shadow: none;
}

.overview-stat-card.is-soft {
  background: var(--color-primary-soft);
  border-color: transparent;
}

.stat-label {
  font-size: var(--font-size-card);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.overview-stat-card.is-stacked .stat-label {
  font-size: var(--font-size-caption);
  font-weight: 500;
  color: var(--color-text-secondary);
}

.overview-stat-card.is-soft .stat-label {
  color: var(--color-primary-hover);
  font-weight: 600;
}

.stat-value {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-xs);
  color: var(--color-primary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.overview-stat-card.is-stacked .stat-value {
  color: var(--color-text);
}

.stat-count {
  font-size: var(--font-size-page);
  font-weight: 700;
  line-height: var(--line-height-heading);
}

.stat-unit {
  font-size: var(--font-size-body);
  font-weight: 600;
}

.stat-custom {
  width: 100%;
  min-width: 0;
  font-variant-numeric: tabular-nums;
}

.stat-caption {
  margin: 0;
  font-size: var(--font-size-micro);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}
</style>
