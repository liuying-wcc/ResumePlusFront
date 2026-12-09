<template>
  <AppBox class="module-form">
    <AppBox v-for="(item, idx) in items" :key="idx" class="entry-card">
      <AppBox class="entry-header">
        <el-text v-if="item.company?.trim()" class="component-text entry-label">{{ item.company }}</el-text>
        <el-button text type="danger" @click="removeItem(idx)">删除</el-button>
      </AppBox>

      <el-form label-position="top">
        <el-form-item label="公司名称">
          <el-input v-model="item.company" placeholder="公司名称" />
        </el-form-item>
        <el-form-item label="职位">
          <el-input v-model="item.position" placeholder="Java 开发工程师" />
        </el-form-item>
        <el-form-item label="在职时间">
          <AppBox class="date-row">
            <el-date-picker
              v-model="item.startDate"
              type="month"
              value-format="YYYY-MM"
              placeholder="开始时间"
            />
            <el-text class="component-text date-sep">至</el-text>
            <el-date-picker
              v-model="item.endDate"
              type="month"
              value-format="YYYY-MM"
              placeholder="结束时间"
            />
          </AppBox>
        </el-form-item>
        <el-form-item label="工作描述">
          <RichTextEditor v-model="item.description" placeholder="工作描述" />
        </el-form-item>
      </el-form>
    </AppBox>

    <el-button class="add-entry" :icon="Plus" @click="addItem">添加工作经历</el-button>
  </AppBox>
</template>

<script setup>
import { computed } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { useEditorStore } from '@/stores/editor'
import RichTextEditor from '@/components/editor/RichTextEditor.vue'

const store = useEditorStore()
const items = computed(() => store.modules['2']?.items || [])

function addItem() {
  store.modules['2'].items.push({
    company: '',
    position: '',
    startDate: '',
    endDate: '',
    description: '',
  })
}

function removeItem(idx) {
  store.modules['2'].items.splice(idx, 1)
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

.date-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.date-row :deep(.el-date-editor) {
  flex: 1;
  min-width: 0;
  width: 0;
}

.date-sep {
  color: var(--color-text-muted);
}

.add-entry {
  width: 100%;
  border-style: dashed;
}
</style>
