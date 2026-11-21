<template>
  <div class="admin-page">
    <AdminNav />

    <div class="page-body">
      <div class="page-header">
        <h2 class="page-title">模板管理</h2>
        <el-button type="primary" :icon="Plus" @click="openCreate">新增模板</el-button>
      </div>

      <el-table v-loading="loading" :data="list" empty-text="暂无模板">
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="name" label="模板名称" min-width="140" />
        <el-table-column prop="category" label="分类" width="100" />
        <el-table-column label="付费" width="90">
          <template #default="{ row }">
            <el-tag v-if="row.isPremium" type="warning" size="small">VIP</el-tag>
            <span v-else>免费</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 新增/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑模板' : '新增模板'" width="min(560px, 92vw)">
      <el-form :model="form" label-width="90px">
        <el-form-item label="模板名称" required>
          <el-input v-model="form.name" placeholder="如：简约商务" />
        </el-form-item>
        <div class="form-row">
          <el-form-item label="分类">
            <el-input v-model="form.category" placeholder="商务/简约/校园/科技" />
          </el-form-item>
          <el-form-item label="付费模板">
            <el-switch v-model="form.isPremium" />
          </el-form-item>
        </div>
        <el-form-item label="缩略图">
          <el-input v-model="form.thumbnail" placeholder="缩略图 URL（可选）" />
        </el-form-item>
        <el-form-item label="样式配置">
          <el-input
            v-model="configJsonText"
            type="textarea"
            :rows="8"
            placeholder='JSON 格式，如 {"font":{"family":"...","size":"14px"},"colors":{"primary":"#1f4e79"}}'
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import AdminNav from '@/components/admin/AdminNav.vue'
import { getAdminTemplates, getAdminTemplate, createAdminTemplate, updateAdminTemplate, deleteAdminTemplate } from '@/api/admin'

const list = ref([])
const loading = ref(false)

const dialogVisible = ref(false)
const saving = ref(false)
const editingId = ref(null)
const configJsonText = ref('')
const form = reactive({ name: '', category: '', thumbnail: '', isPremium: false })

onMounted(load)

async function load() {
  loading.value = true
  try {
    const res = await getAdminTemplates()
    if (res.code === 200) list.value = res.data
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  Object.assign(form, { name: '', category: '', thumbnail: '', isPremium: false })
  configJsonText.value = '{}'
  dialogVisible.value = true
}

async function openEdit(row) {
  editingId.value = row.id
  Object.assign(form, { name: row.name, category: row.category || '', thumbnail: row.thumbnail || '', isPremium: row.isPremium })
  const res = await getAdminTemplate(row.id)
  if (res.code === 200) {
    configJsonText.value = JSON.stringify(res.data.configJson || {}, null, 2)
  }
  dialogVisible.value = true
}

async function handleSave() {
  if (!form.name.trim()) return ElMessage.warning('请输入模板名称')
  let configJson
  try {
    configJson = JSON.parse(configJsonText.value || '{}')
  } catch {
    return ElMessage.error('样式配置不是合法 JSON')
  }

  saving.value = true
  try {
    const body = { ...form, configJson }
    const res = editingId.value
      ? await updateAdminTemplate(editingId.value, body)
      : await createAdminTemplate(body)
    if (res.code === 200) {
      ElMessage.success('保存成功')
      dialogVisible.value = false
      load()
    }
  } finally {
    saving.value = false
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除模板「${row.name}」吗？`, '删除确认', { type: 'warning' })
  } catch {
    return
  }
  await deleteAdminTemplate(row.id)
  ElMessage.success('已删除')
  load()
}
</script>

<style scoped>
.admin-page {
  min-height: 100vh;
  background: var(--color-background);
}

.page-body {
  max-width: 1080px;
  margin: 0 auto;
  padding: 24px;
  background: #fff;
  border-radius: 8px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.page-title {
  margin: 0;
  font-size: 22px;
  color: var(--color-text);
}

.form-row {
  display: flex;
  gap: 16px;
}

.form-row .el-form-item {
  flex: 1;
}
</style>
