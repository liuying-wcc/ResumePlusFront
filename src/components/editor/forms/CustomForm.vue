<template>
  <div class="module-form">
    <p class="form-tip">自由添加任意区块（如：证书、语言能力、兴趣爱好、培训经历、自我评价等），标题 + 富文本内容。</p>

    <div v-for="(item, idx) in items" :key="idx" class="entry-card">
      <div class="entry-header">
        <span class="entry-label">{{ item.title || `自定义区块 ${idx + 1}` }}</span>
        <el-button text type="danger" @click="removeItem(idx)">删除</el-button>
      </div>

      <el-form label-position="top">
        <el-form-item label="区块标题">
          <KeywordInput v-model="item.title" :suggestions="KW.customTitle" placeholder="如：证书 / 语言能力 / 兴趣爱好 / 培训经历" />
        </el-form-item>
        <el-form-item label="内容">
          <RichTextEditor v-model="item.content" placeholder="填写内容，支持加粗 / 列表 / 链接" />
        </el-form-item>
      </el-form>
    </div>

    <el-button class="add-entry" :icon="Plus" @click="addItem">添加自定义区块</el-button>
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
.form-tip {
  margin: 0 0 12px;
  font-size: 12px;
  color: #909399;
}

.entry-card {
  border: 1px solid #ebeef5;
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
  color: #303133;
}

.add-entry {
  width: 100%;
  border-style: dashed;
}
</style>
