<template><div class="rich-content" v-html="sanitizeHtml(item.content, true)"></div></template>
<script setup>
import { sanitizeHtml } from '@/utils/sanitize'
defineProps({ item: { type: Object, required: true } })
</script>
