<template>
  <div class="editor-page">
    <ToolBar />

    <div v-loading="store.loading" class="editor-body">
      <ModulePanel class="editor-left" :style="{ width: leftWidth + 'px' }" />
      <div class="editor-divider" @mousedown="startDrag" @dblclick="resetWidth" />
      <PreviewCanvas class="editor-right" />
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { useEditorStore } from '@/stores/editor'
import ToolBar from '@/components/editor/ToolBar.vue'
import ModulePanel from '@/components/editor/ModulePanel.vue'
import PreviewCanvas from '@/components/editor/PreviewCanvas.vue'

const route = useRoute()
const store = useEditorStore()

// ============ 左栏可拖拽宽度 ============
const MIN_LEFT = 320
const MAX_LEFT = 680
const leftWidth = ref(Number(localStorage.getItem('editorLeftWidth')) || 480)
let dragging = false

function startDrag() {
  dragging = true
  document.body.style.cursor = 'col-resize'
  document.body.style.userSelect = 'none'
  document.addEventListener('mousemove', onDrag)
  document.addEventListener('mouseup', endDrag)
}

function onDrag(e) {
  if (!dragging) return
  // editor-body padding-left 16px
  leftWidth.value = Math.min(MAX_LEFT, Math.max(MIN_LEFT, e.clientX - 16))
}

function endDrag() {
  dragging = false
  document.body.style.cursor = ''
  document.body.style.userSelect = ''
  localStorage.setItem('editorLeftWidth', String(leftWidth.value))
  document.removeEventListener('mousemove', onDrag)
  document.removeEventListener('mouseup', endDrag)
}

// 双击分隔条恢复默认宽度
function resetWidth() {
  leftWidth.value = 480
  localStorage.setItem('editorLeftWidth', '480')
}

let moduleTimer = null
let metaTimer = null

// 模块内容变化 → 防抖 500ms 自动保存模块
watch(
  () => store.modules,
  () => {
    if (!store.hydrated) return
    store.dirty = true
    clearTimeout(moduleTimer)
    moduleTimer = setTimeout(() => store.saveAllModules(), 500)
  },
  { deep: true },
)

// 标题变化 → 防抖 600ms 自动保存元信息
watch(
  () => store.meta.title,
  () => {
    if (!store.hydrated) return
    store.dirty = true
    clearTimeout(metaTimer)
    metaTimer = setTimeout(() => store.saveMeta(), 600)
  },
)

onMounted(() => {
  store.loadResume(route.params.id)
})

onBeforeUnmount(() => {
  // 清理拖拽监听
  document.removeEventListener('mousemove', onDrag)
  document.removeEventListener('mouseup', endDrag)
  document.body.style.cursor = ''
  document.body.style.userSelect = ''
  // 离开页面前冲刷未保存的自动保存
  clearTimeout(moduleTimer)
  clearTimeout(metaTimer)
  if (store.dirty && store.hydrated) {
    store.saveAllModules()
    store.saveMeta()
  }
})
</script>

<style scoped>
.editor-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f0f2f5;
}

.editor-body {
  flex: 1;
  display: flex;
  min-height: 0;
  padding: 16px;
  gap: 16px;
}

.editor-left {
  flex-shrink: 0;
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* 可拖拽分隔条 */
.editor-divider {
  flex-shrink: 0;
  width: 8px;
  cursor: col-resize;
  background: transparent;
  transition: background 0.2s;
}

.editor-divider:hover {
  background: #d9ecff;
}

.editor-right {
  flex: 1;
  min-width: 0;
  overflow: auto;
  background: #e8eaed;
  border-radius: 8px;
  display: flex;
  justify-content: center;
  padding: 16px;
}
</style>
