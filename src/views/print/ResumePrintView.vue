<template>
  <p v-if="error" role="alert">{{ error }}</p>
  <ResumeRender
    ref="renderer"
    v-if="data"
    v-bind="previewData"
    :template-config="data.templateConfig"
  />
</template>

<script setup>
import { nextTick, onBeforeUnmount, ref } from 'vue'
import { readContent, contentProps } from '@/templates/content'
import ResumeRender from '@/components/resume/ResumeRender.vue'

const data = ref(null)
const previewData = ref(null)
const error = ref('')
const renderer = ref(null)

// 数据仅由后端在独立的 Playwright 页面中注入，不通过公开接口读取简历。
window.__renderResume = async (payload) => {
  // 每次注入先撤下旧稿；校验失败时不能继续打印上一份内容。
  data.value = null
  error.value = ''
  await nextTick()
  try {
    previewData.value = contentProps(readContent(payload?.modules))
    data.value = payload
    await nextTick()
    if (!renderer.value) throw new Error('打印渲染器未就绪')
    await renderer.value.whenReady()
  } catch (cause) {
    data.value = null
    previewData.value = null
    error.value = cause.message
    await nextTick()
    throw cause
  }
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
