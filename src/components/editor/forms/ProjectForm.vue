<template>
  <div class="module-form">
    <div v-for="(item, idx) in items" :key="idx" class="entry-card">
      <div class="entry-header">
        <span class="entry-label">{{ item.name || `项目经历 ${idx + 1}` }}</span>
        <el-button text type="danger" @click="removeItem(idx)">删除</el-button>
      </div>

      <el-form label-position="top">
        <el-form-item label="项目名称">
          <el-input v-model="item.name" placeholder="项目名称" />
        </el-form-item>
        <el-form-item label="担任角色">
          <el-input v-model="item.role" placeholder="项目负责人 / 核心开发" />
        </el-form-item>
        <el-form-item label="技术栈">
          <el-select
            v-model="item.techStack"
            multiple
            filterable
            allow-create
            default-first-option
            no-data-text="输入后回车添加"
            placeholder="输入技术并回车，例如：Spring Boot"
            style="width: 100%"
          >
          </el-select>
        </el-form-item>
        <el-form-item label="项目链接">
          <el-input v-model="item.url" placeholder="https://github.com/..." />
        </el-form-item>
        <el-form-item label="项目亮点">
          <div v-for="(h, i) in (item.highlights || [])" :key="i" class="list-line">
            <KeywordInput v-model="item.highlights[i]" :suggestions="KW.highlight" placeholder="例如：支撑 10W+ 用户，日请求量 200W" />
            <el-button text type="danger" :icon="Delete" @click="item.highlights.splice(i, 1)" />
          </div>
          <el-button size="small" :icon="Plus" @click="addHighlight(item)">添加亮点</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-button class="add-entry" :icon="Plus" @click="addItem">添加项目经历</el-button>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Plus, Delete } from '@element-plus/icons-vue'
import { useEditorStore } from '@/stores/editor'
import KeywordInput from '@/components/editor/KeywordInput.vue'
import { KEYWORD_LIB as KW } from '@/constants/keywords'

const store = useEditorStore()
const items = computed(() => store.modules['4']?.items || [])

function addItem() {
  store.modules['4'].items.push({
    name: '',
    role: '',
    techStack: [],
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
