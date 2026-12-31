<template>
  <div v-if="row" class="custom-module-form">
    <ModuleFormHeader :title="row.moduleData.title?.trim() || '自定义模块'">
      <template #actions>
        <el-button
          text
          size="small"
          class="subtle-danger-btn"
          :disabled="store.structuralBusy"
          @click="remove"
        >
          删除模块
        </el-button>
      </template>
    </ModuleFormHeader>

    <el-form label-position="top" class="custom-fields" @submit.prevent>
      <el-form-item label="模块标题" :error="titleError">
        <KeywordInput
          v-model="row.moduleData.title"
          :suggestions="KW.customTitle"
          placeholder="输入模块名称"
        />
      </el-form-item>
      <el-form-item label="内容">
        <RichTextEditor v-model="row.moduleData.content" placeholder="填写模块内容" />
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { ElMessageBox, ElMessage } from 'element-plus'
import { useEditorStore } from '@/stores/editor'
import RichTextEditor from '@/components/editor/RichTextEditor.vue'
import KeywordInput from '@/components/editor/KeywordInput.vue'
import ModuleFormHeader from './ModuleFormHeader.vue'
import { KEYWORD_LIB as KW } from '@/constants/keywords'
import { hasRichText } from '@/utils/sanitize'

const props = defineProps({ moduleId: { type: [Number, String], required: true } })
const store = useEditorStore()
const row = computed(() => store.content.find((item) => item.id === props.moduleId))
const titleError = computed(() => (row.value?.moduleData.title?.trim() ? '' : '请输入模块名称'))

async function remove() {
  try {
    if (hasRichText(row.value.moduleData.content)) {
      await ElMessageBox.confirm('删除后将移除此模块的内容，确定删除？', '删除模块', {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消',
      })
    }
    await store.removeModule(props.moduleId)
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '删除失败')
  }
}
</script>

<style scoped>
.custom-module-form {
  display: flex;
  flex-direction: column;
}
.custom-fields {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}
.custom-fields :deep(.el-form-item) {
  margin-bottom: 0;
}
</style>
