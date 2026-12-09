<template>
  <AppBox v-if="row" class="module-form">
    <el-form label-position="top">
      <el-form-item label="模块标题" :error="titleError">
        <KeywordInput
          v-model="row.moduleData.title"
          :suggestions="KW.customTitle"
          placeholder="输入模块名称"
        />
      </el-form-item>
      <el-form-item label="内容"
        ><RichTextEditor v-model="row.moduleData.content" placeholder="填写模块内容"
      /></el-form-item>
    </el-form>
    <el-button type="danger" plain :disabled="store.structuralBusy" @click="remove"
      >删除模块</el-button
    >
  </AppBox>
</template>
<script setup>
import { computed } from 'vue'
import { ElMessageBox, ElMessage } from 'element-plus'
import { useEditorStore } from '@/stores/editor'
import RichTextEditor from '@/components/editor/RichTextEditor.vue'
import KeywordInput from '@/components/editor/KeywordInput.vue'
import { KEYWORD_LIB as KW } from '@/constants/keywords'
import { hasRichText } from '@/utils/sanitize'
const props = defineProps({ moduleId: { type: [Number, String], required: true } })
const store = useEditorStore()
const row = computed(() => store.content.find((row) => row.id === props.moduleId))
const titleError = computed(() =>
  row.value?.moduleData.title?.trim() && [...row.value.moduleData.title.trim()].length <= 30
    ? ''
    : '请输入1至30个字符',
)
async function remove() {
  try {
    if (hasRichText(row.value.moduleData.content))
      await ElMessageBox.confirm('删除后将移除此模块的内容，确定删除？', '删除模块', {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消',
      })
    await store.removeCustom(props.moduleId)
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '删除失败')
  }
}
</script>
