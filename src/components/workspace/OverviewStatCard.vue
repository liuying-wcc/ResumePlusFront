<template>
  <section class="overview-stat-card">
    <span class="stat-label">{{ label }}</span>
    <span class="stat-value">
      <strong class="stat-count">{{ count }}</strong>
      <span v-if="unit" class="stat-unit">{{ unit }}</span>
    </span>
  </section>
</template>

<script setup>
defineProps({
  label: { type: String, required: true },
  count: { type: [Number, String], required: true },
  unit: { type: String, default: '' },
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

.stat-label {
  font-size: var(--font-size-card);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.stat-value {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-xs);
  color: var(--color-primary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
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
</style>
