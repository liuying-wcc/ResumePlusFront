<template>
  <AppBox class="resume-render">
    <AppBox ref="pages" class="resume-document resume-pages" :aria-busy="pending" />
    <el-text tag="p" v-if="error" class="component-text resume-pagination-error" role="alert">{{ error }}</el-text>
    <AppBox class="resume-measure" aria-hidden="true" inert>
      <ResumeDocument ref="source" v-bind="documentProps" />
      <ResumeDocument v-if="compareWith" ref="official" v-bind="compareWith" :template-config="templateConfig" />
    </AppBox>
  </AppBox>
</template>

<script setup>
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import ResumeDocument from '@/components/resume/ResumeDocument.vue'
import { waitForImages } from '@/components/base/imageFiles'
import { compareResume, paginateResume } from '@/templates/pagination'

const emit = defineEmits(['compared'])
const official = ref(null)
const documentProps = computed(() => {
  const data = { ...props }
  delete data.compareWith
  return data
})
const props = defineProps({ compareWith: Object, content: { type: Array, default: undefined }, basic: { type: Object, default: () => ({}) }, work: { type: Array, default: () => [] }, edu: { type: Array, default: () => [] }, educationHonors: { type: String, default: '' }, honors: { type: String, default: undefined }, project: { type: Array, default: () => [] }, skill: { type: Array, default: () => [] }, custom: { type: Array, default: () => [] }, templateConfig: { type: Object, default: null } })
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
      if (props.compareWith) {
        const diff = compareResume(official.value.$el.querySelector('.a4-page'), article)
        paginateResume(diff.article, pages.value)
        emit('compared', { source: props.compareWith, labels: diff.labels })
      } else paginateResume(article, pages.value)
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
