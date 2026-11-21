<template>
  <div class="module-form">
    <div v-for="(item, idx) in items" :key="idx" class="entry-card">
      <div class="entry-header">
        <span v-if="item.title?.trim()" class="entry-label">{{ item.title }}</span>
        <el-button text type="danger" @click="removeItem(idx)">删除</el-button>
      </div>

      <el-form label-position="top">
        <el-form-item label="模块标题">
          <KeywordInput v-model="item.title" :suggestions="KW.customTitle" placeholder="如：证书 / 语言能力 / 兴趣爱好 / 培训经历" />
        </el-form-item>
        <el-form-item label="内容">
          <RichTextEditor v-model="item.content" placeholder="内容" />
        </el-form-item>
      </el-form>
    </div>

    <el-button class="add-entry" :icon="Plus" @click="addItem">添加自定义模块</el-button>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { useEditorStore } from '@/stores/editor'
import RichTextEditor from '@/components/editor/RichTextEditor.vue'
import KeywordInput from '@/components/editor/KeywordInput.vue'
import { KEYWORD_LIB as KW } from '@/constants/keywords'

const store = useEditorStore()
const items = computed(() => store.modules['6']?.items || [])

function addItem() {
  store.modules['6'].items.push({ title: '', content: '' })
}

function removeItem(idx) {
  store.modules['6'].items.splice(idx, 1)
}
</script>

<style scoped>
.entry-card {
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 12px 16px;
  margin-bottom: 12px;
  background: #fafbfc;
}

.entry-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.entry-label {
  font-weight: 600;
  color: var(--color-text);
}

.entry-header > .el-button {
  margin-left: auto;
}

.add-entry {
  width: 100%;
  border-style: dashed;
}
</style>
