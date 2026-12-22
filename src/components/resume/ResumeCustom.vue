<template><AppBox class="rich-content" v-html="sanitizeHtml(item.content)"></AppBox></template>
<script setup>
import { sanitizeHtml } from '@/utils/sanitize'
defineProps({ item: { type: Object, required: true } })
</script>
