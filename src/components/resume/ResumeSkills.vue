<template>
  <div class="resume-skills rich-content" v-html="sanitizeHtml(skillsToHtml(items), true)"></div>
</template>

<script setup>
import { sanitizeHtml } from '@/utils/sanitize'
import { skillsToHtml } from '@/utils/skills'
defineProps({ items: { type: Array, default: () => [] } })
</script>
