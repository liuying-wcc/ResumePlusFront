<template>
  <div class="admin-page">
    <AdminNav />

    <div class="page-body">
      <div class="page-header">
        <h2 class="page-title">用户管理</h2>
        <el-input v-model="keyword" placeholder="搜索用户名" clearable style="width: 220px" @keyup.enter="load" @clear="load" />
      </div>

      <el-table v-loading="loading" :data="list" empty-text="暂无用户">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="userName" label="用户名" min-width="140" />
        <el-table-column label="类型" width="120">
          <template #default="{ row }">{{ typeText(row.userType) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small">
              {{ row.status === 1 ? '启用' : '已冻结' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="注册时间" width="170">
          <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.userType !== 3"
              link
              :type="row.status === 1 ? 'danger' : 'success'"
              @click="toggle(row)"
            >
              {{ row.status === 1 ? '冻结' : '解冻' }}
            </el-button>
            <span v-else>-</span>
          </template>
        </el-table-column>
      </el-table>

      <div v-if="total > pageSize" class="pagination-wrap">
        <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next" @current-change="load" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import AdminNav from '@/components/admin/AdminNav.vue'
import { getUsers, updateUserStatus } from '@/api/admin'

const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const keyword = ref('')

onMounted(load)

async function load() {
  loading.value = true
  try {
    const res = await getUsers({ page: page.value, size: pageSize.value, username: keyword.value || undefined })
    if (res.code === 200) {
      list.value = res.data.records
      total.value = res.data.total
    }
  } finally {
    loading.value = false
  }
}

function typeText(t) {
  return { 1: '求职者', 2: '招聘者', 3: '管理员' }[t] || '-'
}

async function toggle(row) {
  const next = row.status === 1 ? 0 : 1
  try {
    await ElMessageBox.confirm(`确定${next === 0 ? '冻结' : '解冻'}用户「${row.userName}」吗？`, '确认操作', { type: 'warning' })
  } catch {
    return
  }
  await updateUserStatus(row.id, { status: next })
  ElMessage.success(next === 0 ? '已冻结' : '已解冻')
  load()
}

function formatTime(t) {
  if (!t) return '-'
  return String(t).replace('T', ' ').slice(0, 16)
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

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}
</style>
