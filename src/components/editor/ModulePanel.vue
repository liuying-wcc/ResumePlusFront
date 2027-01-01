<template>
  <div class="module-panel">
    <div class="module-body">
      <nav class="module-nav" aria-label="简历模块导航">
        <span class="nav-section-label">简历模块</span>

        <div class="nav-items">
          <button
            type="button"
            class="module-nav-item"
            :class="{ active: store.activeModule === 'basic' }"
            :aria-current="store.activeModule === 'basic' ? 'page' : undefined"
            @click="store.activeModule = 'basic'"
          >
            <span class="module-label">基本信息</span>
          </button>

          <button
            v-for="row in store.orderedContent"
            :key="row.id"
            type="button"
            class="module-nav-item"
            :class="{ active: store.activeModule === moduleTab(row) }"
            :aria-current="store.activeModule === moduleTab(row) ? 'page' : undefined"
            :title="moduleTitle(row)"
            @click="store.activeModule = moduleTab(row)"
          >
            <span class="module-label">{{ moduleTitle(row) }}</span>
          </button>
        </div>

        <el-button
          class="add-module-btn"
          size="small"
          :disabled="!store.hydrated || store.structuralBusy"
          @click="openAdd"
        >
          ＋ 添加模块
        </el-button>
      </nav>

      <div class="module-content">
        <Transition name="panel-fade" mode="out-in">
          <div v-if="store.activeModule === 'basic'" key="basic" class="module-pane">
            <BasicInfoForm />
          </div>

          <div
            v-else-if="activeRow"
            :key="activeRow.id"
            class="module-pane"
          >
            <CustomForm
              v-if="activeRow.moduleType === MODULE_TYPE.CUSTOM"
              :module-id="activeRow.id"
            />
            <component
              :is="forms[activeRow.moduleType]"
              v-else
              @pick-material="emit('pick-material', $event)"
            />
          </div>
        </Transition>
      </div>
    </div>

    <el-dialog
      v-model="addVisible"
      title="添加模块"
      width="min(440px, 94vw)"
      align-center
      :close-on-click-modal="false"
      :close-on-press-escape="!store.structuralBusy"
      :show-close="!store.structuralBusy"
      @opened="nameInput?.focus()"
    >
      <el-form label-position="top" @submit.prevent="addModule">
        <el-form-item v-if="missing.length" label="模块类型">
          <el-select v-model="moduleType" style="width: 100%">
            <el-option label="自定义模块" :value="MODULE_TYPE.CUSTOM" />
            <el-option
              v-for="type in missing"
              :key="type"
              :label="moduleTitle({ moduleType: type })"
              :value="type"
            />
          </el-select>
        </el-form-item>
        <el-form-item v-if="moduleType === MODULE_TYPE.CUSTOM" label="模块名称" :error="nameError">
          <el-input
            ref="nameInput"
            v-model="newTitle"
            placeholder="输入模块名称"
            @keyup.enter="handleNameEnter"
          />
        </el-form-item>
        <div v-if="moduleType === MODULE_TYPE.CUSTOM" class="name-suggestions">
          <el-button
            v-for="title in KW.customTitle"
            :key="title"
            size="small"
            @click="newTitle = title"
          >
            {{ title }}
          </el-button>
        </div>
      </el-form>
      <template #footer>
        <el-button :disabled="store.structuralBusy" @click="addVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="store.structuralBusy"
          :disabled="!validName"
          @click="addModule"
        >
          创建
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { KEYWORD_LIB as KW } from '@/constants/keywords'
import { MODULE_TYPE, STANDARD_MODULE_ORDER } from '@/models/resume'
import { moduleTab, moduleTitle } from '@/templates/content'
import { useEditorStore } from '@/stores/editor'
import BasicInfoForm from './forms/BasicInfoForm.vue'
import SummaryForm from './forms/SummaryForm.vue'
import EducationForm from './forms/EducationForm.vue'
import WorkForm from './forms/WorkForm.vue'
import InternForm from './forms/InternForm.vue'
import ProjectForm from './forms/ProjectForm.vue'
import OpensourceForm from './forms/OpensourceForm.vue'
import SkillForm from './forms/SkillForm.vue'
import HonorsForm from './forms/HonorsForm.vue'
import CustomForm from './forms/CustomForm.vue'

