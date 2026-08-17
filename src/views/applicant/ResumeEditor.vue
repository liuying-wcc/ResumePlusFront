<template>
  <div class="editor-page">
    <ToolBar />

    <div v-loading="store.loading" class="editor-body">
      <ModulePanel class="editor-left" />
      <PreviewCanvas class="editor-right" />
    </div>
  </div>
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
  width: 420px;
  flex-shrink: 0;
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.editor-right {
  flex: 1;
  min-width: 0;
  overflow: auto;
  background: #e8eaed;
  border-radius: 8px;
  display: flex;
  justify-content: center;
  padding: 24px;
}
</style>
