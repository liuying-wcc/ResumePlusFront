<template>
  <div class="module-form">
    <div v-for="(item, idx) in items" :key="idx" class="entry-card">
      <div class="entry-header">
        <span class="entry-label">{{ item.company || `工作经历 ${idx + 1}` }}</span>
        <el-button text type="danger" @click="removeItem(idx)">删除</el-button>
      </div>

      <el-form label-position="top">
        <el-form-item label="公司名称">
          <el-input v-model="item.company" placeholder="公司名称" />
        </el-form-item>
        <el-form-item label="职位">
          <el-input v-model="item.position" placeholder="Java 开发工程师" />
        </el-form-item>
        <el-form-item label="在职时间">
          <div class="date-row">
            <el-date-picker
              v-model="item.startDate"
              type="month"
              value-format="YYYY-MM"
              placeholder="开始时间"
            />
            <span class="date-sep">至</span>
            <el-date-picker
              v-model="item.endDate"
              type="month"
              value-format="YYYY-MM"
              placeholder="结束时间"
            />
          </div>
        </el-form-item>
        <el-form-item label="工作描述">
          <KeywordInput
            v-model="item.description"
            :suggestions="KW.workDesc"
            type="textarea"
            :rows="3"
            placeholder="负责的工作内容、使用的技术"
          />
        </el-form-item>
        <el-form-item label="业绩亮点">
          <div v-for="(ach, i) in (item.achievements || [])" :key="i" class="list-line">
            <KeywordInput v-model="item.achievements[i]" :suggestions="KW.highlight" placeholder="例如：将接口响应时间降低 40%" />
            <el-button text type="danger" :icon="Delete" @click="item.achievements.splice(i, 1)" />
          </div>
          <el-button size="small" :icon="Plus" @click="addAchievement(item)">添加亮点</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-button class="add-entry" :icon="Plus" @click="addItem">添加工作经历</el-button>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Plus, Delete } from '@element-plus/icons-vue'
import { useEditorStore } from '@/stores/editor'
import KeywordInput from '@/components/editor/KeywordInput.vue'
import { KEYWORD_LIB as KW } from '@/constants/keywords'

const store = useEditorStore()
const items = computed(() => store.modules['2']?.items || [])

function addItem() {
  store.modules['2'].items.push({
    company: '',
    position: '',
    startDate: '',
    endDate: '',
    description: '',
    achievements: [],
  })
}

function removeItem(idx) {
  store.modules['2'].items.splice(idx, 1)
}

function addAchievement(item) {
  if (!item.achievements) item.achievements = []
  item.achievements.push('')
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

.date-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.date-row :deep(.el-date-editor) {
  flex: 1;
}

.date-sep {
  color: #909399;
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
