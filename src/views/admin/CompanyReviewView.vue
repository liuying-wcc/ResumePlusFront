<template>
  <AppBox class="admin-content">
    <AppBox class="page-body">
      <AppBox class="page-header">
        <AppBox>
          <AppHeading as="h1" class="page-title">企业审核</AppHeading>
          <el-text tag="p" class="component-text page-description">核验企业认证申请，按行业与企业规模筛选审核记录。</el-text>
        </AppBox>
      </AppBox>

      <AdminFilterBar
        v-model="filters"
        :fields="filterFields"
        search-label="企业名称"
        placeholder="搜索企业名称"
        @search="search"
        @reset="reset"
      />
      <el-text tag="p" class="component-text admin-result-count" role="status">共 {{ total }} 条记录</el-text>

      <el-table v-loading="loading" :data="list" empty-text="暂无企业">
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="companyName" label="企业名称" min-width="150" />
        <el-table-column label="行业" width="120">
          <template #default="{ row }">{{ dictLabel('industry', row.industry) || '-' }}</template>
        </el-table-column>
        <el-table-column label="规模" width="100">
          <template #default="{ row }">{{
            dictLabel('company_scale', row.companyScale) || '-'
          }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.authStatus)" size="small">{{
              statusText(row.authStatus)
            }}</el-tag>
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
            <el-text class="component-text" v-else>-</el-text>
          </template>
        </el-table-column>
      </el-table>

      <AppBox v-if="total > pageSize" class="pagination-wrap">
        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next"
          @current-change="load"
        />
      </AppBox>
    </AppBox>
  </AppBox>
</template>

<script setup>
import { onMounted, computed } from 'vue'
import AdminFilterBar from '@/components/admin/AdminFilterBar.vue'
import { useAdminList } from '@/composables/useAdminList'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAdminCompanies, reviewCompany } from '@/api/admin'
import { useDictStore } from '@/stores/dict'

const dictStore = useDictStore()
const dictLabel = (t, c) => dictStore.dictLabel(t, c)

const { filters, list, total, page, pageSize, loading, load, search, reset } = useAdminList(
  (params) => getAdminCompanies({ ...params, status: params.status ?? -1 }),
  { keyword: '', status: 1, industry: '', companyScale: '' },
)
const filterFields = computed(() => [
  {
    key: 'status',
    label: '审核状态',
    options: [
      { value: 0, label: '未认证' },
      { value: 1, label: '待审核' },
      { value: 2, label: '已认证' },
      { value: 3, label: '已驳回' },
    ],
  },
  {
    key: 'industry',
    label: '所属行业',
    options: dictStore
      .dictOptions('industry')
      .map((item) => ({ value: item.code, label: item.label })),
  },
  {
    key: 'companyScale',
    label: '企业规模',
    options: dictStore
      .dictOptions('company_scale')
      .map((item) => ({ value: item.code, label: item.label })),
  },
])

onMounted(() => {
  dictStore.ensureLoaded()
  load()
})

function statusText(s) {
  return { 0: '未认证', 1: '待审核', 2: '已认证', 3: '已驳回' }[s] || '-'
}

function statusTagType(s) {
  return { 1: 'warning', 2: 'success', 3: 'danger' }[s] || 'info'
}

async function approve(row) {
  try {
    await ElMessageBox.confirm(`确定通过「${row.companyName}」的认证吗？`, '审核通过', {
      type: 'success',
    })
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
      inputPlaceholder: '如：营业执照不清晰',
      confirmButtonText: '驳回',
      cancelButtonText: '取消',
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
