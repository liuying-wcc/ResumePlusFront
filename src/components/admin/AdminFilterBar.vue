<template>
  <el-form class="admin-filters" aria-label="列表搜索与筛选" @submit.prevent="emit('search')">
    <AppBox class="admin-filter admin-filter-search">
      <AppLabel :for="`${id}-keyword`">{{ searchLabel }}</AppLabel>
      <el-input
        :id="`${id}-keyword`"
        :model-value="modelValue.keyword"
        :placeholder="placeholder"
        :prefix-icon="Search"
        clearable
        @update:model-value="update('keyword', $event)"
        @clear="emit('search')"
      />
    </AppBox>
    <AppBox v-for="field in fields" :key="field.key" class="admin-filter">
      <AppLabel :for="`${id}-${field.key}`">{{ field.label }}</AppLabel>
      <el-select
        :id="`${id}-${field.key}`"
        :model-value="modelValue[field.key]"
        :empty-values="[null, undefined]"
        :aria-label="field.label"
        @update:model-value="select(field.key, $event)"
      >
        <el-option value="" :label="`全部${field.label}`" />
        <el-option
          v-for="option in field.options"
          :key="option.value"
          :label="option.label"
          :value="option.value"
        />
      </el-select>
    </AppBox>
    <AppBox class="admin-filter-actions">
      <el-button type="primary" native-type="submit" :icon="Search">搜索</el-button>
      <el-button :icon="RefreshLeft" @click="emit('reset')">重置</el-button>
    </AppBox>
  </el-form>
</template>
<script setup>
import { useId } from 'vue'
import { Search, RefreshLeft } from '@element-plus/icons-vue'
const props = defineProps({
  modelValue: { type: Object, required: true },
  fields: { type: Array, default: () => [] },
  searchLabel: { type: String, default: '关键词' },
  placeholder: { type: String, default: '输入关键词搜索' },
})
const emit = defineEmits(['update:modelValue', 'search', 'reset'])
const id = useId()
function update(key, value) {
  emit('update:modelValue', { ...props.modelValue, [key]: value })
}
function select(key, value) {
  update(key, value)
  emit('search')
}
</script>
