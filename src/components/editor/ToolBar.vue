<template>
  <AppBox class="toolbar">
    <AppBox class="toolbar-left">
      <el-button text :icon="ArrowLeft" @click="goBack">返回</el-button>
      <AppBox class="title-wrap" :inert="readOnly">
        <AppBox class="title-field">
          <el-text class="component-text title-measure" aria-hidden="true">{{ store.meta.title || '简历名称' }}</el-text>
          <el-input
            ref="titleInput"
            v-model="store.meta.title"
            class="title-input"
            placeholder="简历名称"
            maxlength="100"
            :aria-invalid="Boolean(store.titleError)"
            :aria-describedby="store.titleError ? 'resume-title-error' : undefined"
            @blur="saveTitle"
            @keyup.enter="titleInput?.blur()"
          />
        </AppBox>
        <el-button
          class="edit-title-btn"
          text
          :icon="EditPen"
          aria-label="修改简历名称"
          title="修改简历名称"
          @click="editTitle"
        />
        <el-text v-if="store.titleError" id="resume-title-error" class="component-text title-error">{{
          store.titleError
        }}</el-text>
      </AppBox>
      <el-text
        class="save-status"
        :class="savePhase"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <el-icon v-if="savePhase === 'saving' || savePhase === 'loading'" class="is-loading"
          ><Loading
        /></el-icon>
        <el-icon v-else-if="savePhase === 'saved'"><CircleCheck /></el-icon>
        <el-icon v-else-if="savePhase === 'error'"><WarningFilled /></el-icon>
        <el-icon v-else><Clock /></el-icon>
        <el-text class="component-text">{{ saveStatusText }}</el-text>
      </el-text>
      <el-button v-if="store.saveError && !readOnly" text type="danger" @click="store.flushPendingSaves()"
        >重试保存</el-button
      >
    </AppBox>

    <AppBox class="toolbar-right">
      <EditorControls v-if="!readOnly" class="toolbar-controls" />
      <el-text class="component-text toolbar-divider" aria-hidden="true" />
      <el-button type="primary" :icon="Download" @click="handleExport">导出 PDF</el-button>

      <el-button :disabled="readOnly" :icon="MagicStick" @click="openTemplatePicker">{{
        store.currentTemplateName || '切换模板'
      }}</el-button>
    </AppBox>

    <el-dialog
      v-model="templatePickerVisible"
      :inert="readOnly"
      title="选择简历模板"
      width="min(1020px, 96vw)"
      destroy-on-close
    >
      <el-text tag="p" class="component-text template-picker-intro">预览当前简历套用不同模板的效果，确认后保存。</el-text>
      <TemplatePicker
        v-model="selectedTemplate"
        :templates="store.templates"
        :resume-data="previewData"
      />
      <template #footer
        ><el-button @click="templatePickerVisible = false">取消</el-button
        ><el-button type="primary" :loading="switchingTemplate" @click="confirmTemplate"
          >应用模板</el-button
        ></template
      >
    </el-dialog>

  </AppBox>
</template>

<script setup>
const toolbarProps = defineProps({ readOnly: Boolean })
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  ArrowLeft,
  MagicStick,
  Loading,
  Download,
  EditPen,
  CircleCheck,
  WarningFilled,
  Clock,
} from '@element-plus/icons-vue'
import { useEditorStore } from '@/stores/editor'
import { exportResume } from '@/api/resume'
import TemplatePicker from '@/components/resume/TemplatePicker.vue'
import EditorControls from './EditorControls.vue'

const router = useRouter()
const store = useEditorStore()
const titleInput = ref(null)
const templatePickerVisible = ref(false)
watch(() => toolbarProps.readOnly, (locked) => {
  if (locked) templatePickerVisible.value = false
})
const selectedTemplate = ref(null)
const switchingTemplate = ref(false)
const previewData = computed(() => store.previewData)

function openTemplatePicker() {
  selectedTemplate.value = store.meta.templateId
  templatePickerVisible.value = true
}
async function confirmTemplate() {
  if (!selectedTemplate.value) return
  switchingTemplate.value = true
  try {
    await handleSwitchTemplate(selectedTemplate.value)
  } catch (error) {
    ElMessage.error(error.message || '模板切换失败')
  } finally {
    switchingTemplate.value = false
  }
}
const now = ref(Date.now())
let clockTimer = null

onMounted(() => {
  clockTimer = setInterval(() => {
    now.value = Date.now()
  }, 15000)
})
onBeforeUnmount(() => clearInterval(clockTimer))

const savePhase = computed(() => {
  if (!store.hydrated) return 'loading'
  if (store.titleError) return 'unsaved'
  if (store.saveError) return 'error'
  if (store.saving) return 'saving'
  return store.dirty ? 'unsaved' : 'saved'
})

