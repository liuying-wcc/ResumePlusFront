<template>
  <AppBox class="editor-page">
    <ToolBar />

    <AppBox v-loading="store.loading" class="editor-body">
      <ModulePanel class="editor-left" />
      <PreviewCanvas class="editor-right" />
    </AppBox>
  </AppBox>
</template>

<script setup>
import { watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { useEditorStore } from '@/stores/editor'
import ToolBar from '@/components/editor/ToolBar.vue'
import ModulePanel from '@/components/editor/ModulePanel.vue'
import PreviewCanvas from '@/components/editor/PreviewCanvas.vue'

const route = useRoute()
const store = useEditorStore()

let moduleTimer = null
let metaTimer = null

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
  window.addEventListener('beforeunload', handleBeforeUnload)
  store.loadResume(route.params.id)
})

onBeforeUnmount(() => {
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
  padding: 12px;
  gap: 16px;
  overflow: hidden;
}

.editor-left {
  /* 为 A4 预览留出空间；宽度只随窗口变化，不支持手动拖拽。 */
  width: clamp(400px, 40%, min(960px, calc(100% - 858px)));
  flex-shrink: 0;
  background: #fff;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.editor-right {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  background: var(--color-surface-muted);
  border-radius: 8px;
  padding: 0;
}

@media (max-width: 900px) {
  .editor-page {
    height: auto;
    min-height: 100dvh;
  }
  .editor-body {
    flex-direction: column;
    padding: 12px;
    gap: 16px;
    overflow: visible;
  }
  .editor-left {
    width: 100%;
    height: 600px;
  }
  .editor-right {
    flex: none;
    height: 75dvh;
    min-height: 480px;
  }
}
</style>
