<template>
  <RichItemListForm
    :module-type="MODULE_TYPE.SKILL"
    title="专业技能"
    add-label="添加技能"
    pick-category="skills"
    placeholder="填写专业技能描述，可结合加粗突出技术关键词…"
    @pick-material="emit('pick-material', $event)"
  />
</template>

<script setup>
import { MODULE_TYPE } from '@/models/resume'
import RichItemListForm from './RichItemListForm.vue'

const emit = defineEmits(['pick-material'])
</script>
