<template>
  <div class="admin-page">
    <AdminNav />

    <div class="page-body">
      <div class="page-header">
        <h2 class="page-title">企业审核</h2>
        <el-select v-model="status" style="width: 150px" @change="load">
          <el-option :value="1" label="待审核" />
          <el-option :value="2" label="已认证" />
          <el-option :value="3" label="已驳回" />
        </el-select>
      </div>

      <el-table v-loading="loading" :data="list" empty-text="暂无企业">
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="companyName" label="企业名称" min-width="150" />
        <el-table-column label="行业" width="120">
          <template #default="{ row }">{{ dictLabel('industry', row.industry) || '-' }}</template>
        </el-table-column>
        <el-table-column label="规模" width="100">
          <template #default="{ row }">{{ dictLabel('company_scale', row.companyScale) || '-' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.authStatus)" size="small">{{ statusText(row.authStatus) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="驳回原因" min-width="140">
          <template #default="{ row }">{{ row.rejectReason || '-' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <template v-if="row.authStatus === 1">
              <el-button link type="success" @click="approve(row)">通过</el-button>
              <el-button link type="danger" @click="reject(row)">驳回</el-button>
            </template>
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
import { getAdminCompanies, reviewCompany } from '@/api/admin'
import { useDictStore } from '@/stores/dict'

const dictStore = useDictStore()
const dictLabel = (t, c) => dictStore.dictLabel(t, c)

const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const status = ref(1)

onMounted(() => {
  dictStore.ensureLoaded()
  load()
})

async function load() {
  loading.value = true
  try {
    const res = await getAdminCompanies({ status: status.value, page: page.value, size: pageSize.value })
    if (res.code === 200) {
      list.value = res.data.records
      total.value = res.data.total
    }
  } finally {
    loading.value = false
  }
}

function statusText(s) {
  return { 0: '未认证', 1: '认证中', 2: '已认证', 3: '已驳回' }[s] || '-'
}

function statusTagType(s) {
  return { 1: 'warning', 2: 'success', 3: 'danger' }[s] || 'info'
}

async function approve(row) {
  try {
    await ElMessageBox.confirm(`确定通过「${row.companyName}」的认证吗？`, '审核通过', { type: 'success' })
  } catch {
    return
  }
  await reviewCompany(row.id, { status: 2 })
  ElMessage.success('已通过认证')
  load()
}

async function reject(row) {
  let reason
  try {
    const res = await ElMessageBox.prompt('请输入驳回原因', '驳回认证', {
      inputPlaceholder: '如：营业执照不清晰', confirmButtonText: '驳回', cancelButtonText: '取消',
    })
    reason = res.value
  } catch {
    return
  }
  await reviewCompany(row.id, { status: 3, rejectReason: reason })
  ElMessage.success('已驳回')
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

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}
</style>