const emit = defineEmits(['pick-material'])

const store = useEditorStore()
const forms = {
  [MODULE_TYPE.SUMMARY]: SummaryForm,
  [MODULE_TYPE.EDUCATION]: EducationForm,
  [MODULE_TYPE.WORK]: WorkForm,
  [MODULE_TYPE.INTERN]: InternForm,
  [MODULE_TYPE.PROJECT]: ProjectForm,
  [MODULE_TYPE.OPENSOURCE]: OpensourceForm,
  [MODULE_TYPE.SKILL]: SkillForm,
  [MODULE_TYPE.HONORS]: HonorsForm,
}

const standardTypes = STANDARD_MODULE_ORDER.filter((t) => t !== MODULE_TYPE.CUSTOM)

const addVisible = ref(false)
const newTitle = ref('')
const nameInput = ref(null)
const moduleType = ref(MODULE_TYPE.CUSTOM)

const activeRow = computed(
  () => store.orderedContent.find((row) => moduleTab(row) === store.activeModule) || null,
)
const missing = computed(() => standardTypes.filter((type) => !store.modules[type]))
const validName = computed(() => moduleType.value !== MODULE_TYPE.CUSTOM || newTitle.value.trim())
const nameError = computed(() => (newTitle.value && !validName.value ? '请输入模块名称' : ''))

function openAdd() {
  moduleType.value = MODULE_TYPE.CUSTOM
  newTitle.value = ''
  addVisible.value = true
}

function handleNameEnter(event) {
  if (event?.isComposing) return
  void addModule()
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
  gap: var(--space-sm);
}
.name-suggestions :deep(.el-button) {
  margin: 0;
}

.module-panel {
  container-name: resume-form;
  container-type: inline-size;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.module-body {
  flex: 1;
  min-height: 0;
  display: flex;
  overflow: hidden;
}

.module-nav {
  width: 142px;
  flex: 0 0 142px;
  padding: var(--space-md) var(--space-sm) var(--space-md) var(--space-md);
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  min-height: 0;
}

.nav-section-label {
  padding: 0 var(--space-sm) var(--space-xs);
  font-size: var(--font-size-caption);
  font-weight: 600;
  color: var(--color-text-muted);
}

.nav-items {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  overflow-y: auto;
}

.module-nav-item {
  width: 100%;
  height: 38px;
  padding: 0 var(--space-md);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-secondary);
  font-size: var(--font-size-description);
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  display: flex;
  align-items: center;
  flex-shrink: 0;
  transition:
    background-color var(--duration-fast),
    color var(--duration-fast);
}

.module-nav-item:hover {
  background: var(--color-background);
  color: var(--color-text);
}

.module-nav-item.active {
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-weight: 600;
}

.module-label {
  display: block;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.add-module-btn {
  width: 100%;
  margin-top: auto;
  flex-shrink: 0;
  color: var(--color-primary);
  background: var(--color-primary-soft);
  border: 1px dashed var(--color-primary);
  font-weight: 600;
}

.add-module-btn:hover:not(:disabled),
.add-module-btn:focus-visible:not(:disabled) {
  color: var(--color-surface);
  background: var(--color-primary);
  border-style: solid;
  border-color: var(--color-primary);
}

.module-content {
  flex: 1;
  min-width: 0;
  border-left: 1px solid var(--color-border);
  overflow-x: hidden;
  overflow-y: auto;
  padding: var(--space-md) var(--space-lg) var(--space-xl);
}

.module-pane {
  min-width: 0;
}

@media (max-width: 720px) {
  .module-nav {
    width: 112px;
    flex-basis: 112px;
    padding-inline: var(--space-xs);
  }

  .module-content {
    padding-inline: var(--space-sm);
  }
}
</style>
