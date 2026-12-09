<template>
  <el-form label-position="top" class="honors-form">
    <el-form-item label="荣誉奖项">
      <RichTextEditor v-model="content" placeholder="填写奖项名称、获奖时间及级别，例如：2025 年 · 国家奖学金" />
    </el-form-item>
    <el-text tag="p" class="component-text form-hint">可填写奖学金、竞赛奖项、荣誉称号等，每项建议单独一行。</el-text>
  </el-form>
</template>

<script setup>
import { computed } from 'vue'
import { useEditorStore } from '@/stores/editor'
import RichTextEditor from '@/components/editor/RichTextEditor.vue'

const store = useEditorStore()
const content = computed({
  get: () => store.modules[8]?.content || '',
  set: value => { if (store.modules[8]) store.modules[8].content = value },
})
</script>

<style scoped>
.honors-form { padding-top: 4px; }
.form-hint { margin: 0; color: var(--color-text-secondary); font-size: 13px; line-height: 1.7; }
</style>
