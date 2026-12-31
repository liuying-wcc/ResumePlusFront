<template>
  <el-select
    v-if="models.length > 1"
    class="models"
    :disabled="loading || disconnected"
    aria-label="选择下一条消息的模型"
    :model-value="modelValue"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <el-option
      v-for="item in models"
      :key="item.modelCode"
      :value="item.modelCode"
      :label="item.modelName"
    />
  </el-select>
  <span v-else class="single">
    <i aria-hidden="true" :class="{ available: models.length }" />
    {{
      models[0]?.modelName || (loading ? '正在加载模型…' : failed ? '模型加载失败' : '暂无可用模型')
    }}
  </span>
</template>

<script setup>
defineProps({
  modelValue: String,
  models: { type: Array, required: true },
  loading: Boolean,
  failed: Boolean,
  disconnected: Boolean,
})
defineEmits(['update:modelValue'])
</script>

<style scoped>
.models {
  width: 148px;
  flex-shrink: 0;
}
.models :deep(.el-select__wrapper) {
  min-height: var(--control-height-sm);
  border-radius: var(--button-radius);
  background: transparent;
  box-shadow: none;
  font-size: var(--font-size-caption);
  font-weight: 600;
  color: var(--color-text);
  padding-inline: var(--space-sm);
}
.models :deep(.el-select__wrapper:hover) {
  background: var(--color-background);
}
.single {
  display: inline-flex;
  gap: var(--space-xs);
  align-items: center;
  font-size: var(--font-size-caption);
  font-weight: 600;
  color: var(--color-text);
}
i {
  width: 7px;
  height: 7px;
  background: var(--color-border-strong);
  border-radius: 50%;
}
.available {
  background: var(--color-success);
}
</style>
