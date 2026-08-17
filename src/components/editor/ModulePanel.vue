<template>
  <div class="module-panel">
    <div class="panel-header">
      <h3 class="panel-title">简历内容</h3>
      <span class="panel-hint">编辑后自动保存</span>
    </div>

    <el-tabs v-model="activeTab" tab-position="left" class="module-tabs">
      <el-tab-pane label="基本信息" name="basic">
        <BasicInfoForm />
      </el-tab-pane>
      <el-tab-pane label="工作经历" name="work">
        <WorkForm />
      </el-tab-pane>
      <el-tab-pane label="教育经历" name="edu">
        <EducationForm />
      </el-tab-pane>
      <el-tab-pane label="项目经历" name="project">
        <ProjectForm />
      </el-tab-pane>
      <el-tab-pane label="专业技能" name="skill">
        <SkillForm />
      </el-tab-pane>
      <el-tab-pane label="自定义区块" name="custom">
        <CustomForm />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import BasicInfoForm from './forms/BasicInfoForm.vue'
import WorkForm from './forms/WorkForm.vue'
import EducationForm from './forms/EducationForm.vue'
import ProjectForm from './forms/ProjectForm.vue'
import SkillForm from './forms/SkillForm.vue'
import CustomForm from './forms/CustomForm.vue'

const activeTab = ref('basic')
</script>

<style scoped>
.module-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px 0;
}

.panel-title {
  margin: 0;
  font-size: 16px;
  color: #303133;
}

.panel-hint {
  font-size: 12px;
  color: #c0c4cc;
}

.module-tabs {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.module-tabs :deep(.el-tabs__content) {
  overflow-y: auto;
  padding: 8px 16px 24px;
}
</style>
