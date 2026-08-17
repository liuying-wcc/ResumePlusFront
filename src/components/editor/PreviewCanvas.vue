<template>
  <div ref="boxRef" class="zoom-measure">
    <div class="preview-zoom" :style="{ zoom: scale }">
      <ResumeRender
        :basic="basic"
        :work="work"
        :edu="edu"
        :project="project"
        :skill="skill"
        :custom="custom"
        :template-config="store.currentTemplate?.configJson"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useEditorStore } from '@/stores/editor'
import ResumeRender from '@/components/share/ResumeRender.vue'

const store = useEditorStore()

// A4 宽 210mm ≈ 794px。容器窄于此宽度时按比例缩小预览，避免横向滚动。
const A4_WIDTH = 794

const boxRef = ref(null)
const scale = ref(1)
let observer = null

onMounted(() => {
  updateScale()
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(updateScale)
    observer.observe(boxRef.value)
  }
})

onBeforeUnmount(() => observer?.disconnect())

function updateScale() {
  const w = boxRef.value?.clientWidth || 0
  scale.value = w > 0 ? Math.min(1, w / A4_WIDTH) : 1
}

const basic = computed(() => store.modules['1'] || {})
const work = computed(() => store.modules['2']?.items || [])
const edu = computed(() => store.modules['3']?.items || [])
const project = computed(() => store.modules['4']?.items || [])
const skill = computed(() => store.modules['5']?.items || [])
const custom = computed(() => store.modules['6']?.items || [])
</script>

<style scoped>
.zoom-measure {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  min-height: 0;
  overflow: auto;
}

.preview-zoom {
  width: 794px;
  flex-shrink: 0;
}
</style>
