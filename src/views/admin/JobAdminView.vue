<template>
  <AppBox class="admin-content">
    <AppBox class="page-body">
      <AppBox class="page-header">
        <AppBox>
          <AppHeading as="h1" class="page-title">职位管理</AppHeading>
          <el-text tag="p" class="component-text page-description">查看全站招聘职位，按招聘状态与职位类型快速定位。</el-text>
        </AppBox>
      </AppBox>

      <AdminFilterBar
        v-model="filters"
        :fields="filterFields"
        search-label="职位名称"
        placeholder="搜索职位名称"
        @search="search"
        @reset="reset"
      />
      <el-text tag="p" class="component-text admin-result-count" role="status">共 {{ total }} 条记录</el-text>

      <el-table v-loading="loading" :data="list" empty-text="暂无职位">
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="title" label="职位名称" min-width="140" />
        <el-table-column label="职位类型" width="110"
          ><template #default="{ row }">{{
            { 1: '应届生', 2: '社招', 3: '实习', 4: '兼职', 5: '海外' }[row.jobType] || '-'
          }}</template></el-table-column
        >
        <el-table-column prop="companyName" label="企业" min-width="140" />
        <el-table-column prop="salaryRange" label="薪资" width="110" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" size="small">{{
              statusText(row.status)
            }}</el-tag>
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
import { onMounted } from 'vue'
import AdminFilterBar from '@/components/admin/AdminFilterBar.vue'
import { useAdminList } from '@/composables/useAdminList'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAdminJobs, updateAdminJobStatus } from '@/api/admin'

const { filters, list, total, page, pageSize, loading, load, search, reset } = useAdminList(
  getAdminJobs,
  { keyword: '', status: '', jobType: '' },
)
const filterFields = [
  {
    key: 'status',
    label: '职位状态',
    options: [
      { value: 1, label: '招聘中' },
      { value: 0, label: '已下架' },
      { value: 2, label: '已暂停' },
    ],
  },
  {
    key: 'jobType',
    label: '职位类型',
    options: [
      { value: 1, label: '应届生' },
      { value: 2, label: '社招' },
      { value: 3, label: '实习' },
      { value: 4, label: '兼职' },
      { value: 5, label: '海外' },
    ],
  },
]

onMounted(load)

function statusText(s) {
  return { 0: '已下架', 1: '招聘中', 2: '已暂停' }[s] || '-'
}

function statusTagType(s) {
  return s === 1 ? 'success' : s === 2 ? 'warning' : 'info'
}

async function toggle(row) {
  const next = row.status === 1 ? 0 : 1
  try {
    await ElMessageBox.confirm(
      `确定${next === 0 ? '下架' : '恢复'}职位「${row.title}」吗？`,
      '确认操作',
      { type: 'warning' },
    )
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
