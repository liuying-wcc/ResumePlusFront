<template>
  <div class="module-form">
    <div v-for="(item, idx) in items" :key="idx" class="entry-card">
      <div class="entry-header">
        <span class="entry-label">{{ item.school || `教育经历 ${idx + 1}` }}</span>
        <el-button text type="danger" @click="removeItem(idx)">删除</el-button>
      </div>

      <el-form label-position="top">
        <el-form-item label="学校">
          <el-input v-model="item.school" placeholder="学校名称" />
        </el-form-item>
        <el-form-item label="专业">
          <el-select
            v-model="item.major"
            placeholder="选择专业"
            filterable
            allow-create
            default-first-option
            no-data-text="输入专业名后回车"
            style="width: 100%"
          >
            <el-option v-for="d in majorOptions" :key="d.code" :label="d.label" :value="d.label" />
          </el-select>
        </el-form-item>
        <el-form-item label="学历">
          <el-select v-model="item.degree" placeholder="选择学历" style="width: 100%">
            <el-option v-for="d in degreeOptions" :key="d.code" :label="d.label" :value="d.label" />
          </el-select>
        </el-form-item>
        <el-form-item label="就读时间">
          <div class="date-row">
            <el-date-picker
              v-model="item.startDate"
              type="month"
              value-format="YYYY-MM"
              placeholder="入学时间"
            />
            <span class="date-sep">至</span>
            <el-date-picker
              v-model="item.endDate"
              type="month"
              value-format="YYYY-MM"
              placeholder="毕业时间"
            />
          </div>
        </el-form-item>
        <el-form-item label="成绩 / 荣誉">
          <RichTextEditor v-model="item.gpa" placeholder="如：GPA 3.8/4.0、国家奖学金、优秀毕业生（支持加粗/列表）" />
        </el-form-item>
      </el-form>
    </div>

    <el-button class="add-entry" :icon="Plus" @click="addItem">添加教育经历</el-button>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { useEditorStore } from '@/stores/editor'
import { useDictStore } from '@/stores/dict'
import RichTextEditor from '@/components/editor/RichTextEditor.vue'

const store = useEditorStore()
const dictStore = useDictStore()
const items = computed(() => store.modules['3']?.items || [])

const majorOptions = computed(() => dictStore.dictOptions('major'))
const degreeOptions = computed(() => dictStore.dictOptions('degree'))

onMounted(() => dictStore.ensureLoaded())

function addItem() {
  store.modules['3'].items.push({
    school: '',
    major: '',
    degree: '',
    startDate: '',
    endDate: '',
    gpa: '',
  })
}

function removeItem(idx) {
  store.modules['3'].items.splice(idx, 1)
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

.add-entry {
  width: 100%;
  border-style: dashed;
}
</style>
