<template>
  <div ref="viewport" class="resume-fit" :class="{ 'is-paged': paged }">
    <div
      class="resume-fit-stage"
      :style="{ width: `${pageWidth * scale}px`, height: `${stageHeight * scale}px` }"
    >
      <div ref="paper" class="resume-fit-paper" :style="{ transform: `scale(${scale})` }">
        <ResumeRender
          v-bind="data"
          :template-config="config"
          :suggestions="suggestions"
          :suggestion-locked="suggestionLocked"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import ResumeRender from '@/components/resume/ResumeRender.vue'

const props = defineProps({
  data: { type: Object, default: () => ({}) },
  config: { type: Object, default: null },
  suggestions: { type: Array, default: () => [] },
  suggestionLocked: Boolean,
  paged: Boolean,
  currentPage: { type: Number, default: 1 },
})
const emit = defineEmits(['page-count'])

const pageWidth = 793.7008
const pageHeight = 1122.52
const viewport = ref(null)
const paper = ref(null)
const scale = ref(1)
const height = ref(pageHeight)
const totalPages = ref(1)

const stageHeight = computed(() => (props.paged ? pageHeight : height.value))

function applyPageVisibility() {
  if (!paper.value) return
  const container = paper.value.querySelector('.resume-pages')
  if (!container) return
  const pages = Array.from(container.children).filter((el) => el.nodeType === 1)
  const count = Math.max(1, pages.length)
  if (count !== totalPages.value) {
    totalPages.value = count
    emit('page-count', count)
  }
  const activeIdx = Math.min(Math.max(1, props.currentPage), count) - 1
  pages.forEach((node, idx) => {
    if (props.paged) {
      node.style.display = idx === activeIdx ? '' : 'none'
      node.style.margin = '0'
    } else {
      node.style.display = ''
      node.style.margin = ''
    }
  })
}

function recalc() {
  if (!viewport.value || !paper.value) return
  applyPageVisibility()
  // 始终按容器宽度适配（最高 100% 原始 A4 宽度），绝不按高度强行压小字号
  scale.value = Math.min(1, Math.max(0.1, viewport.value.clientWidth / pageWidth))
  height.value = paper.value.offsetHeight || pageHeight
}

let resizeObserver
let mutationObserver

onMounted(() => {
  recalc()
  resizeObserver = new ResizeObserver(recalc)
  resizeObserver.observe(viewport.value)
  resizeObserver.observe(paper.value)
  const pagesEl = paper.value?.querySelector('.resume-pages')
  if (pagesEl) {
    mutationObserver = new MutationObserver(recalc)
    mutationObserver.observe(pagesEl, { childList: true })
  }
})

watch(
  () => [props.paged, props.currentPage],
  () => recalc(),
)

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  mutationObserver?.disconnect()
})
</script>

<style scoped>
.resume-fit {
  width: 100%;
  min-width: 0;
}
.resume-fit-stage {
  position: relative;
  margin-inline: auto;
  flex-shrink: 0;
}
.resume-fit-paper {
  width: 210mm;
  transform-origin: top left;
  position: absolute;
  inset: 0 auto auto 0;
}
.resume-fit.is-paged :deep(.resume-pages) {
  gap: 0;
}
.resume-fit.is-paged :deep(.resume-page-number) {
  display: none;
}
</style>