const saveStatusText = computed(() => {
  if (savePhase.value === 'loading') return '加载中…'
  if (savePhase.value === 'error') return '保存失败'
  if (savePhase.value === 'saving') return '保存中…'
  if (savePhase.value === 'unsaved') return '未保存更改'
  if (!store.lastSavedAt) return '已保存'
  const minutes = Math.max(0, Math.floor((now.value - store.lastSavedAt.getTime()) / 60000))
  if (minutes < 1) return '已保存，刚刚'
  if (minutes < 60) return `已保存，${minutes} 分钟前`
  if (minutes < 1440) return `已保存，${Math.floor(minutes / 60)} 小时前`
  return `已保存，${Math.floor(minutes / 1440)} 天前`
})

function editTitle() {
  titleInput.value?.focus()
  titleInput.value?.select()
}

function saveTitle() {
  if (store.hydrated) {
    store.meta.title = store.meta.title.trim()
    store.saveMeta()
  }
}

async function goBack() {
  if (!store.hydrated || !store.dirty || (await store.flushPendingSaves())) {
    router.push('/applicant/resumes')
  }
}

async function handleSwitchTemplate(templateId) {
  if (templateId === store.meta.templateId) {
    templatePickerVisible.value = false
    return
  }
  if (await store.switchTemplate(templateId)) {
    ElMessage.success('模板已切换')
    templatePickerVisible.value = false
  } else {
    ElMessage.error(store.saveError || '模板未保存，请重试')
  }
}

// ==================== 导出 PDF ====================

async function handleExport() {
  try {
    if (!(await store.flushPendingSaves())) return
    const blob = await exportResume(store.resumeId)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${store.meta.title || 'resume'}.pdf`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    ElMessage.success('PDF 已导出')
  } catch (error) {
    ElMessage.error(error.message || 'PDF 导出失败，请检查本机打印服务')
  }
}

</script>

<style scoped>
.template-picker-intro {
  margin: 0 0 16px;
  color: var(--color-text-secondary, #526170);
  line-height: 1.7;
}
.toolbar {
  min-height: 60px;
  flex-wrap: wrap;
  flex-shrink: 0;
  background: #fff;
  border-bottom: 1px solid var(--color-border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px;
  gap: 16px;
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.title-wrap {
  position: relative;
  display: flex;
  align-items: center;
  flex: 0 1 auto;
  max-width: min(420px, 40vw);
  min-width: 0;
}

.title-field {
  position: relative;
  flex: 0 1 auto;
  min-width: 0;
}

.title-measure {
  display: block;
  min-width: 60px;
  padding-inline: 12px;
  overflow: hidden;
  font-size: 16px;
  line-height: 40px;
  white-space: pre;
  visibility: hidden;
}

.title-input {
  position: absolute;
  inset: 0;
  width: 100%;
  min-width: 0;
}

.edit-title-btn {
  flex-shrink: 0;
  margin-left: 2px;
}

.title-error {
  position: absolute;
  top: 100%;
  left: 12px;
  font-size: 12px;
  color: var(--color-danger);
}

.title-input :deep(.el-input__wrapper) {
  padding-inline: 12px;
  box-shadow: none;
  font-size: 16px;
}

.toolbar-controls {
  flex: 0 0 auto;
}

.toolbar-divider {
  width: 1px;
  height: 24px;
  flex-shrink: 0;
  background: var(--color-border);
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-wrap: nowrap;
  flex-shrink: 0;
}

.toolbar-right > .el-button {
  margin-left: 0;
}

.save-status {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  font-size: 14px;
  white-space: nowrap;
  color: var(--color-text-muted);
}

.save-status .el-icon {
  font-size: 20px;
}

.save-status.saved {
  background: var(--color-primary-soft);
  color: var(--color-success);
}

.save-status.unsaved,
.save-status.saving {
  color: var(--color-warning);
}

.save-status.error {
  color: var(--color-danger);
}


@media (max-width: 1600px) {
  .toolbar {
    height: auto;
    min-height: 72px;
    padding: 12px 16px;
    flex-wrap: wrap;
  }
  .toolbar-left {
    flex-basis: 100%;
  }
  .toolbar-right {
    width: 100%;
    gap: 8px;
  }
  .toolbar-controls {
    margin-right: auto;
  }
}

@media (max-width: 1200px) {
  .toolbar-right > .el-button {
    padding-inline: 8px;
  }
  .toolbar-controls {
    gap: 8px;
  }
}

@media (max-width: 1050px) {
  .toolbar-right {
    flex-wrap: wrap;
  }
  .toolbar-divider {
    display: none;
  }
}

@media (max-width: 600px) {
  .toolbar-left {
    flex-wrap: wrap;
  }
  .title-wrap {
    flex: 0 1 auto;
    max-width: calc(100% - 76px);
  }
  .save-status {
    margin-left: auto;
  }
}
</style>
