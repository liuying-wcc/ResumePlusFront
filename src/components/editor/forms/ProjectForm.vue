<template>
  <AppBox class="module-form">
    <AppBox v-for="(item, idx) in items" :key="idx" class="entry-card">
      <AppBox class="entry-header">
        <el-text v-if="item.name?.trim()" class="component-text entry-label">{{ item.name }}</el-text>
        <el-button text type="danger" @click="removeItem(idx)">删除</el-button>
      </AppBox>

      <el-form label-position="top">
        <el-form-item label="项目名称">
          <el-input v-model="item.name" placeholder="项目名称" />
        </el-form-item>
        <el-form-item label="担任角色">
          <el-input v-model="item.role" placeholder="项目负责人 / 核心开发" />
        </el-form-item>
        <el-form-item label="项目链接">
          <el-input v-model="item.url" placeholder="https://github.com/..." />
        </el-form-item>
        <el-form-item label="项目描述">
          <RichTextEditor v-model="item.description" placeholder="项目描述" />
        </el-form-item>
        <el-form-item label="项目亮点">
          <AppBox v-for="(h, i) in (item.highlights || [])" :key="i" class="list-line">
            <KeywordInput v-model="item.highlights[i]" :suggestions="KW.highlight" placeholder="例如：支撑 10W+ 用户，日请求量 200W" />
            <el-button text type="danger" :icon="Delete" @click="item.highlights.splice(i, 1)" />
          </AppBox>
          <el-button size="small" :icon="Plus" @click="addHighlight(item)">添加亮点</el-button>
        </el-form-item>
      </el-form>
    </AppBox>

    <el-button class="add-entry" :icon="Plus" @click="addItem">添加项目经历</el-button>
  </AppBox>
</template>

<script setup>
import { computed } from 'vue'
import { Plus, Delete } from '@element-plus/icons-vue'
import { useEditorStore } from '@/stores/editor'
import KeywordInput from '@/components/editor/KeywordInput.vue'
import RichTextEditor from '@/components/editor/RichTextEditor.vue'
import { KEYWORD_LIB as KW } from '@/constants/keywords'

const store = useEditorStore()
const items = computed(() => store.modules['4']?.items || [])

function addItem() {
  store.modules['4'].items.push({
    name: '',
    role: '',
    description: '',
    url: '',
    highlights: [],
  })
}

function removeItem(idx) {
  store.modules['4'].items.splice(idx, 1)
}

function addHighlight(item) {
  if (!item.highlights) item.highlights = []
  item.highlights.push('')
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

.list-line {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 8px;
  width: 100%;
}

.add-entry {
  width: 100%;
  border-style: dashed;
}
</style>
