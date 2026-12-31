<template>
  <RichItemListForm
    :module-type="MODULE_TYPE.SUMMARY"
    title="个人总结"
    add-label="添加总结"
    pick-category="summary"
    placeholder="概括你的核心技术背景、工作方式与岗位契合点…"
    @pick-material="emit('pick-material', $event)"
  />
</template>

<script setup>
import { MODULE_TYPE } from '@/models/resume'
import RichItemListForm from './RichItemListForm.vue'

const emit = defineEmits(['pick-material'])
</script>
