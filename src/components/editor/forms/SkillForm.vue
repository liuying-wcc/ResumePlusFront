<template>
  <el-form label-position="top" class="skills-form">
    <el-form-item label="专业技能">
      <RichTextEditor v-model="content" placeholder="填写专业技能，可使用加粗、分段或列表组织内容" />
    </el-form-item>
  </el-form>
</template>

<script setup>
import { computed } from 'vue'
import { useEditorStore } from '@/stores/editor'
import RichTextEditor from '@/components/editor/RichTextEditor.vue'
import { skillsToHtml } from '@/utils/skills'

const store = useEditorStore()
const content = computed({
  get: () => skillsToHtml(store.modules[5]?.items),
  set: value => {
    if (store.modules[5]) store.modules[5].items = [{ content: value }]
  },
})
</script>

<style scoped>
.skills-form { padding-top: 4px; }
</style>
