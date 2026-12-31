<template>
  <header class="module-form-header">
    <h3 class="module-form-title">{{ title }}</h3>
    <div class="module-form-actions">
      <el-button
        v-if="pickCategory"
        link
        type="primary"
        size="small"
        @click="emit('pick-material', pickCategory)"
      >
        从素材选取
      </el-button>
      <slot name="actions" />
    </div>
  </header>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  pickCategory: { type: String, default: '' },
})
const emit = defineEmits(['pick-material'])
</script>

<style scoped>
.module-form-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  padding-bottom: var(--space-md);
  margin-bottom: var(--space-lg);
  border-bottom: 1px solid var(--color-border);
}
.module-form-title {
  margin: 0;
  font-size: var(--font-size-card);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}
.module-form-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}
</style>
