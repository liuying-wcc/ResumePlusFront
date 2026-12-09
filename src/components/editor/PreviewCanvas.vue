<template>
  <AppBox class="preview-pane">
    <AppBox class="preview-viewport">
      <AppBox class="preview-paper">
        <ResumePreview :data="store.previewData" :config="store.currentTemplate?.configJson" />
      </AppBox>
    </AppBox>
  </AppBox>
</template>

<script setup>
import { useEditorStore } from '@/stores/editor'
import ResumePreview from '@/components/resume/ResumePreview.vue'

const store = useEditorStore()
</script>

<style scoped>
.preview-pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
  min-height: 0;
}

.preview-viewport {
  flex: 1;
  min-height: 0;
  min-width: 0;
  padding: 8px;
  overflow: auto;
  scrollbar-gutter: stable;
}

.preview-paper {
  width: 100%;
  margin-inline: auto;
}
</style>
