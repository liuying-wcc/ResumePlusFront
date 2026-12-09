<template>
  <ResumeRender v-if="route.query.render === '1'" v-bind="renderData" :template-config="current.configJson" />
  <AppBox as="main" v-else class="template-gallery">
    <AppBox as="header" class="gallery-header"><AppBox><el-text tag="p" class="component-text gallery-eyebrow">RESUMEPLUS · TEMPLATE COLLECTION</el-text><AppHeading as="h1">让经历，得到更好的表达。</AppHeading><el-text class="component-text" tag="p">{{ templates.length }} 种专业排版，找到适合你的表达方式。预览内容为虚构示例。</el-text></AppBox><el-button @click="$router.push('/applicant/resumes')">返回简历工作区</el-button></AppBox>
    <TemplatePicker v-model="selected" :templates="templates" can-use-all />
    <AppBox as="section" class="gallery-preview" aria-label="当前模板效果">
      <AppBox class="gallery-caption"><AppHeading>{{ current.name }}</AppHeading><el-text class="component-text" tag="p">{{ current.description }}</el-text></AppBox>
      <ResumePreview :data="sampleData" :config="current.configJson" />
    </AppBox>
  </AppBox>
</template>
<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import TemplatePicker from '@/components/resume/TemplatePicker.vue'
import ResumePreview from '@/components/resume/ResumePreview.vue'
import ResumeRender from '@/components/share/ResumeRender.vue'
import { TEMPLATE_PRESETS } from '@/templates/config'
import { RESUME_DEMO, RESUME_DEMO_EN } from '@/templates/demo'
const route = useRoute()
const templates = TEMPLATE_PRESETS
const selected = ref(TEMPLATE_PRESETS.some(t => t.key === route.query.template) ? route.query.template : 'classic-pro')
const current = computed(() => TEMPLATE_PRESETS.find(t => t.key === selected.value) || TEMPLATE_PRESETS[0])
const sampleData = computed(() => current.value.configJson.options.labelLanguage === 'en' ? RESUME_DEMO_EN : RESUME_DEMO)
const renderData = computed(() => route.query.sample === 'empty' ? {} : route.query.sample === 'long'
  ? { ...RESUME_DEMO, work: Array.from({ length: 8 }, (_, i) => ({ ...RESUME_DEMO.work[0], company: `示例经历 ${i + 1}`, description: RESUME_DEMO.work[0].description.repeat(3) })) }
  : sampleData.value)
</script>
<style scoped>
.template-gallery { max-width: 1280px; margin: auto; padding: 40px 32px; }
.gallery-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; margin-bottom: 32px; }
.gallery-eyebrow { font-size: 11px; letter-spacing: .18em; color: #526b83; }
.gallery-header h1 { font-size: clamp(26px,3vw,40px); letter-spacing: -.03em; color: #19334d; margin: 12px 0; }
.gallery-header p:not(.gallery-eyebrow),.gallery-caption p { color: #526170; line-height: 1.7; font-size: 14px; }
.gallery-preview { margin-top: 36px; padding: 32px; background: #e9eef3; border-radius: 8px; }
.gallery-caption { max-width: 794px; margin: 0 auto 24px; }
.gallery-caption h2 { margin: 0; color: #19334d; font-size: 21px; }
@media(max-width:600px) { .template-gallery { padding: 24px 16px; } .gallery-header { align-items: flex-start; flex-direction: column; } .gallery-preview { padding: 12px; } }
</style>
