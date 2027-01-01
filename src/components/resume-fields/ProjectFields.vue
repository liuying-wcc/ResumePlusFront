<template>
  <div class="shared-fields">
    <div class="field-grid-2">
      <el-form-item label="项目名称" prop="name">
        <el-input :model-value="item.name" placeholder="例如：交易服务平台" clearable @update:model-value="patch('name', $event)" />
      </el-form-item>
      <el-form-item label="担任角色（选填）" prop="role">
        <el-input :model-value="item.role" placeholder="例如：后端开发" clearable @update:model-value="patch('role', $event)" />
      </el-form-item>
    </div>

    <div class="field-grid-2">
      <el-form-item label="起止年月">
        <div class="month-range-row">
          <el-date-picker
            :model-value="item.startDate"
            type="month"
            value-format="YYYY.MM"
            format="YYYY.MM"
            placeholder="开始"
            class="month-field"
            @update:model-value="patch('startDate', $event || '')"
          />
          <span class="range-sep">—</span>
          <el-date-picker
            :model-value="item.endDate"
            type="month"
            value-format="YYYY.MM"
            format="YYYY.MM"
            placeholder="结束"
            class="month-field"
            :disabled="item.isCurrent"
            @update:model-value="patch('endDate', $event || '')"
          />
          <el-checkbox :model-value="item.isCurrent" @update:model-value="handleCurrentToggle">至今</el-checkbox>
        </div>
      </el-form-item>

      <el-form-item label="项目链接（选填）" prop="link">
        <el-input :model-value="item.link" placeholder="https://example.com/project" clearable @update:model-value="patch('link', $event)" />
      </el-form-item>
    </div>

    <div class="inline-row">
      <span class="inline-row-label">技术栈</span>
      <TechStackInput :model-value="item.techStack" @update:model-value="patch('techStack', $event)" />
    </div>

    <el-form-item label="项目描述" prop="description">
      <el-input
        :model-value="item.description"
        type="textarea"
        :autosize="{ minRows: 2, maxRows: 6 }"
        resize="none"
        placeholder="简述项目背景、核心目标与你的整体职责"
        @update:model-value="patch('description', $event)"
      />
    </el-form-item>

    <BulletRichList
      :model-value="item.highlights"
      title="项目亮点"
      placeholder="每条亮点记录一项核心技术难点、方案与量化收益…"
      @update:model-value="patch('highlights', $event)"
    />
  </div>
</template>

<script setup>
import TechStackInput from '@/components/profile/TechStackInput.vue'
import BulletRichList from '@/components/profile/BulletRichList.vue'

defineProps({
  item: { type: Object, required: true },
})
const emit = defineEmits(['patch'])
const patch = (key, value) => emit('patch', { [key]: value })

function handleCurrentToggle(val) {
  const checked = Boolean(val)
  emit('patch', checked ? { isCurrent: true, endDate: '' } : { isCurrent: false })
}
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
.month-range-row {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  width: 100%;
  min-width: 0;
}
.month-field {
  flex: 1;
  min-width: 0;
}
.month-field :deep(.el-input) {
  width: 100%;
}
.range-sep {
  color: var(--color-text-muted);
  flex-shrink: 0;
}
.inline-row {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}
.inline-row-label {
  font-size: var(--font-size-description);
  color: var(--color-text);
  font-weight: 500;
}
@container resume-form (max-width: 520px) {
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
