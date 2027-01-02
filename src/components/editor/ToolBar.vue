<template>
  <div class="toolbar">
    <div class="toolbar-left">
      <el-button text :icon="ArrowLeft" @click="goBack">返回</el-button>

      <el-dropdown trigger="click" placement="bottom-start" @command="navigateWithSaveCheck">
        <button type="button" class="logo-nav-trigger" aria-label="快捷切换页面">
          <svg class="logo-mark" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <rect width="36" height="36" rx="10" fill="currentColor" />
            <path
              d="M11 26V10h8a5 5 0 0 1 0 10h-8m8 0 6 6"
              stroke="#fff"
              stroke-width="2.2"
              stroke-linejoin="round"
            />
            <path d="M25 8v6m-3-3h6" stroke="#e8b79a" stroke-width="2" stroke-linecap="round" />
          </svg>
          <el-icon :size="13"><ArrowDown /></el-icon>
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="/">首页</el-dropdown-item>
            <el-dropdown-item command="/profile-items">基础简历</el-dropdown-item>
            <el-dropdown-item command="/jobs">岗位库</el-dropdown-item>
            <el-dropdown-item command="/resumes">简历库</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>

      <div class="title-wrap" :inert="readOnly">
        <el-popover
          v-model:visible="renameOpen"
          trigger="click"
          placement="bottom-start"
          :width="400"
          :disabled="readOnly || aiLocked"
          @show="openRenameDraft"
          @after-enter="focusRenameInput"
        >
          <template #reference>
            <el-tooltip
              :content="store.meta.title || '未命名简历'"
              placement="bottom"
              :disabled="renameOpen || !store.meta.title"
              :show-after="350"
            >
              <button
                type="button"
                class="title-trigger"
                :class="{ 'is-open': renameOpen, 'has-error': Boolean(store.titleError) }"
                aria-label="点击修改简历名称"
              >
                <span class="title-text">{{ store.meta.title || '未命名简历' }}</span>
                <span class="rename-pill">
                  <el-icon :size="13"><EditPen /></el-icon>
                  <span>重命名</span>
                </span>
              </button>
            </el-tooltip>
          </template>

          <div class="rename-popover-body">
            <p class="rename-popover-title">修改简历名称</p>
            <el-input
              ref="renameInput"
              v-model="renameDraft"
              placeholder="输入简历名称"
              maxlength="100"
              show-word-limit
              clearable
              @keyup.enter="handleRenameEnter"
              @keyup.esc="cancelRename"
            />
            <p v-if="renameError" class="rename-popover-error" role="alert">
              {{ renameError }}
            </p>
            <div class="rename-popover-actions">
              <el-button size="small" @click="cancelRename">取消</el-button>
              <el-button
                size="small"
                type="primary"
                :disabled="!renameDraft.trim()"
                @click="confirmRename"
              >
                保存名称
              </el-button>
            </div>
          </div>
        </el-popover>
        <el-text v-if="store.titleError" id="resume-title-error" class="component-text title-error">{{
          store.titleError
        }}</el-text>
      </div>
      <span v-if="aiLocked" class="ai-lock-pill" role="status">
        <span class="lock-dot" aria-hidden="true" />
        {{ AI_TERMS.aiGeneratingBadge }}
      </span>
      <el-text
        v-else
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
      <el-button
        v-if="store.saveError && !readOnly && !aiLocked"
        text
        type="danger"
        @click="store.flushPendingSaves()"
        >重试保存</el-button
      >
    </div>

    <div class="toolbar-right">
      <EditorControls v-if="!readOnly && !aiLocked" class="toolbar-controls" />
      <el-button :disabled="readOnly || aiLocked" @click="openTemplatePicker">
        模板 · {{ store.currentTemplateName || '默认' }}
      </el-button>
      <el-button @click="emit('fullscreen')">全屏预览</el-button>
      <el-button
        type="primary"
        :icon="Download"
        :loading="exporting"
        :disabled="exporting || !store.hydrated || aiLocked || Boolean(store.conflictError)"
        @click="handleExport"
      >
        导出 PDF
      </el-button>
    </div>

    <el-dialog
      v-model="templatePickerVisible"
      :inert="readOnly"
      title="选择简历模板"
      width="min(960px, 94vw)"
      align-center
      destroy-on-close
    >
      <el-text tag="p" class="component-text template-picker-intro">预览当前简历套用不同模板的效果，确认后保存。</el-text>
      <TemplatePicker
        v-model="selectedTemplate"
        :templates="store.templates"
        :resume-data="previewData"
      />
      <template #footer>
        <el-button :disabled="switchingTemplate" @click="templatePickerVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="switchingTemplate"
          :disabled="!canConfirmTemplate"
          @click="confirmTemplate"
        >
          应用模板
        </el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
