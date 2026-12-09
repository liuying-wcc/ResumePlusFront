<template>
  <AppBox class="admin-content">
    <AppBox class="page-body">
      <AppBox class="page-header">
        <AppHeading as="h1" class="page-title">管理员管理</AppHeading>
        <el-button type="primary" :icon="Plus" @click="openCreate">创建管理员</el-button>
      </AppBox>

      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="仅超级管理员可创建/管理子管理员，职能决定其可见的后台模块"
        class="tip-alert"
      />

      <AdminFilterBar
        v-model="filters"
        :fields="filterFields"
        search-label="管理员"
        placeholder="搜索登录名或显示名"
        @reset="resetFilters"
      />
      <el-text tag="p" class="component-text admin-result-count" role="status">共 {{ filteredList.length }} 位管理员</el-text>
      <el-table v-loading="loading" :data="filteredList" empty-text="暂无管理员">
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="username" label="登录名" min-width="120" />
        <el-table-column prop="realName" label="显示名" min-width="120">
          <template #default="{ row }">{{ row.realName || '-' }}</template>
        </el-table-column>
        <el-table-column label="职能" width="140">
          <template #default="{ row }">
            <el-tag :type="typeTag(row.adminType)" size="small">{{
              typeText(row.adminType)
            }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="170">
          <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="150">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button
              link
              type="danger"
              :disabled="row.userId === myId"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </AppBox>

    <!-- 创建/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="editing ? '编辑管理员' : '创建管理员'" width="460px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item v-if="!editing" label="登录名" prop="username">
          <el-input v-model="form.username" placeholder="管理员登录账号" maxlength="20" />
        </el-form-item>
        <el-form-item label="密码" :prop="editing ? '' : 'password'">
          <el-input
            v-model="form.password"
            type="password"
            :placeholder="editing ? '留空则不修改密码' : '设置密码（6-20 位）'"
            maxlength="20"
            show-password
          />
        </el-form-item>
        <el-form-item label="显示名">
          <el-input v-model="form.realName" placeholder="可选，默认取登录名" maxlength="20" />
        </el-form-item>
        <el-form-item label="职能" prop="adminType">
          <el-select v-model="form.adminType" placeholder="选择职能" style="width: 100%">
            <el-option v-for="t in typeOptions" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
        </el-form-item>
        <el-text tag="p" v-if="editing && form.adminType !== 0" class="component-text form-tip">
          保存后该管理员将只能访问其职能对应的后台模块
        </el-text>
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
import { getAdmins, createAdmin, updateAdmin, deleteAdmin } from '@/api/admin'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const myId = authStore.userInfo?.userId

const typeOptions = [
  { value: 0, label: '超级管理员（全部 + 管理子管理员）' },
  { value: 1, label: '内容运营（模板/字典/用户管理）' },
  { value: 2, label: '审核专员（企业审核/职位管理）' },
  { value: 3, label: '数据分析师（仅查看仪表盘）' },
]

const typeText = (t) =>
  ({ 0: '超级管理员', 1: '内容运营', 2: '审核专员', 3: '数据分析师' })[t] || '-'
const typeTag = (t) => ({ 0: 'danger', 1: 'warning', 2: 'success', 3: 'info' })[t] || 'info'

const loading = ref(false)
const saving = ref(false)
const list = ref([])
const filters = ref({ keyword: '', adminType: '' })
const filterFields = [{ key: 'adminType', label: '管理员职能', options: typeOptions }]
const filteredList = computed(() =>
  list.value.filter((item) => {
    const keyword = filters.value.keyword.trim().toLowerCase()
    return (
      (!keyword ||
        [item.username, item.realName].some((value) =>
          String(value || '')
            .toLowerCase()
            .includes(keyword),
        )) &&
      (filters.value.adminType === '' || item.adminType === filters.value.adminType)
    )
  }),
)
function resetFilters() {
  filters.value = { keyword: '', adminType: '' }
}
const dialogVisible = ref(false)
const editing = ref(false)
const formRef = ref(null)
const form = reactive({ id: null, username: '', password: '', realName: '', adminType: null })

const rules = {
  username: [{ required: true, message: '请输入登录名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度为 6-20 位', trigger: 'blur' },
  ],
  adminType: [{ required: true, message: '请选择职能', trigger: 'change' }],
}

onMounted(load)

async function load() {
  loading.value = true
  try {
    const res = await getAdmins()
    if (res.code === 200) list.value = res.data
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editing.value = false
  Object.assign(form, { id: null, username: '', password: '', realName: '', adminType: null })
  dialogVisible.value = true
}

function openEdit(row) {
  editing.value = true
  Object.assign(form, {
    id: row.id,
    username: row.username,
    password: '',
    realName: row.realName || '',
    adminType: row.adminType,
  })
  dialogVisible.value = true
}

async function handleSave() {
  // 编辑时密码可留空，跳过 password 必填校验
  const valid = editing.value
    ? await formRef.value?.validateField(['realName']).catch(() => false)
    : await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload = {
      username: form.username,
      password: form.password || undefined,
      realName: form.realName || undefined,
      adminType: form.adminType,
    }
    const res = editing.value ? await updateAdmin(form.id, payload) : await createAdmin(payload)
    if (res.code === 200) {
      ElMessage.success('保存成功')
      dialogVisible.value = false
      await load()
    }
  } finally {
    saving.value = false
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除管理员「${row.username}」吗？`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  await deleteAdmin(row.id)
  ElMessage.success('删除成功')
  await load()
}

function formatTime(t) {
  if (!t) return '-'
  return String(t).replace('T', ' ').slice(0, 16)
}
</script>

<style scoped>
.tip-alert {
  margin-bottom: 16px;
}

.form-tip {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--color-text-muted);
}
</style>
