<template>
  <div class="module-form">
    <div v-for="(item, idx) in items" :key="idx" class="entry-card">
      <div class="entry-header">
        <span v-if="item.category?.trim()" class="entry-label">{{ item.category }}</span>
        <el-button text type="danger" @click="removeItem(idx)">删除</el-button>
      </div>

      <el-form label-position="top">
        <el-form-item label="分类名称">
          <el-input v-model="item.category" placeholder="后端 / 前端 / 数据库..." />
        </el-form-item>

        <el-form-item label="技能列表">
          <div v-for="(s, i) in (item.skills || [])" :key="i" class="skill-line">
            <KeywordInput v-model="s.name" :suggestions="KW.skills" placeholder="技能名称，例如：Spring Boot" class="skill-name" />
            <el-input-number v-model="s.level" :min="1" :max="5" :step="1" size="small" />
            <el-button text type="danger" :icon="Delete" @click="item.skills.splice(i, 1)" />
          </div>
          <el-button size="small" :icon="Plus" @click="addSkill(item)">添加技能</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-button class="add-entry" :icon="Plus" @click="addItem">添加技能分类</el-button>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Plus, Delete } from '@element-plus/icons-vue'
import { useEditorStore } from '@/stores/editor'
import KeywordInput from '@/components/editor/KeywordInput.vue'
import { KEYWORD_LIB as KW } from '@/constants/keywords'

const store = useEditorStore()
const items = computed(() => store.modules['5']?.items || [])

function addItem() {
  store.modules['5'].items.push({
    category: '',
    skills: [],
  })
}

function removeItem(idx) {
  store.modules['5'].items.splice(idx, 1)
}

function addSkill(item) {
  if (!item.skills) item.skills = []
  item.skills.push({ name: '', level: 3 })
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

.skill-line {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  width: 100%;
}

.skill-name {
  flex: 1;
}

.add-entry {
  width: 100%;
  border-style: dashed;
}
</style>
