<template>
  <AppBox as="aside" class="resume-sidebar">
    <ResumeHeader :basic="data.basic" :header-style="config.headerStyle" :options="config.options" :language="config.options.labelLanguage" />
  </AppBox>
  <AppBox class="resume-main"><ResumeSections :data="data" :config="config" :types="config.sectionOrder" /></AppBox>
</template>
<script setup>
import ResumeHeader from '../ResumeHeader.vue'
import ResumeSections from '@/components/share/ResumeSections.vue'
defineProps({ data: Object, config: Object })
</script>
