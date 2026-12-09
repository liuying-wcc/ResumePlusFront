<template>
  <el-form label-position="top" class="module-form">
    <el-form-item label="简历照片（可选）"><ResumePhotoUpload v-model="m.photoUrl" :resume-id="store.resumeId" /></el-form-item>
    <el-form-item label="简历语言"><el-select v-model="store.meta.language"><el-option label="中文" value="zh-CN" /><el-option label="English" value="en-US" /></el-select></el-form-item>
    <AppBox class="form-grid">
      <el-form-item label="姓名">
        <el-input v-model="m.name" autocomplete="name" placeholder="姓名" />
      </el-form-item>
      <el-form-item label="电话">
        <el-input v-model="m.phone" type="tel" autocomplete="tel" placeholder="电话" />
      </el-form-item>
      <el-form-item label="邮箱">
        <el-input v-model="m.email" type="email" autocomplete="email" placeholder="邮箱" />
      </el-form-item>
      <el-form-item label="现居城市">
        <el-input v-model="m.location" placeholder="现居城市" />
      </el-form-item>
    </AppBox>

    <el-divider content-position="center">求职意向</el-divider>

    <AppBox class="form-grid">
      <el-form-item label="当前状态">
        <el-select v-model="intent.status" clearable filterable placeholder="选择当前状态" aria-label="当前状态"><el-option v-for="status in statusOptions" :key="status" :label="status" :value="status" /></el-select>
      </el-form-item>
      <el-form-item label="意向城市">
        <el-input v-model="intent.city" placeholder="意向城市" />
      </el-form-item>
      <el-form-item label="期望岗位">
        <el-input v-model="intent.position" placeholder="期望岗位" />
      </el-form-item>
      <el-form-item label="期望薪资">
        <el-input v-model="intent.salary" placeholder="15k-25k / 面议" />
      </el-form-item>
    </AppBox>
  </el-form>
</template>

<script setup>
import ResumePhotoUpload from '@/components/resume/ResumePhotoUpload.vue'
import { computed } from 'vue'
import { useEditorStore } from '@/stores/editor'

const store = useEditorStore()

const m = computed(() => store.modules['1'] || {})
const intent = computed(() => m.value.intent || {})
const statusOptions = [
  '在职', '离职', '应届生', '在职，正在找工作', '待业', '在读',
  '应届毕业生', '离职，随时到岗', '在校生', '随时到岗',
  '正在找工作', '求职中', '实习中', '在职，考虑机会', '在职，月内到岗',
]

</script>

<style scoped>
.module-form {
  padding-top: 4px;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 16px;
}
.form-grid :deep(.el-form-item) {
  min-width: 0;
  margin-bottom: 18px;
}
.form-grid :deep(.el-input) {
  width: 100%;
}
@container resume-form (max-width: 440px) {
  .form-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