const toolbarProps = defineProps({
  readOnly: Boolean,
  aiLocked: Boolean,
})
const emit = defineEmits(['fullscreen'])
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  ArrowDown,
  ArrowLeft,
  Loading,
  Download,
  EditPen,
  CircleCheck,
  WarningFilled,
  Clock,
} from '@element-plus/icons-vue'
import { AI_TERMS } from '@/constants/terms'
import { useEditorStore } from '@/stores/editor'
import { exportResume } from '@/api/resume'
import TemplatePicker from '@/components/resume/TemplatePicker.vue'
import EditorControls from './EditorControls.vue'

const router = useRouter()
const store = useEditorStore()
const renameInput = ref(null)
const renameOpen = ref(false)
const renameDraft = ref('')
const renameError = ref('')
const templatePickerVisible = ref(false)
watch(
  () => toolbarProps.readOnly || toolbarProps.aiLocked,
  (locked) => {
    if (locked) {
      templatePickerVisible.value = false
      renameOpen.value = false
    }
  },
)
const selectedTemplate = ref(null)
const switchingTemplate = ref(false)
const exporting = ref(false)
const previewData = computed(() => store.previewData)
const canConfirmTemplate = computed(
  () =>
    !switchingTemplate.value &&
    selectedTemplate.value != null &&
    selectedTemplate.value !== store.meta.templateId,
)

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
  if (store.conflictError) return 'error'
  if (store.titleError) return 'unsaved'
  if (store.saveError) return 'error'
  if (store.saving) return 'saving'
  return store.dirty ? 'unsaved' : 'saved'
})

const saveStatusText = computed(() => {
  if (savePhase.value === 'loading') return '加载中…'
  if (store.conflictError) return '存在版本冲突'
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

function openRenameDraft() {
  renameDraft.value = store.meta.title || ''
  renameError.value = ''
}

function focusRenameInput() {
  renameInput.value?.focus()
  renameInput.value?.select()
}

function cancelRename() {
  renameError.value = ''
  renameOpen.value = false
}

function handleRenameEnter(event) {
  if (event?.isComposing) return
  confirmRename()
}

function confirmRename() {
  const trimmed = renameDraft.value.trim()
  if (!trimmed) {
    renameError.value = '简历名称不能为空'
    return
  }
  renameError.value = ''
  renameOpen.value = false
  if (store.hydrated && trimmed !== store.meta.title) {
    store.meta.title = trimmed
    store.saveMeta()
  }
}

async function ensureSavedBeforeLeave() {
  return !store.hydrated || !store.dirty || (await store.flushPendingSaves())
}

async function goBack() {
  if (!(await ensureSavedBeforeLeave())) return
  const backPath = window.history.state?.back
  if (typeof backPath === 'string' && backPath.startsWith('/') && !backPath.startsWith('/auth/')) {
    router.back()
  } else {
    router.push('/resumes')
  }
}

async function navigateWithSaveCheck(path) {
  if (!(await ensureSavedBeforeLeave())) return
  router.push(path)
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
  if (exporting.value || !store.hydrated) return
  exporting.value = true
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
  } finally {
    exporting.value = false
  }
}

</script>

<style scoped>
.template-picker-intro {
  margin: 0 0 var(--space-lg);
  color: var(--color-text-secondary);
  line-height: 1.7;
}
.toolbar {
  min-height: 60px;
  flex-wrap: nowrap;
  flex-shrink: 0;
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-xs) var(--space-xl);
  gap: var(--space-md);
}

