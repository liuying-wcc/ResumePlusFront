<template>
  <AppBox class="resume-render">
    <AppBox ref="pages" class="resume-document resume-pages" :aria-busy="pending" />
    <el-text tag="p" v-if="error" class="component-text resume-pagination-error" role="alert">{{ error }}</el-text>
    <AppBox class="resume-measure" aria-hidden="true" inert>
      <ResumeDocument ref="source" v-bind="props" />
    </AppBox>
  </AppBox>
</template>

<script setup>
import { nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import ResumeDocument from '@/components/resume/ResumeDocument.vue'
import { waitForImages } from '@/components/base/imageFiles'
import { paginateResume } from '@/templates/pagination'

const props = defineProps({ content: { type: Array, default: undefined }, basic: { type: Object, default: () => ({}) }, work: { type: Array, default: () => [] }, edu: { type: Array, default: () => [] }, educationHonors: { type: String, default: '' }, honors: { type: String, default: undefined }, project: { type: Array, default: () => [] }, skill: { type: Array, default: () => [] }, custom: { type: Array, default: () => [] }, templateConfig: { type: Object, default: null }, suggestions: { type: Array, default: () => [] }, suggestionLocked: Boolean })
const pages = ref(null)
const source = ref(null)
const pending = ref(true)
const error = ref('')
let observer
let revision = 0
let disposed = false
let ready = Promise.resolve()

function schedule() {
  const current = ++revision
  pending.value = true
  ready = (async () => {
    await nextTick()
    await document.fonts.ready
    const article = source.value?.$el.querySelector('.a4-page')
    if (!article || disposed) return
    await waitForImages(article)
    await nextTick()
    if (current !== revision || disposed) return
    error.value = ''
    try {
      paginateResume(article, pages.value)
    } catch (cause) {
      error.value = `简历分页失败：${cause.message}`
    }
    pending.value = false
  })()
  return ready
}

async function whenReady() {
  // A resize or a prop update can schedule another layout while fonts load.
  let task
  do { task = ready; await task } while (task !== ready)
  if (error.value) throw new Error(error.value)
}
watch(props, schedule, { deep: true, flush: 'post' })
onMounted(() => {
  schedule()
  observer = new ResizeObserver(schedule)
  observer.observe(source.value.$el)
})
onBeforeUnmount(() => { disposed = true; observer?.disconnect() })
defineExpose({ whenReady })
</script>
