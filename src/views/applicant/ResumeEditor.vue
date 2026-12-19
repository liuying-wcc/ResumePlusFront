<template>
  <main class="editor-page">
    <ToolBar :read-only="locked" />

    <div v-loading="store.loading" class="editor-body">
      <el-tabs v-model="activeWorkspace" tab-position="left" class="editor-workspace" aria-label="简历工作区">
        <el-tab-pane name="assistant">
          <template #label>
            <el-icon aria-hidden="true"><ChatDotRound /></el-icon>
            <span>{{ chat.busy && activeWorkspace !== 'assistant' ? '生成中…' : 'AI 助手' }}</span>
          </template>
          <AIChatPanel :key="store.resumeId" :chat="chat" :visible="activeWorkspace === 'assistant'" />
        </el-tab-pane>
        <el-tab-pane name="editor">
          <template #label><el-icon aria-hidden="true"><EditPen /></el-icon><span>简历编辑</span></template>
          <div v-if="locked" role="status" class="lock-notice">AI 正在处理这份简历，结束后可继续编辑。</div>
          <ModulePanel v-show="!locked" />
        </el-tab-pane>
      </el-tabs>
      <PreviewCanvas ref="canvas" class="editor-right"
        :assistant="activeWorkspace === 'assistant'" :candidate="chat.candidate"
        :session="chat.cid" :locked="locked" :generating="chat.busy"
        @discard="discard" @apply="apply" />
    </div>
  </main>
</template>

<script setup>
import { getResumeLock, applyVersion } from '@/api/ai'
import { ElMessage } from 'element-plus'
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { ChatDotRound, EditPen } from '@element-plus/icons-vue'
import { useRoute } from 'vue-router'
import { useEditorStore } from '@/stores/editor'
import { useAIChat } from '@/composables/useAIChat'
import ToolBar from '@/components/editor/ToolBar.vue'
import ModulePanel from '@/components/editor/ModulePanel.vue'
import PreviewCanvas from '@/components/editor/PreviewCanvas.vue'
import AIChatPanel from '@/components/editor/AIChatPanel.vue'

const route = useRoute()
const store = useEditorStore()
const activeWorkspace = ref('editor')
const chat = useAIChat(store, activeWorkspace)

const otherWindow = ref(false)
const locked = computed(() => chat.preparing || chat.busy || chat.versionBusy || otherWindow.value)
let lockTimer
let checking = false
async function refreshLock() {
  const id = store.resumeId
  if (!id || checking || document.hidden) return
  checking = true
  try {
    const result = await getResumeLock(id)
    if (id === store.resumeId) otherWindow.value = result.data === true
  } catch {
    // 网络异常时由服务端写入检查兜底，保留编辑中的草稿。
  } finally {
    checking = false
  }
}
watch(() => store.resumeId, () => {
  otherWindow.value = false
  refreshLock()
})
watch(() => chat.busy, (busy) => {
  if (!busy) refreshLock()
})
let moduleTimer = null
let metaTimer = null
const canvas = ref(null)
let previewEpoch = 0

function discard() {
  previewEpoch++
  chat.candidate = null
  canvas.value?.closeHistory()
}

watch(() => store.resumeId, discard, { flush: 'sync' })
function clearSessionCandidate() {
  previewEpoch++
  chat.candidate = null
}
watch(() => chat.cid, clearSessionCandidate, { flush: 'sync' })
chat.conversationDeleted = (id) => {
  if (chat.cid === id) clearSessionCandidate()
  canvas.value?.conversationDeleted(id)
}
watch(() => store.dirty, (dirty) => { if (dirty) discard() }, { flush: 'sync' })

chat.showVersion = async (version, answer) => {
  const epoch = ++previewEpoch
  chat.versionBusy = true
  try {
    const candidate = await canvas.value.loadVersion(version, false)
    if (epoch !== previewEpoch || store.dirty) return
    if (candidate.baseHash !== candidate.currentHash) {
      discard()
      ElMessage.warning('正式简历已变化，可从历史记录查看本次修改')
      return
    }
    candidate.report = (locations) => {
      if (epoch === previewEpoch && !answer.changeSummary && locations.length)
        answer.changeSummary = `相对正式简历共 ${locations.length} 处改动 · ${[...new Set(locations)].join('、')}`
    }
    chat.candidate = candidate
  } catch {
    ElMessage.error('预览加载失败，请从历史记录重试')
  } finally {
    chat.versionBusy = false
  }
}

async function apply(candidate) {
  if (locked.value || !candidate) return
  const id = store.resumeId
  const epoch = previewEpoch
  chat.versionBusy = true
  let committed = false
  try {
    clearTimeout(moduleTimer)
    clearTimeout(metaTimer)
    if (!(await store.flushPendingSaves()) || epoch !== previewEpoch) {
      ElMessage.warning('简历已变化或未保存，请重新预览')
      return
    }
    await applyVersion(id, candidate.id, candidate.baseHash, candidate.conversationId)
    committed = true
    if (id !== store.resumeId) return
    discard()
    await store.loadResume(id)
    ElMessage.success('修改已应用')
  } catch {
    ElMessage.error(committed ? '修改已保存，请刷新页面重新加载' : '未能确认应用结果，请刷新后核对简历')
  } finally {
    chat.versionBusy = false
  }
}

