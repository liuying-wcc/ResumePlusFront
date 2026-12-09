<template><AppBox class="rich-content" v-html="resumeHtml(item.content)"></AppBox></template>
<script setup>
import { resumeHtml } from '@/utils/sanitize'
defineProps({ item: { type: Object, required: true } })
</script>
