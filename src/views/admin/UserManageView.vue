<template>
  <AppBox class="admin-content">
    <AppBox class="page-body">
      <AppBox class="page-header">
        <AppBox>
          <AppHeading as="h1" class="page-title">用户管理</AppHeading>
          <el-text tag="p" class="component-text page-description">管理平台账号，查看用户类型与账号状态。</el-text>
        </AppBox>
      </AppBox>

      <AdminFilterBar
        v-model="filters"
        :fields="filterFields"
        search-label="用户名"
        placeholder="搜索用户名"
        @search="search"
        @reset="reset"
      />
      <el-text tag="p" class="component-text admin-result-count" role="status">共 {{ total }} 条记录</el-text>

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
import { onMounted } from 'vue'
import AdminFilterBar from '@/components/admin/AdminFilterBar.vue'
import { useAdminList } from '@/composables/useAdminList'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getUsers, updateUserStatus } from '@/api/admin'

const { filters, list, total, page, pageSize, loading, load, search, reset } = useAdminList(
  (params) => {
    const { keyword, ...rest } = params
    return getUsers({ ...rest, username: keyword })
  },
  { keyword: '', userType: '', status: '' },
)
const filterFields = [
  {
    key: 'userType',
    label: '用户类型',
    options: [
      { value: 1, label: '求职者' },
      { value: 2, label: '招聘者' },
      { value: 3, label: '管理员' },
    ],
  },
  {
    key: 'status',
    label: '账号状态',
    options: [
      { value: 1, label: '启用' },
      { value: 0, label: '已冻结' },
    ],
  },
]

onMounted(load)

function typeText(t) {
  return { 1: '求职者', 2: '招聘者', 3: '管理员' }[t] || '-'
}

async function toggle(row) {
  const next = row.status === 1 ? 0 : 1
  try {
    await ElMessageBox.confirm(
      `确定${next === 0 ? '冻结' : '解冻'}用户「${row.userName}」吗？`,
      '确认操作',
      { type: 'warning' },
    )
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
