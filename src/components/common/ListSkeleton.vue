<template>
  <div class="list-skeleton" :class="`is-${variant}`" aria-busy="true" :aria-label="label">
    <p v-if="showLabel && label" class="skeleton-label">{{ label }}</p>

    <div v-if="variant === 'card'" class="card-skeleton-grid">
      <el-skeleton v-for="idx in rows" :key="idx" animated class="card-skeleton-item">
        <template #template>
          <div class="card-sk-body">
            <el-skeleton-item variant="rect" style="width: 72px; height: 96px; border-radius: var(--radius-sm)" />
            <div class="card-sk-lines">
              <el-skeleton-item variant="text" style="width: 70%; height: 18px" />
              <el-skeleton-item variant="text" style="width: 48%; height: 14px" />
              <el-skeleton-item variant="text" style="width: 58%; height: 13px" />
            </div>
          </div>
        </template>
      </el-skeleton>
    </div>

    <div v-else class="row-skeleton-list">
      <el-skeleton v-for="idx in rows" :key="idx" animated>
        <template #template>
          <div class="row-sk-item">
            <el-skeleton-item variant="rect" style="width: 24px; height: 24px; border-radius: var(--radius-xs)" />
            <div class="row-sk-lines">
              <el-skeleton-item variant="text" :style="{ width: widths[(idx - 1) % widths.length], height: '15px' }" />
              <el-skeleton-item variant="text" style="width: 36%; height: 12px" />
            </div>
          </div>
        </template>
      </el-skeleton>
    </div>
  </div>
</template>

<script setup>
defineProps({
  rows: { type: Number, default: 3 },
  variant: {
    type: String,
    default: 'list',
    validator: (v) => ['list', 'card'].includes(v),
  },
  label: { type: String, default: '正在加载…' },
  showLabel: { type: Boolean, default: false },
})

const widths = ['62%', '54%', '46%']
</script>

<style scoped>
.list-skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-sm) 0;
}

.skeleton-label {
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
}

.row-skeleton-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.row-sk-item {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.row-sk-lines {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.card-skeleton-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: var(--space-lg);
}

.card-skeleton-item {
  padding: var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  background: var(--color-surface);
}

.card-sk-body {
  display: flex;
  gap: var(--space-md);
  align-items: flex-start;
}

.card-sk-lines {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}
</style>
