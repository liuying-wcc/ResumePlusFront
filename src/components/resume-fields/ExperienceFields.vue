<template>
  <div class="shared-fields">
    <div class="field-grid-2">
      <el-form-item label="公司名称" prop="company">
        <el-input :model-value="item.company" placeholder="例如：云桥科技" clearable @update:model-value="patch('company', $event)" />
      </el-form-item>
      <el-form-item label="职位" prop="role">
        <el-input
          :model-value="item.role"
          :placeholder="isIntern ? '例如：后端开发实习生' : '例如：后端开发'"
          clearable
          @update:model-value="patch('role', $event)"
        />
      </el-form-item>
    </div>

    <div class="field-grid-2">
      <el-form-item label="部门（选填）" prop="department">
        <el-input :model-value="item.department" placeholder="例如：平台研发部" clearable @update:model-value="patch('department', $event)" />
      </el-form-item>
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
    </div>

    <div class="inline-row">
      <span class="inline-row-label">技术栈</span>
      <TechStackInput :model-value="item.techStack" @update:model-value="patch('techStack', $event)" />
    </div>

    <BulletRichList
      :model-value="item.bullets"
      title="职责与成果"
      placeholder="描述具体做法和量化成果…"
      @update:model-value="patch('bullets', $event)"
    />
  </div>
</template>

<script setup>
import TechStackInput from '@/components/profile/TechStackInput.vue'
import BulletRichList from '@/components/profile/BulletRichList.vue'

defineProps({
  item: { type: Object, required: true },
  isIntern: { type: Boolean, default: false },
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
