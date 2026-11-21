<template>
  <div class="preview-pane">
    <div class="preview-viewport">
      <div class="preview-paper">
        <ResumeRender
          :basic="basic"
          :work="work"
          :edu="edu"
          :education-honors="educationHonors"
          :project="project"
          :skill="skill"
          :custom="custom"
          :template-config="store.currentTemplate?.configJson"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useEditorStore } from '@/stores/editor'
import ResumeRender from '@/components/share/ResumeRender.vue'

const store = useEditorStore()

const basic = computed(() => store.modules['1'] || {})
const work = computed(() => store.modules['2']?.items || [])
const edu = computed(() => store.modules['3']?.items || [])
const educationHonors = computed(() => store.modules['3']?.honors || '')
const project = computed(() => store.modules['4']?.items || [])
const skill = computed(() => store.modules['5']?.items || [])
const custom = computed(() => store.modules['6']?.items || [])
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
  width: 210mm;
  min-height: 297mm;
  margin-inline: auto;
}
</style>
