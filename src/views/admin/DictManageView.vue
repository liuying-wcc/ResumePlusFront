<template>
  <AppBox class="admin-content">
    <AppBox class="page-body">
      <AppBox class="page-header">
        <AppHeading as="h1" class="page-title">字典管理</AppHeading>
        <el-button type="primary" :icon="Plus" @click="openCreate()">新增字典项</el-button>
      </AppBox>

      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="字典项供各页面下拉选项使用，修改后全站立即生效；请勿删除仍在使用的键值"
        class="tip-alert"
      />

      <AdminFilterBar
        v-model="filters"
        :fields="filterFields"
        search-label="字典关键词"
        placeholder="搜索键值、显示文本或类型"
        @reset="resetFilters"
      />
      <el-text tag="p" class="component-text admin-result-count" role="status">共 {{ filteredList.length }} 个字典项</el-text>
      <!-- 按类型分组 -->
      <AppBox v-for="group in groups" :key="group.type" class="dict-card">
        <AppBox class="dict-card-header">
          <el-text class="component-text dict-type-name">{{ group.typeName || group.type }}</el-text>
          <el-tag size="small">{{ group.type }}</el-tag>
        </AppBox>
        <el-table :data="group.items" size="small">
          <el-table-column prop="code" label="键值 code" width="180" />
          <el-table-column prop="label" label="显示文本 label" />
          <el-table-column prop="sort" label="排序" width="80" />
          <el-table-column label="启用" width="80">
            <template #default="{ row }">
              <el-tag :type="row.isActive === 1 ? 'success' : 'info'" size="small">
                {{ row.isActive === 1 ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="140">
            <template #default="{ row }">
              <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </AppBox>
      <el-empty v-if="!loading && !groups.length" description="暂无字典数据" />
    </AppBox>

    <!-- 新增/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="editing ? '编辑字典项' : '新增字典项'" width="480px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="字典类型" prop="type">
          <el-select
            v-model="form.type"
            placeholder="选择或输入类型"
            filterable
            allow-create
            :disabled="editing"
            style="width: 100%"
          >
            <el-option v-for="t in typePresets" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="类型名称" prop="typeName">
          <el-input v-model="form.typeName" placeholder="如：所属行业 / 专业" />
        </el-form-item>
        <el-form-item label="键值 code" prop="code">
          <el-input
            v-model="form.code"
            placeholder="英文键，如 internet_ecom"
            :disabled="editing"
          />
        </el-form-item>
        <el-form-item label="显示文本" prop="label">
          <el-input v-model="form.label" placeholder="下拉显示的文字" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" :max="999" />
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="form.isActive" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </AppBox>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import AdminFilterBar from '@/components/admin/AdminFilterBar.vue'
import { Plus } from '@element-plus/icons-vue'
import { getAdminDicts, createDict, updateDict, deleteDict } from '@/api/dict'
import { useDictStore } from '@/stores/dict'

const dictStore = useDictStore()

const loading = ref(false)
const saving = ref(false)
const list = ref([])
const filters = ref({ keyword: '', type: '', isActive: '' })
const filterFields = computed(() => [
  {
    key: 'type',
    label: '字典类型',
    options: [
      ...new Map(
        list.value.map((item) => [
          item.type,
          { value: item.type, label: item.typeName || item.type },
        ]),
      ).values(),
    ],
  },
  {
    key: 'isActive',
    label: '启用状态',
    options: [
      { value: 1, label: '启用' },
      { value: 0, label: '停用' },
    ],
  },
])
const filteredList = computed(() =>
  list.value.filter((item) => {
    const keyword = filters.value.keyword.trim().toLowerCase()
    return (
      (!keyword ||
        [item.code, item.label, item.type, item.typeName].some((value) =>
          String(value || '')
            .toLowerCase()
            .includes(keyword),
        )) &&
      (!filters.value.type || item.type === filters.value.type) &&
      (filters.value.isActive === '' || item.isActive === filters.value.isActive)
    )
  }),
)
function resetFilters() {
  filters.value = { keyword: '', type: '', isActive: '' }
}

const typePresets = [
  { value: 'industry', label: '所属行业' },
  { value: 'major', label: '专业' },
  { value: 'company_scale', label: '公司规模' },
  { value: 'company_type', label: '企业性质' },
  { value: 'degree', label: '学历' },
  { value: 'study_type', label: '学习形式' },
  { value: 'job_degree', label: '学历要求（职位）' },
]

// 按 type 分组展示
const groups = computed(() => {
  const map = {}
  for (const item of filteredList.value) {
    if (!map[item.type]) map[item.type] = { type: item.type, typeName: item.typeName, items: [] }
    map[item.type].items.push(item)
  }
  return Object.values(map)
})

const dialogVisible = ref(false)
const editing = ref(false)
const formRef = ref(null)
const form = reactive({
  id: null,
  type: '',
  typeName: '',
  code: '',
  label: '',
  sort: 0,
  isActive: 1,
})

const rules = {
  type: [{ required: true, message: '请输入字典类型', trigger: 'change' }],
  code: [{ required: true, message: '请输入键值', trigger: 'blur' }],
  label: [{ required: true, message: '请输入显示文本', trigger: 'blur' }],
}

onMounted(load)

async function load() {
  loading.value = true
  try {
    const res = await getAdminDicts()
    if (res.code === 200) list.value = res.data
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editing.value = false
  Object.assign(form, {
    id: null,
    type: '',
    typeName: '',
    code: '',
    label: '',
    sort: 0,
    isActive: 1,
  })
  dialogVisible.value = true
}

function openEdit(row) {
  editing.value = true
  Object.assign(form, {
    id: row.id,
    type: row.type,
    typeName: row.typeName,
    code: row.code,
    label: row.label,
    sort: row.sort ?? 0,
    isActive: row.isActive,
  })
  dialogVisible.value = true
}

async function handleSave() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload = {
      type: form.type,
      typeName: form.typeName || form.type,
      code: form.code,
      label: form.label,
      sort: form.sort,
      isActive: form.isActive,
    }
    const res = editing.value ? await updateDict(form.id, payload) : await createDict(payload)
    if (res.code === 200) {
      ElMessage.success('保存成功')
      dialogVisible.value = false
      await load()
      dictStore.refresh() // 全站下拉立即更新
    }
  } finally {
    saving.value = false
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(
      `确定删除「${row.label}」吗？删除后该选项将从各下拉中消失`,
      '删除确认',
      {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消',
      },
    )
  } catch {
    return
  }
  await deleteDict(row.id)
  ElMessage.success('删除成功')
  await load()
  dictStore.refresh()
}
</script>

<style scoped>
.tip-alert {
  margin-bottom: 16px;
}

.dict-card {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
}

.dict-card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.dict-type-name {
  font-weight: 600;
  font-size: 15px;
  color: var(--color-text);
}
</style>
