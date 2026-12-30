<template>
  <section class="recent-record-card">
    <header class="card-header">
      <div class="card-title-group">
        <slot name="icon" />
        <h3 class="card-title">{{ title }}</h3>
      </div>
      <slot name="header-extra" />
    </header>

    <div class="card-body">
      <slot>
        <ul class="record-list">
          <li v-for="item in items" :key="item.id" class="record-item">
            <component
              :is="interactive ? 'button' : 'div'"
              :type="interactive ? 'button' : undefined"
              class="record-row"
              :class="{ 'is-interactive': interactive }"
              @click="interactive && emit('select', item)"
            >
              <slot name="item-prefix" :item="item" />
              <div class="record-main">
                <span class="record-title" :title="item.title">{{ item.title }}</span>
                <span v-if="item.subtitle" class="record-subtitle" :title="item.subtitle">
                  {{ item.subtitle }}
                </span>
              </div>
              <div v-if="$slots['item-extra'] || item.meta" class="record-extra">
                <slot name="item-extra" :item="item">
                  <span class="record-meta">{{ item.meta }}</span>
                </slot>
              </div>
            </component>
          </li>
        </ul>
      </slot>
    </div>
  </section>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  items: { type: Array, default: () => [] },
  interactive: { type: Boolean, default: false },
})

const emit = defineEmits(['select'])
</script>

<style scoped>
.recent-record-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: var(--card-radius);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  padding: var(--space-lg) var(--space-xl);
  border-bottom: 1px solid var(--color-border);
}

.card-title-group {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  min-width: 0;
  color: var(--color-text);
}

.card-title {
  font-size: var(--font-size-card);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.card-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: var(--space-sm) var(--space-xl) var(--space-lg);
}

.record-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.record-item + .record-item {
  border-top: 1px solid var(--color-border);
}

.record-row {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  width: 100%;
  padding: var(--space-md) var(--space-sm);
  margin-inline: calc(var(--space-sm) * -1);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: default;
  transition: background-color var(--duration-fast);
}

.record-row.is-interactive {
  cursor: pointer;
}

.record-row.is-interactive:hover {
  background: var(--color-row-hover);
}

.record-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.record-title {
  font-size: var(--font-size-body);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.record-subtitle {
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.record-extra {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  color: var(--color-text-muted);
}

.record-meta {
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
