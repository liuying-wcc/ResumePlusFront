<template>
  <RichItemListForm
    :module-type="MODULE_TYPE.HONORS"
    title="荣誉与证书"
    add-label="添加荣誉"
    pick-category="honors"
    placeholder="填写奖项或证书名称、获奖时间及必要说明…"
    hint="可填写奖学金、竞赛奖项、职业资格证书或荣誉称号，每条单独管理便于调整顺序。"
    @pick-material="emit('pick-material', $event)"
  />
</template>

<script setup>
import { MODULE_TYPE } from '@/models/resume'
import RichItemListForm from './RichItemListForm.vue'

const emit = defineEmits(['pick-material'])
</script>
