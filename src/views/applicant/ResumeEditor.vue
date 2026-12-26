<template>
  <main class="editor-page">
    <ToolBar :read-only="locked" />

    <div v-loading="store.loading" class="editor-body">
      <el-tabs
        v-model="activeWorkspace"
        tab-position="left"
        class="editor-workspace"
        aria-label="简历工作区"
      >
        <el-tab-pane name="assistant">
          <template #label>
            <el-icon aria-hidden="true"><ChatDotRound /></el-icon>
            <span>{{ chat.busy && activeWorkspace !== 'assistant' ? '生成中…' : 'AI 助手' }}</span>
          </template>
          <AIChatPanel
            ref="assistant"
            :key="store.resumeId"
            :chat="chat"
            :visible="activeWorkspace === 'assistant'"
          />
        </el-tab-pane>
        <el-tab-pane name="editor">
          <template #label
            ><el-icon aria-hidden="true"><EditPen /></el-icon><span>简历编辑</span></template
          >
          <div v-if="locked" role="status" class="lock-notice">
            AI 正在处理这份简历，结束后可继续编辑。
          </div>
          <ModulePanel v-show="!locked" />
        </el-tab-pane>
      </el-tabs>
      <PreviewCanvas
        class="editor-right"
        :assistant="activeWorkspace === 'assistant'"
        :suggestions="chat.suggestions"
        :locked="locked || !chat.restored || chat.restoring"
        :loading="loadingSuggestions"
        @quote="quote"
        @resolve="resolveSuggestion"
      />
    </div>
  </main>
</template>

<script setup>
import { getResumeLock, getSuggestions, applySuggestion, ignoreSuggestion } from '@/api/ai'
import { ElMessage } from 'element-plus'
import { computed, nextTick, ref, watch, onMounted, onBeforeUnmount } from 'vue'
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
const locked = computed(() => chat.preparing || chat.busy || chat.resolving || otherWindow.value)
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
watch(
  () => store.resumeId,
  () => {
    otherWindow.value = false
    refreshLock()
  },
)
watch(
  () => chat.busy,
  (busy) => {
    if (!busy) refreshLock()
  },
)
let moduleTimer = null
let metaTimer = null
const assistant = ref(null)
const loadingSuggestions = ref(false)
let epoch = 0

async function loadSuggestions() {
  const token = ++epoch
  const cid = chat.cid
  chat.suggestions = []
  loadingSuggestions.value = false
  if (!cid || chat.busy || otherWindow.value || activeWorkspace.value !== 'assistant') return
  loadingSuggestions.value = true
  try {
    const result = await getSuggestions(store.resumeId, cid)
    if (result.code !== 200 || !Array.isArray(result.data)) throw new Error()
    if (token === epoch) chat.suggestions = result.data
  } catch {
    if (token === epoch) ElMessage.error('修改建议加载失败，请重新打开 AI 助手')
  } finally {
    if (token === epoch) loadingSuggestions.value = false
  }
}

watch(
  [() => store.resumeId, () => chat.cid, activeWorkspace, () => chat.busy, otherWindow],
  loadSuggestions,
)

async function quote(source, row, name) {
  if (locked.value || !chat.restored || chat.restoring) return
  const id = String(row.id)
  if (!chat.references.some((r) => r.source === source && r.id === id)) {
    const label = (source === 'RESUME' ? '简历正文' : 'AI 建议') + ' · ' + name
    chat.references.push({ source, id, label })
  }
  await nextTick()
  assistant.value?.focus()
}

async function resolveSuggestion(card, apply) {
  const id = store.resumeId
  const cid = chat.cid
  if (locked.value || !cid || !chat.suggestions.includes(card)) return
  chat.resolving = true
  let sent = false
  let committed = false
  try {
    if (apply) {
      clearTimeout(moduleTimer)
      clearTimeout(metaTimer)
      if (!(await store.flushPendingSaves())) {
        ElMessage.warning('请先保存当前编辑，再采纳建议')
        return
      }
    }
    if (id !== store.resumeId || chat.cid !== cid) return
    sent = true
    const result = await (apply ? applySuggestion : ignoreSuggestion)(id, cid, card.id)
    if (result.code !== 200 || result.data !== true) throw new Error()
    committed = true
    if (id !== store.resumeId) return
    if (chat.cid === cid) {
      chat.suggestions = chat.suggestions.filter((item) => item.id !== card.id)
      chat.references = chat.references.filter((r) =>
        r.source === 'SUGGESTION'
          ? r.id !== String(card.id)
          : !(apply && card.operation === 'DELETE' && r.id === card.contentId),
      )
    }
    if (apply) await store.loadResume(id)
    ElMessage.success(apply ? '已采纳修改' : '已忽略建议')
  } catch {
    if (id !== store.resumeId) return
    if (committed) ElMessage.error('已采纳，请刷新页面重新加载简历')
    else if (!sent) ElMessage.error('请先保存当前编辑')
    else {
      ElMessage.error('操作结果未确认，请核对简历和建议')
      if (apply) await store.loadResume(id).catch(() => ElMessage.error('请刷新页面重新加载简历'))
      await loadSuggestions()
    }
  } finally {
    chat.resolving = false
  }
}

// 模块内容变化 → 防抖 500ms 自动保存有改动的模块
watch(
  () => store.content,
  () => {
    if (!store.hydrated) return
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
  epoch++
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
.lock-notice {
  padding: 24px;
  color: var(--color-primary);
}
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
  .editor-workspace {
    --workspace-rail-width: 68px;
  }
  .editor-workspace > :deep(.el-tabs__header .el-tabs__item) {
    flex-direction: column;
    justify-content: center;
    padding: 8px 0;
    font-size: 12px;
  }
}
</style>
