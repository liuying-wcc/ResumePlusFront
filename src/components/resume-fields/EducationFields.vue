<template>
  <div class="shared-fields">
    <div class="field-grid-2">
      <el-form-item label="学校" prop="school">
        <el-input :model-value="item.school" placeholder="例如：南城大学" clearable @update:model-value="patch('school', $event)" />
      </el-form-item>
      <el-form-item label="专业" prop="major">
        <el-input :model-value="item.major" placeholder="例如：计算机科学与技术" clearable @update:model-value="patch('major', $event)" />
      </el-form-item>
    </div>

    <div class="field-grid-2">
      <el-form-item label="学历" prop="degree">
        <el-select
          :model-value="item.degree"
          placeholder="选择或输入学历"
          filterable
          allow-create
          default-first-option
          clearable
          style="width: 100%"
          @update:model-value="patch('degree', $event || '')"
        >
          <el-option v-for="opt in degreeOptions" :key="opt.code || opt.label" :label="opt.label" :value="opt.label" />
        </el-select>
      </el-form-item>
      <el-form-item label="学习形式" prop="studyType">
        <el-select
          :model-value="item.studyType"
          placeholder="选择或输入学习形式"
          filterable
          allow-create
          default-first-option
          clearable
          style="width: 100%"
          @update:model-value="patch('studyType', $event || '')"
        >
          <el-option v-for="opt in studyTypeOptions" :key="opt.code || opt.label" :label="opt.label" :value="opt.label" />
        </el-select>
      </el-form-item>
    </div>

    <div class="field-grid-2">
      <el-form-item label="入学年月" prop="startDate">
        <el-date-picker
          :model-value="item.startDate"
          type="month"
          value-format="YYYY.MM"
          format="YYYY.MM"
          placeholder="2020.09"
          style="width: 100%"
          @update:model-value="patch('startDate', $event || '')"
        />
      </el-form-item>
      <el-form-item prop="endDate">
        <template #label>
          <span class="label-with-check">
            <span>毕业年月</span>
            <el-checkbox :model-value="item.expectedGraduation" @update:model-value="patch('expectedGraduation', Boolean($event))">
              预计毕业
            </el-checkbox>
          </span>
        </template>
        <el-date-picker
          :model-value="item.endDate"
          type="month"
          value-format="YYYY.MM"
          format="YYYY.MM"
          placeholder="2024.06"
          style="width: 100%"
          @update:model-value="patch('endDate', $event || '')"
        />
      </el-form-item>
    </div>

    <div class="field-grid-2">
      <el-form-item label="GPA（选填）" prop="gpa">
        <el-input :model-value="item.gpa" placeholder="例如：3.7 / 4.0" clearable @update:model-value="patch('gpa', $event)" />
      </el-form-item>
      <el-form-item label="专业排名（选填）" prop="rank">
        <el-input :model-value="item.rank" placeholder="例如：前 10%" clearable @update:model-value="patch('rank', $event)" />
      </el-form-item>
    </div>

    <el-form-item label="主修课程（选填）" prop="courses">
      <el-input
        :model-value="item.courses"
        type="textarea"
        :autosize="{ minRows: 2, maxRows: 5 }"
        resize="none"
        placeholder="例如：数据结构、计算机网络、操作系统"
        @update:model-value="patch('courses', $event)"
      />
    </el-form-item>
  </div>
</template>

<script setup>
defineProps({
  item: { type: Object, required: true },
  degreeOptions: { type: Array, default: () => [] },
  studyTypeOptions: { type: Array, default: () => [] },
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
.label-with-check {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}
.label-with-check :deep(.el-checkbox) {
  height: auto;
  font-weight: 400;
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
