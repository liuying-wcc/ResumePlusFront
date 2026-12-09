<template>
  <ResumeRender
    ref="renderer"
    v-if="data"
    v-bind="previewData"
    :template-config="data.templateConfig"
  />
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { readContent, contentProps } from '@/templates/content'
import ResumeRender from '@/components/share/ResumeRender.vue'

const data = ref(null)
const previewData = computed(() =>
  contentProps(readContent(data.value?.modules || {}, data.value?.templateConfig?.sectionOrder)),
)
const renderer = ref(null)

// 数据仅由后端在独立的 Playwright 页面中注入，不通过公开接口读取简历。
window.__renderResume = async (payload) => {
  data.value = payload
  await nextTick()
  await renderer.value.whenReady()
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
  #vue-inspector-container,
  #__vue-devtools-container__ {
    display: none !important;
  }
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
