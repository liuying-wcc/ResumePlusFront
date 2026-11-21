<template>
  <div class="admin-page">
    <AdminNav />

    <div class="page-body">
      <div class="page-header">
        <h2 class="page-title">职位管理</h2>
        <el-input v-model="keyword" placeholder="搜索职位" clearable style="width: 220px" @keyup.enter="load" @clear="load" />
      </div>

      <el-table v-loading="loading" :data="list" empty-text="暂无职位">
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="title" label="职位名称" min-width="140" />
        <el-table-column prop="companyName" label="企业" min-width="140" />
        <el-table-column prop="salaryRange" label="薪资" width="110" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="更新时间" width="160">
          <template #default="{ row }">{{ formatTime(row.updateTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="110" fixed="right">
          <template #default="{ row }">
            <el-button link :type="row.status === 1 ? 'danger' : 'success'" @click="toggle(row)">
              {{ row.status === 1 ? '下架' : '恢复' }}
            </el-button>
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
import { getAdminJobs, updateAdminJobStatus } from '@/api/admin'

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
    const res = await getAdminJobs({ keyword: keyword.value || undefined, page: page.value, size: pageSize.value })
    if (res.code === 200) {
      list.value = res.data.records
      total.value = res.data.total
    }
  } finally {
    loading.value = false
  }
}

function statusText(s) {
  return { 0: '已下架', 1: '招聘中', 2: '已暂停' }[s] || '-'
}

function statusTagType(s) {
  return s === 1 ? 'success' : s === 2 ? 'warning' : 'info'
}

async function toggle(row) {
  const next = row.status === 1 ? 0 : 1
  try {
    await ElMessageBox.confirm(`确定${next === 0 ? '下架' : '恢复'}职位「${row.title}」吗？`, '确认操作', { type: 'warning' })
  } catch {
    return
  }
  await updateAdminJobStatus(row.id, { status: next })
  ElMessage.success('操作成功')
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
