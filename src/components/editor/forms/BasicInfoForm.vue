<template>
  <div class="basic-form-wrap">
    <ModuleFormHeader title="基本信息">
      <template #actions>
        <el-checkbox v-if="basicRow" v-model="basicRow.headerHidden" class="hide-check">
          隐藏页首信息
        </el-checkbox>
      </template>
    </ModuleFormHeader>

    <el-form v-if="basicRow" label-position="top" class="basic-form" @submit.prevent>
      <div class="basic-top-card">
        <el-form-item label="简历照片（可选）" class="photo-col">
          <ResumePhotoUpload v-model="basicRow.photoUrl" :resume-id="store.resumeId" />
        </el-form-item>
        <el-form-item label="简历语言" class="lang-col">
          <el-select v-model="store.meta.language" style="width: 100%">
            <el-option label="中文" value="zh-CN" />
            <el-option label="English" value="en-US" />
          </el-select>
        </el-form-item>
      </div>

      <div class="form-grid">
        <el-form-item label="姓名">
          <el-input v-model="basicRow.name" autocomplete="name" placeholder="请输入姓名" clearable />
        </el-form-item>
        <el-form-item label="现居城市">
          <el-input v-model="basicRow.city" placeholder="例如：杭州" clearable />
        </el-form-item>
        <el-form-item label="手机号码">
          <el-input v-model="basicRow.phone" type="tel" autocomplete="tel" placeholder="请输入手机号码" clearable />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="basicRow.email" type="email" autocomplete="email" placeholder="例如：lin@example.com" clearable />
        </el-form-item>
      </div>

      <section class="intent-section" aria-label="求职意向">
        <h4 class="sub-section-title">求职意向（仅用于当前正式稿）</h4>
        <div class="form-grid">
          <el-form-item label="当前状态">
            <el-select
              :model-value="intent.status"
              clearable
              filterable
              allow-create
              default-first-option
              placeholder="选择或输入当前状态"
              aria-label="当前状态"
              style="width: 100%"
              @update:model-value="setIntentField('status', $event)"
            >
              <el-option v-for="status in statusOptions" :key="status" :label="status" :value="status" />
            </el-select>
          </el-form-item>
          <el-form-item label="意向城市">
            <el-input
              :model-value="intent.city"
              placeholder="例如：杭州 / 上海"
              clearable
              @update:model-value="setIntentField('city', $event)"
            />
          </el-form-item>
          <el-form-item label="期望岗位">
            <el-input
              :model-value="intent.position"
              placeholder="例如：Java 后端开发工程师"
              clearable
              @update:model-value="setIntentField('position', $event)"
            />
          </el-form-item>
          <el-form-item label="期望薪资">
            <el-input
              :model-value="intent.salary"
              placeholder="例如：18k–25k / 面议"
              clearable
              @update:model-value="setIntentField('salary', $event)"
            />
          </el-form-item>
        </div>
      </section>
    </el-form>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import ResumePhotoUpload from '@/components/resume/ResumePhotoUpload.vue'
import ModuleFormHeader from './ModuleFormHeader.vue'
import { useEditorStore } from '@/stores/editor'
import { MODULE_TYPE } from '@/models/resume'
import { KEYWORD_LIB } from '@/constants/keywords'

const store = useEditorStore()
const basicRow = computed(() => store.modules[MODULE_TYPE.BASIC] || null)
const intent = computed(() => basicRow.value?.intent || {})
const statusOptions = KEYWORD_LIB.jobStatus

function setIntentField(field, value) {
  if (!basicRow.value) return
  if (!basicRow.value.intent || typeof basicRow.value.intent !== 'object') {
    basicRow.value.intent = { status: '', city: '', position: '', salary: '' }
  }
  basicRow.value.intent[field] = value || ''
}
</script>

<style scoped>
.basic-form-wrap {
  display: flex;
  flex-direction: column;
}
.hide-check {
  height: auto;
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}
.basic-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}
.basic-form :deep(.el-form-item) {
  margin-bottom: 0;
  min-width: 0;
}
.basic-top-card {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(130px, 0.65fr);
  gap: var(--space-md);
  padding: var(--space-md) var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-background);
  align-items: start;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-md);
}
.intent-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding-top: var(--space-lg);
  border-top: 1px solid var(--color-border);
}
.sub-section-title {
  margin: 0;
  font-size: var(--font-size-description);
  font-weight: 600;
  color: var(--color-text-secondary);
}
@container resume-form (max-width: 480px) {
  .basic-top-card,
  .form-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 720px) {
  .basic-top-card,
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
