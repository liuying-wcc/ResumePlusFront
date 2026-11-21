<template>
  <div class="module-panel">
    <div class="panel-header">
      <h3 class="panel-title">简历内容</h3>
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
      <el-tab-pane label="自定义模块" name="custom">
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
  container-name: resume-form;
  container-type: inline-size;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px 12px;
}

.panel-title {
  margin: 0;
  font-size: 16px;
  color: var(--color-text);
}

.module-tabs {
  --el-tabs-header-height: 52px;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.module-tabs :deep(.el-tabs__header.is-left) {
  flex: 0 0 144px;
  height: auto;
  align-self: flex-start;
  margin-right: 0;
  padding: 0 8px 0 12px;
}

.module-tabs :deep(.el-tabs__nav-wrap.is-left),
.module-tabs :deep(.el-tabs__nav-scroll) {
  height: auto;
}

.module-tabs :deep(.el-tabs__nav-wrap.is-left) {
  flex: none;
  margin-right: 0;
}

.module-tabs :deep(.el-tabs__nav-wrap::after) {
  display: none;
}

.module-tabs :deep(.el-tabs__nav.is-left) {
  width: 100%;
  isolation: isolate;
}

/* 复用标签组件的位置计算，让同一块高亮背景平滑跟随当前标签。 */
.module-tabs :deep(.el-tabs__active-bar.is-left) {
  left: 0;
  right: auto;
  width: 100%;
  z-index: -1;
  border-radius: var(--radius-sm);
  background: var(--color-primary-soft);
  box-shadow: inset 3px 0 var(--color-primary);
  pointer-events: none;
  transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
}

.module-tabs :deep(.el-tabs__content) {
  min-width: 0;
  border-left: 1px solid var(--color-border);
  overflow-x: hidden;
  overflow-y: auto;
  padding: 0 16px 24px;
  scrollbar-width: none;
}

.module-tabs :deep(.el-tabs__content::-webkit-scrollbar) {
  display: none;
}

.module-tabs :deep(.el-tabs__item.is-left) {
  justify-content: flex-start;
  padding: 0 16px;
  font-size: 16px;
  color: var(--color-text-secondary);
  border-radius: var(--radius-sm);
  transition: color var(--duration-fast);
}

.module-tabs :deep(.el-tabs__item.is-left:hover),
.module-tabs :deep(.el-tabs__item.is-left.is-active) {
  color: var(--color-primary);
}

.module-tabs :deep(.el-tabs__item.is-left.is-active) {
  font-weight: 700;
}

.module-tabs :deep(.el-tab-pane) {
  min-width: 0;
}

@media (max-width: 640px) {
  .module-tabs :deep(.el-tabs__header.is-left) {
    flex-basis: 124px;
    padding-left: 8px;
  }

  .module-tabs :deep(.el-tabs__item.is-left) {
    padding-inline: 10px;
  }

  .module-tabs :deep(.el-tabs__content) {
    padding-inline: 8px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .module-tabs :deep(.el-tabs__active-bar.is-left),
  .module-tabs :deep(.el-tabs__item.is-left) {
    transition: none;
  }
}
</style>
