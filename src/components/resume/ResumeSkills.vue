<template>
  <AppBox class="resume-skills rich-content" v-html="resumeHtml(skillsToHtml(items))"></AppBox>
</template>

<script setup>
import { resumeHtml } from '@/utils/sanitize'
import { skillsToHtml } from '@/utils/skills'
defineProps({ items: { type: Array, default: () => [] } })
</script>
