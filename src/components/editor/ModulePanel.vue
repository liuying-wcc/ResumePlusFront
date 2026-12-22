<template>
  <div class="module-panel">
    <div class="panel-header">
      <h3 class="panel-title">简历内容</h3>
      <el-button :disabled="!store.hydrated || store.structuralBusy" @click="openAdd"
        >＋添加模块</el-button
      >
    </div>
    <el-tabs v-model="store.activeModule" tab-position="left" class="module-tabs">
      <el-tab-pane label="基本信息" name="basic">
        <el-checkbox v-if="store.modules[1]" v-model="store.modules[1].headerHidden">
          隐藏基本信息（分享、导出和新投递也将隐藏）
        </el-checkbox>
        <BasicInfoForm />
      </el-tab-pane>
      <el-tab-pane v-for="row in store.orderedContent" :key="row.id" :name="moduleTab(row)">
        <template #label
          ><el-text class="component-text module-label" :title="moduleTitle(row)">{{
            moduleTitle(row)
          }}</el-text></template
        >
        <CustomForm v-if="row.moduleType === 6" :module-id="row.id" />
        <template v-else>
          <component :is="forms[row.moduleType]" />
          <el-button type="danger" plain :disabled="store.structuralBusy" @click="removeModule(row)">删除模块</el-button>
        </template>
      </el-tab-pane>
    </el-tabs>
    <el-dialog
      v-model="addVisible"
      title="添加模块"
      width="min(440px, 94vw)"
      :close-on-click-modal="false"
      :close-on-press-escape="!store.structuralBusy"
      :show-close="!store.structuralBusy"
      @opened="nameInput?.focus()"
    >
      <el-form label-position="top" @submit.prevent="addModule">
        <el-form-item label="模块类型">
          <el-select v-model="moduleType">
            <el-option label="自定义模块" :value="6" />
            <el-option v-for="type in missing" :key="type" :label="moduleTitle({ moduleType: type })" :value="type" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="moduleType === 6" label="模块名称" :error="nameError">
          <el-input
            ref="nameInput"
            v-model="newTitle"
            placeholder="输入模块名称"
            @keyup.enter="addModule"
          />
        </el-form-item>
        <div v-if="moduleType === 6" class="name-suggestions">
          <el-button
            v-for="title in KW.customTitle"
            :key="title"
            size="small"
            @click="newTitle = title"
            >{{ title }}</el-button
          >
        </div>
      </el-form>
      <template #footer
        ><el-button :disabled="store.structuralBusy" @click="addVisible = false">取消</el-button
        ><el-button
          type="primary"
          :loading="store.structuralBusy"
          :disabled="!validName"
          @click="addModule"
          >创建</el-button
        ></template
      >
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { KEYWORD_LIB as KW } from '@/constants/keywords'
import { ElMessage, ElMessageBox } from 'element-plus'
import { moduleTab, moduleTitle } from '@/templates/content'
import { useEditorStore } from '@/stores/editor'
import HonorsForm from './forms/HonorsForm.vue'
import BasicInfoForm from './forms/BasicInfoForm.vue'
import WorkForm from './forms/WorkForm.vue'
import EducationForm from './forms/EducationForm.vue'
import ProjectForm from './forms/ProjectForm.vue'
import SkillForm from './forms/SkillForm.vue'
import CustomForm from './forms/CustomForm.vue'

const store = useEditorStore()
const forms = { 2: WorkForm, 3: EducationForm, 4: ProjectForm, 5: SkillForm, 8: HonorsForm }
const addVisible = ref(false),
  newTitle = ref(''),
  nameInput = ref(null)
const moduleType = ref(6)
const missing = computed(() => [2,3,4,5,8].filter(type => !store.modules[type]))
const validName = computed(() => moduleType.value !== 6 || newTitle.value.trim())
async function removeModule(row) {
  try {
    await ElMessageBox.confirm('确定删除「' + moduleTitle(row) + '」及其全部内容？', '删除模块', {
      type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消',
    })
    await store.removeModule(row.id)
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '删除失败')
  }
}
const nameError = computed(() => (newTitle.value && !validName.value ? '请输入模块名称' : ''))
function openAdd() {
  moduleType.value = 6
  newTitle.value = ''
  addVisible.value = true
}
async function addModule() {
  if (!validName.value || store.structuralBusy) return
  try {
    await store.addModule(newTitle.value, moduleType.value)
    addVisible.value = false
  } catch (error) {
    ElMessage.error(error.message || '创建失败')
  }
}
</script>

<style scoped>
.name-suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.name-suggestions :deep(.el-button) {
  margin: 0;
}
.module-label {
  display: block;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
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
  --module-nav-width: 104px;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.module-tabs :deep(.el-tabs__header.is-left) {
  box-sizing: border-box;
  width: var(--module-nav-width);
  flex: 0 0 var(--module-nav-width);
  height: 100%;
  align-self: stretch;
  margin-right: 0;
  padding: 0 4px;
}

.module-tabs :deep(.el-tabs__nav-wrap.is-left),
.module-tabs :deep(.el-tabs__nav-scroll) {
  height: 100%;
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
  box-sizing: border-box;
  width: 100%;
  justify-content: flex-start;
  padding: 0 8px;
  font-size: 14px;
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
  .module-tabs {
    --module-nav-width: 92px;
  }
  .module-tabs :deep(.el-tabs__header.is-left) {
    padding-left: 0;
  }

  .module-tabs :deep(.el-tabs__item.is-left) {
    padding-inline: 4px;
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
