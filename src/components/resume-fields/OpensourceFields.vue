<template>
  <div class="shared-fields">
    <div class="field-grid-2">
      <el-form-item label="项目名称" prop="projectName">
        <el-input :model-value="item.projectName" placeholder="例如：示例开源项目" clearable @update:model-value="patch('projectName', $event)" />
      </el-form-item>
      <el-form-item label="贡献时间（选填）" prop="date">
        <el-date-picker
          :model-value="item.date"
          type="month"
          value-format="YYYY.MM"
          format="YYYY.MM"
          placeholder="2025.03"
          style="width: 100%"
          @update:model-value="patch('date', $event || '')"
        />
      </el-form-item>
    </div>

    <div class="field-grid-2">
      <el-form-item label="项目链接（选填）" prop="projectUrl">
        <el-input :model-value="item.projectUrl" placeholder="https://github.com/..." clearable @update:model-value="patch('projectUrl', $event)" />
      </el-form-item>
      <el-form-item label="贡献链接（选填）" prop="contributionUrl">
        <el-input :model-value="item.contributionUrl" placeholder="https://github.com/.../pull/42" clearable @update:model-value="patch('contributionUrl', $event)" />
      </el-form-item>
    </div>

    <el-form-item label="贡献描述" prop="description">
      <CompactRichInput
        :model-value="item.description"
        show-link
        placeholder="描述你在该项目中的具体贡献、修复的问题或新增特性…"
        @update:model-value="patch('description', $event)"
      />
    </el-form-item>
  </div>
</template>

<script setup>
import CompactRichInput from '@/components/common/CompactRichInput.vue'

defineProps({
  item: { type: Object, required: true },
})
const emit = defineEmits(['patch'])
const patch = (key, value) => emit('patch', { [key]: value })
</script>

<style scoped>
.shared-fields {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}
.shared-fields :deep(.el-form-item) {
  margin-bottom: 0;
  min-width: 0;
}
.field-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-md);
}
@container resume-form (max-width: 460px) {
  .field-grid-2 {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 720px) {
  .field-grid-2 {
    grid-template-columns: 1fr;
  }
}
</style>
