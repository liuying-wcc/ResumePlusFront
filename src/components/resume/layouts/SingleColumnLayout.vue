<template>
  <ResumeHeader :basic="data.basic" :header-style="config.headerStyle" :options="config.options" :language="config.options.labelLanguage" />
  <ResumeSections :data="data" :config="config" :types="config.sectionOrder" />
</template>
<script setup>
import ResumeHeader from '../ResumeHeader.vue'
import ResumeSections from '@/components/share/ResumeSections.vue'
defineProps({ data: Object, config: Object })
</script>