// 模块内容变化 → 防抖 500ms 自动保存有改动的模块
watch(
  () => store.content,
  () => {
    if (!store.hydrated) return
    if (chat.candidate) discard()
    clearTimeout(moduleTimer)
    moduleTimer = setTimeout(() => store.saveDirtyModules(), 500)
  },
  { deep: true, flush: 'sync' },
)

// 元信息变化 → 防抖 600ms 自动保存
watch(
  () => store.meta,
  () => {
    if (!store.hydrated) return
    clearTimeout(metaTimer)
    metaTimer = setTimeout(() => store.saveMeta(), 600)
  },
  { deep: true, flush: 'sync' },
)

// 关闭/刷新标签页前的兜底：keepalive 直发未保存内容 + 浏览器离开确认（keepalive 失败时的最后防线）
function handleBeforeUnload(event) {
  if (!store.hydrated || !store.dirty) return
  store.flushOnUnload()
  event.preventDefault()
  event.returnValue = ''
}

onMounted(() => {
  lockTimer = setInterval(refreshLock, 2000)
  window.addEventListener('focus', refreshLock)
  window.addEventListener('beforeunload', handleBeforeUnload)
  store.loadResume(route.params.id)
})

onBeforeUnmount(() => {
  discard()
  clearInterval(lockTimer)
  window.removeEventListener('focus', refreshLock)
  window.removeEventListener('beforeunload', handleBeforeUnload)
  // 离开页面前冲刷未保存的自动保存
  clearTimeout(moduleTimer)
  clearTimeout(metaTimer)
  if (store.dirty && store.hydrated) {
    store.flushPendingSaves()
  }
})
</script>

<style scoped>

.lock-notice { padding: 24px; color: var(--color-primary); }
.editor-page {
  height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--color-surface-muted);
}

.editor-body {
  flex: 1;
  display: flex;
  min-height: 0;
  padding: 12px 12px 12px 0;
  gap: 16px;
  overflow: hidden;
}

.editor-workspace {
  --workspace-rail-width: 112px;
  width: clamp(580px, 52%, 840px);
  flex-shrink: 0;
  background: var(--color-surface);
  border-radius: 0 var(--radius-md) var(--radius-md) 0;
  border: 1px solid var(--color-border);
  overflow: hidden;
  display: flex;
  min-width: 0;
}

.editor-workspace > :deep(.el-tabs__header.is-left) {
  width: var(--workspace-rail-width);
  flex: 0 0 var(--workspace-rail-width);
  margin: 0;
  background: var(--color-surface-muted);
}
.editor-workspace > :deep(.el-tabs__header .el-tabs__nav-wrap::after),
.editor-workspace > :deep(.el-tabs__header .el-tabs__active-bar) {
  display: none;
}
.editor-workspace > :deep(.el-tabs__header .el-tabs__nav-wrap),
.editor-workspace > :deep(.el-tabs__header .el-tabs__nav-scroll),
.editor-workspace > :deep(.el-tabs__header .el-tabs__nav) {
  width: 100%;
}
.editor-workspace > :deep(.el-tabs__header .el-tabs__item) {
  height: 64px;
  padding: 0 12px;
  justify-content: flex-start;
  gap: 6px;
  color: var(--color-text-secondary);
  border-left: 3px solid transparent;
}
.editor-workspace > :deep(.el-tabs__header .el-tabs__item.is-active) {
  background: var(--color-surface);
  border-left-color: var(--color-primary);
  color: var(--color-primary);
  font-weight: 600;
}
.editor-workspace > :deep(.el-tabs__content) {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.editor-workspace > :deep(.el-tabs__content > .el-tab-pane) {
  height: 100%;
}

.editor-right {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  background: var(--color-surface-muted);
  border-radius: 8px;
  padding: 0;
}

@media (max-width: 1100px) {
  .editor-page {
    height: auto;
    min-height: 100dvh;
  }
  .editor-body {
    flex-direction: column;
    padding: 12px 12px 12px 0;
    gap: 16px;
    overflow: visible;
  }
  .editor-workspace {
    width: 100%;
    height: 600px;
  }
  .editor-right {
    flex: none;
    height: 75dvh;
    min-height: 480px;
  }
}

@media (max-width: 600px) {
  .editor-workspace { --workspace-rail-width: 68px; }
  .editor-workspace > :deep(.el-tabs__header .el-tabs__item) {
    flex-direction: column;
    justify-content: center;
    padding: 8px 0;
    font-size: 12px;
  }
}
</style>
