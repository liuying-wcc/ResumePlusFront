<template>
  <ResumeRender
    v-if="data"
    :basic="modules['1'] || {}"
    :work="modules['2']?.items || []"
    :edu="modules['3']?.items || []"
    :education-honors="modules['3']?.honors || ''"
    :project="modules['4']?.items || []"
    :skill="modules['5']?.items || []"
    :custom="modules['6']?.items || []"
    :template-config="data.templateConfig"
  />
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import ResumeRender from '@/components/share/ResumeRender.vue'

const data = ref(null)
const modules = computed(() => data.value?.modules || {})

// 数据仅由后端在独立的 Playwright 页面中注入，不通过公开接口读取简历。
window.__renderResume = async (payload) => {
  data.value = payload
  await nextTick()
  await document.fonts.ready
  await Promise.all(Array.from(document.images, (image) => image.decode()))
}

onBeforeUnmount(() => {
  delete window.__renderResume
})
</script>

<style>
@page {
  size: A4;
  margin: 0;
}

@media print {
  html,
  body,
  #app {
    margin: 0;
    padding: 0;
    min-height: 0;
    background: #fff;
  }
}
</style>
