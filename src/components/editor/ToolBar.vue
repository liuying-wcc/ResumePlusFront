<template>
  <div class="toolbar">
    <div class="toolbar-left">
      <el-button text :icon="ArrowLeft" @click="goBack">返回</el-button>
      <div class="title-wrap">
        <div class="title-field">
          <span class="title-measure" aria-hidden="true">{{ store.meta.title || '简历名称' }}</span>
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
        </div>
        <el-button class="edit-title-btn" text :icon="EditPen" aria-label="修改简历名称" title="修改简历名称" @click="editTitle" />
        <span v-if="store.titleError" id="resume-title-error" class="title-error">{{ store.titleError }}</span>
      </div>
      <span class="save-status" :class="savePhase" role="status" aria-live="polite" aria-atomic="true">
        <el-icon v-if="savePhase === 'saving' || savePhase === 'loading'" class="is-loading"><Loading /></el-icon>
        <el-icon v-else-if="savePhase === 'saved'"><CircleCheck /></el-icon>
        <el-icon v-else-if="savePhase === 'error'"><WarningFilled /></el-icon>
        <el-icon v-else><Clock /></el-icon>
        <span>{{ saveStatusText }}</span>
      </span>
    </div>

    <div class="toolbar-right">
      <el-button :icon="Cpu" @click="aiVisible = true">AI 诊断</el-button>
      <el-button :icon="Share" @click="openShareDialog">分享</el-button>
      <el-button type="primary" :icon="Download" @click="handleExport">导出 PDF</el-button>

      <el-dropdown @command="handleSwitchTemplate">
        <el-button :icon="MagicStick">
          {{ store.currentTemplateName || '切换模板' }}
          <el-icon class="el-icon--right"><ArrowDown /></el-icon>
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item
              v-for="t in store.templates"
              :key="t.id"
              :command="t.id"
              :disabled="t.isPremium && !store.canUseAllTemplates"
            >
              {{ t.name }}
              <el-tag v-if="t.isPremium" size="small" type="warning" class="vip-tag">VIP</el-tag>
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>

    <!-- 分享弹窗 -->
    <el-dialog
      v-model="shareDialogVisible"
      title="分享简历"
      width="min(480px, 92vw)"
      :close-on-click-modal="false"
    >
      <!-- 生成前 -->
      <template v-if="!shareResult">
        <el-form label-width="90px">
          <el-form-item label="访问密码">
            <el-input
              v-model="shareForm.password"
              type="password"
              placeholder="留空则公开访问"
              show-password
            />
          </el-form-item>
          <el-form-item label="有效期">
            <el-select v-model="shareForm.expireDays">
              <el-option :value="1" label="1 天" />
              <el-option :value="7" label="7 天（默认）" />
              <el-option :value="30" label="30 天" />
            </el-select>
          </el-form-item>
        </el-form>
      </template>

      <!-- 生成后 -->
      <template v-else>
        <p class="share-hint">复制链接发送给面试官：</p>
        <el-input :model-value="shareResult.url" readonly>
          <template #append>
            <el-button :icon="CopyDocument" @click="copyLink">复制</el-button>
          </template>
        </el-input>
        <p v-if="shareResult.expireTime" class="expire-hint">
          有效期至 {{ String(shareResult.expireTime).replace('T', ' ').slice(0, 16) }}
        </p>
      </template>

      <template #footer>
        <template v-if="!shareResult">
          <el-button @click="shareDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="sharing" @click="handleShare">生成链接</el-button>
        </template>
        <el-button v-else @click="shareDialogVisible = false">完成</el-button>
      </template>
    </el-dialog>

    <!-- AI 诊断面板 -->
    <AIDiagnosisPanel v-model="aiVisible" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  ArrowLeft,
  ArrowDown,
  MagicStick,
  Loading,
  Share,
  Download,
  CopyDocument,
  Cpu,
  EditPen,
  CircleCheck,
  WarningFilled,
  Clock,
} from '@element-plus/icons-vue'
import { useEditorStore } from '@/stores/editor'
import { exportResume } from '@/api/resume'
import { createShare } from '@/api/share'
import AIDiagnosisPanel from './AIDiagnosisPanel.vue'

const router = useRouter()
const store = useEditorStore()
const titleInput = ref(null)
const now = ref(Date.now())
let clockTimer = null

onMounted(() => {
  clockTimer = setInterval(() => { now.value = Date.now() }, 15000)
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
  if (!store.hydrated || !store.dirty || await store.flushPendingSaves()) {
    router.push('/applicant/resumes')
  }
}

async function handleSwitchTemplate(templateId) {
  if (templateId === store.meta.templateId) return
  if (await store.switchTemplate(templateId)) ElMessage.success('模板已切换')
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
    ElMessage.error(error.message || 'PDF 导出失败，请联系管理员')
  }
}

// ==================== 分享 ====================

const aiVisible = ref(false)
const shareDialogVisible = ref(false)
const sharing = ref(false)
const shareResult = ref(null)
const shareForm = reactive({ password: '', expireDays: 7 })

async function openShareDialog() {
  if (!(await store.flushPendingSaves())) return
  shareResult.value = null
  shareForm.password = ''
  shareForm.expireDays = 7
  shareDialogVisible.value = true
}

async function handleShare() {
  sharing.value = true
  try {
    if (!(await store.flushPendingSaves())) return
    const res = await createShare(store.resumeId, {
      password: shareForm.password || undefined,
      expireDays: shareForm.expireDays,
    })
    if (res.code === 200) {
      shareResult.value = {
        ...res.data,
        url: `${location.origin}${res.data.url}`,
      }
    }
  } catch {
    /* 拦截器已提示 */
  } finally {
    sharing.value = false
  }
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(shareResult.value.url)
    ElMessage.success('链接已复制')
  } catch {
    ElMessage.warning('复制失败，请手动复制')
  }
}
</script>

<style scoped>
.toolbar {
  height: 60px;
  flex-shrink: 0;
  background: #fff;
  border-bottom: 1px solid var(--color-border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 16px;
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

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  flex-wrap: nowrap;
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

.vip-tag {
  margin-left: 4px;
}

.share-hint {
  margin: 0 0 8px;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.expire-hint {
  margin-top: 8px;
  font-size: 12px;
  color: var(--color-text-muted);
}

@media (max-width: 1100px) {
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
    flex-wrap: wrap;
    gap: 8px;
  }
  .toolbar-right > .el-button {
    margin-left: 0;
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