.logo-nav-trigger {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-sm);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-primary-hover);
  transition: background-color var(--duration-fast);
}

.logo-nav-trigger:hover {
  background: var(--color-row-hover);
}

.logo-mark {
  width: 30px;
  height: 30px;
  display: block;
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  flex: 1;
  min-width: 0;
}

.title-wrap {
  position: relative;
  display: flex;
  align-items: center;
  flex: 0 1 auto;
  min-width: 0;
}

.title-trigger {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  max-width: min(360px, 30vw);
  min-width: 0;
  height: var(--control-height-sm);
  padding: 0 var(--space-sm) 0 var(--space-md);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text);
  transition:
    background-color var(--duration-fast),
    border-color var(--duration-fast);
}

.title-trigger:hover,
.title-trigger.is-open {
  border-color: var(--color-border-strong);
  background: var(--color-row-hover);
}

.title-trigger.is-open {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
}

.title-trigger.has-error {
  border-color: var(--color-danger);
}

.title-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--font-size-card);
  font-weight: 600;
  color: var(--color-text);
  line-height: var(--line-height-heading);
}

.rename-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2xs);
  flex-shrink: 0;
  padding: var(--space-2xs) var(--space-xs);
  border-radius: var(--radius-xs);
  background: var(--color-surface-muted);
  color: var(--color-text-secondary);
  font-size: var(--font-size-micro);
  font-weight: 500;
  transition:
    background-color var(--duration-fast),
    color var(--duration-fast);
}

.title-trigger:hover .rename-pill,
.title-trigger.is-open .rename-pill {
  background: var(--color-primary-soft);
  color: var(--color-primary);
}

.rename-popover-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.rename-popover-title {
  margin: 0;
  font-size: var(--font-size-description);
  font-weight: 600;
  color: var(--color-text);
}

.rename-popover-error {
  margin: 0;
  font-size: var(--font-size-micro);
  color: var(--color-danger);
}

.rename-popover-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-xs);
  padding-top: var(--space-xs);
}

.rename-popover-actions .el-button {
  margin-left: 0;
}

.title-error {
  position: absolute;
  top: 100%;
  left: var(--space-sm);
  font-size: var(--font-size-caption);
  color: var(--color-danger);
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
  gap: var(--space-sm);
  min-width: 0;
  flex-wrap: nowrap;
  flex-shrink: 0;
}

.toolbar-right > .el-button {
  margin-left: 0;
}

.ai-lock-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-md);
  border-radius: var(--button-radius);
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-size: var(--font-size-caption);
  font-weight: 600;
  white-space: nowrap;
}

.lock-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-primary);
  animation: toolbar-pulse 1.2s ease-in-out infinite;
}

@keyframes toolbar-pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.4;
    transform: scale(0.8);
  }
}

.save-status {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  flex-shrink: 0;
  padding: var(--space-xs) var(--space-sm);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-description);
  white-space: nowrap;
  color: var(--color-text-muted);
}

.save-status .el-icon {
  font-size: var(--font-size-body);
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


@media (max-width: 1200px) {
  .toolbar {
    padding-inline: var(--space-lg);
  }
  .toolbar-right > .el-button {
    padding-inline: var(--space-sm);
  }
}

@media (max-width: 960px) {
  .toolbar {
    height: auto;
    padding-block: var(--space-sm);
    flex-wrap: wrap;
  }
  .toolbar-left {
    flex-basis: 100%;
  }
  .toolbar-right {
    width: 100%;
    flex-wrap: wrap;
  }
  .toolbar-controls {
    margin-right: auto;
  }
}

@media (max-width: 720px) {
  .toolbar-left {
    flex-wrap: wrap;
  }
  .title-trigger {
    max-width: calc(100vw - 140px);
  }
  .save-status {
    margin-left: auto;
  }
}
</style>
