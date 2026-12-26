<template>
  <AppBox ref="viewport" class="resume-fit">
    <AppBox class="resume-fit-stage" :style="{ width: `${pageWidth * scale}px`, height: `${height * scale}px` }">
      <AppBox ref="paper" class="resume-fit-paper" :style="{ transform: `scale(${scale})` }"><ResumeRender v-bind="data" :template-config="config" :suggestions="suggestions" :suggestion-locked="suggestionLocked" /></AppBox>
    </AppBox>
  </AppBox>
</template>
<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import ResumeRender from '@/components/share/ResumeRender.vue'
defineProps({ data: { type: Object, default: () => ({}) }, config: { type: Object, default: null }, suggestions: { type: Array, default: () => [] }, suggestionLocked: Boolean })
const pageWidth = 793.7008
const viewport = ref(null)
const paper = ref(null)
const scale = ref(1)
const height = ref(1122.52)
let observer
onMounted(() => {
  observer = new ResizeObserver(() => {
    scale.value = Math.min(1, Math.max(.1, viewport.value.clientWidth / pageWidth))
    height.value = paper.value.offsetHeight
  })
  observer.observe(viewport.value)
  observer.observe(paper.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>
<style scoped>
.resume-fit { width: 100%; min-width: 0; }
.resume-fit-stage { position: relative; margin-inline: auto; }
.resume-fit-paper { width: 210mm; transform-origin: top left; position: absolute; inset: 0 auto auto 0; }
</style>
