<template>
  <AppBox class="job-page">
    <RecruiterNav />

    <AppBox class="page-body">
      <AppBox class="page-header">
        <AppHeading class="page-title">职位管理</AppHeading>
        <el-button type="primary" :icon="Plus" :disabled="authStatus !== 2" @click="$router.push('/recruiter/jobs/new')">
          发布职位
        </el-button>
      </AppBox>

      <!-- 企业未认证引导 -->
      <el-alert
        v-if="authStatus !== 2"
        :type="authStatus === 1 ? 'info' : 'warning'"
        show-icon
        :closable="false"
        class="auth-banner"
      >
        <template #title>
          <el-text class="component-text">{{ authBannerText }}</el-text>
          <el-button v-if="authStatus !== 1" link type="primary" class="auth-link" @click="$router.push('/recruiter/company')">
            去完善企业信息
          </el-button>
        </template>
      </el-alert>

      <AppBox class="job-table-wrap">
        <el-table v-loading="loading" :data="jobs" empty-text="还没有职位，点击右上角「发布职位」开始">
          <el-table-column prop="title" label="职位名称" min-width="160">
            <template #default="{ row }">
              <el-text class="component-text job-title">{{ row.title }}</el-text>
            </template>
          </el-table-column>
          <el-table-column label="招聘类型" width="100">
            <template #default="{ row }">{{ jobTypeMap[row.jobType] || '-' }}</template>
          </el-table-column>
          <el-table-column prop="salaryRange" label="薪资" width="120">
            <template #default="{ row }">{{ row.salaryRange || '-' }}</template>
          </el-table-column>
          <el-table-column prop="city" label="城市" width="100">
            <template #default="{ row }">{{ row.city || '-' }}</template>
          </el-table-column>
          <el-table-column label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="statusTagType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="更新时间" width="160">
            <template #default="{ row }">{{ formatTime(row.updateTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="210" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="toggleStatus(row)">
                {{ row.status === 1 ? '下架' : '上架' }}
              </el-button>
              <el-button link @click="$router.push(`/recruiter/jobs/${row.id}/edit`)">编辑</el-button>
              <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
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
  </AppBox>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import RecruiterNav from '@/components/recruiter/RecruiterNav.vue'
import { getJobs, deleteJob, updateJobStatus } from '@/api/job'
import { getMyCompany } from '@/api/company'

const jobTypeMap = { 1: '校招', 2: '社招', 3: '实习', 4: '兼职', 5: '海外' }

const jobs = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)

// 企业认证状态：0=未认证 1=审核中 2=已认证 3=被驳回
const company = ref(null)
const authStatus = computed(() => company.value?.authStatus ?? 0)
const authBannerText = computed(() => {
  if (authStatus.value === 1) return '企业认证审核中，审核通过后才能发布职位'
  if (authStatus.value === 3) return `企业认证被驳回：${company.value?.rejectReason || '未填写原因'}`
  return '请先完善企业信息并通过认证，才能发布职位'
})

onMounted(async () => {
  load()
  const res = await getMyCompany()
  if (res.code === 200 && res.data) company.value = res.data
  else company.value = null
})

async function load() {
  loading.value = true
  try {
    const res = await getJobs({ page: page.value, size: pageSize.value })
    if (res.code === 200) {
      jobs.value = res.data.records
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

async function toggleStatus(row) {
  const next = row.status === 1 ? 0 : 1
  await updateJobStatus(row.id, { status: next })
  ElMessage.success(next === 1 ? '已上架' : '已下架')
  load()
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除「${row.title}」吗？`, '删除确认', {
      type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消',
    })
  } catch {
    return
  }
  await deleteJob(row.id)
  ElMessage.success('删除成功')
  load()
}

function formatTime(t) {
  if (!t) return '-'
  return String(t).replace('T', ' ').slice(0, 16)
}
</script>

<style scoped>
.job-page {
  min-height: 100vh;
  background: var(--color-background);
}

.page-body {
  max-width: 1080px;
  margin: 0 auto;
  padding: 28px 24px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-title {
  margin: 0;
  font-size: 22px;
  color: var(--color-text);
}

.auth-banner {
  margin-bottom: 16px;
}

.auth-link {
  margin-left: 8px;
}

.job-table-wrap {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
}

.job-title {
  font-weight: 500;
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}
</style>
