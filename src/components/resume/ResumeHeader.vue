<template><component v-if="!basic.headerHidden" :is="headerComponent" :basic="basic" :options="options" :language="language" :header-style="headerStyle" /></template>
<script setup>
import { computed } from 'vue'
import { HEADER_REGISTRY } from '@/templates/headers'
import LegacyHeader from './headers/LegacyHeader.vue'
const props = defineProps({ basic: Object, options: { type: Object, default: () => ({}) }, language: String, headerStyle: String })
const headerComponent = computed(() => props.options.renderVersion === 2 ? HEADER_REGISTRY[props.options.headerVariant] || LegacyHeader : LegacyHeader)
</script>
