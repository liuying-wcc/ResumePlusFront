<template>
  <div class="module-form">
    <div v-for="(item, idx) in items" :key="idx" class="entry-card">
      <div class="entry-header">
        <span v-if="item.school?.trim()" class="entry-label">{{ item.school }}</span>
        <el-button text type="danger" @click="removeItem(idx)">删除</el-button>
      </div>

      <el-form label-position="top">
        <el-form-item label="学校名称">
          <el-input v-model="item.school" placeholder="学校名称" />
        </el-form-item>
        <div class="education-details">
          <el-form-item label="专业" class="major-field">
            <el-input v-model="item.major" placeholder="专业名称" />
          </el-form-item>
          <el-form-item label="学历">
            <el-select v-model="item.degree" placeholder="学历">
              <el-option v-for="d in degreeOptions" :key="d.code" :label="d.label" :value="d.label" />
            </el-select>
          </el-form-item>
          <el-form-item label="学习形式">
            <el-select v-model="item.studyType" placeholder="学习形式">
              <el-option v-for="d in studyOptions" :key="d.code" :label="d.label" :value="d.label" />
            </el-select>
          </el-form-item>
        </div>
        <el-form-item label="在读时间">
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
      </el-form>
    </div>

    <el-button class="add-entry" :icon="Plus" @click="addItem">添加教育经历</el-button>
    <el-form label-position="top" class="education-honors">
      <el-form-item label="荣誉奖项">
        <RichTextEditor v-model="education.honors" placeholder="荣誉奖项" />
      </el-form-item>
    </el-form>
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
const education = computed(() => store.modules['3'] || {})

const studyOptions = computed(() => dictStore.dictOptions('study_type'))
const degreeOptions = computed(() => dictStore.dictOptions('degree'))

onMounted(() => dictStore.ensureLoaded())

function addItem() {
  store.modules['3'].items.push({
    school: '',
    major: '',
    degree: '',
    studyType: '',
    startDate: '',
    endDate: '',
  })
}

function removeItem(idx) {
  store.modules['3'].items.splice(idx, 1)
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

.education-details {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) repeat(2, minmax(0, 1fr));
  gap: 0 12px;
}
.education-details :deep(.el-form-item) {
  min-width: 0;
}
.education-details :deep(.el-select) {
  width: 100%;
}
@container resume-form (max-width: 700px) {
  .education-details {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .major-field {
    grid-column: 1 / -1;
  }
}

.date-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.date-row :deep(.el-date-editor) {
  flex: 1;
  width: 0;
  min-width: 0;
}

.date-sep {
  color: var(--color-text-muted);
}

.add-entry {
  width: 100%;
  border-style: dashed;
}

.education-honors {
  margin-top: 24px;
}
</style>
