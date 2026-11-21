<template>
  <div class="track-page">
    <ApplicantNav />

    <div class="page-body">
      <div class="page-header">
        <div>
          <p class="eyebrow">EVERY STEP COUNTS</p>
          <h1 class="page-title">每一次投递，都有迹可循。</h1>
          <p class="section-description">关注回应与面试安排，从容准备下一步。</p>
        </div>
      </div>

      <div v-loading="loading">
        <el-empty
          v-if="!loading && list.length === 0"
          description="还没有投递记录，去职位广场看看吧"
        >
          <el-button type="primary" @click="$router.push('/applicant/jobs')">去职位广场</el-button>
        </el-empty>

        <div v-else class="track-list">
          <div v-for="app in list" :key="app.id" class="track-card" @click="openDetail(app.id)">
            <div class="track-head">
              <span class="track-job">{{ app.jobTitle }}</span>
              <el-tag :type="statusTagType(app.status)" size="small">{{
                statusText(app.status)
              }}</el-tag>
            </div>
            <div class="track-company">{{ app.companyName }}</div>
            <div class="track-time">投递于 {{ formatTime(app.createTime) }}</div>
          </div>
        </div>

        <div v-if="total > pageSize" class="pagination-wrap">
          <el-pagination
            v-model:current-page="page"
            :page-size="pageSize"
            :total="total"
            layout="prev, pager, next"
            @current-change="load"
          />
        </div>
      </div>
    </div>

    <!-- 投递详情 -->
    <el-dialog v-model="detailVisible" title="投递详情" width="min(520px, 92vw)">
      <template v-if="detail">
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="职位">{{ detail.jobTitle }}</el-descriptions-item>
          <el-descriptions-item label="企业">{{ detail.companyName }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="statusTagType(detail.status)" size="small">{{
              statusText(detail.status)
            }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item v-if="detail.feedbackMsg" label="反馈">
            <span class="feedback-text">{{ detail.feedbackMsg }}</span>
          </el-descriptions-item>
        </el-descriptions>

        <div class="interview-block">
          <div class="block-title">面试安排</div>
          <template v-if="detail.interviews?.length">
            <div v-for="iv in detail.interviews" :key="iv.id" class="interview-item">
              <el-icon class="cal-icon"><Calendar /></el-icon>
              <div>
                <div>{{ formatTime(iv.interviewTime) }} · {{ iv.location || '待定' }}</div>
                <div class="interview-sub">
                  {{ iv.interviewer || '面试官待定' }}
                  <el-tag size="small" :type="ivStatusTagType(iv.status)">{{
                    ivStatusText(iv.status)
                  }}</el-tag>
                  <span v-if="iv.remark" class="iv-remark">{{ iv.remark }}</span>
                </div>
              </div>
            </div>
          </template>
          <p v-else class="no-interview">暂无面试安排</p>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Calendar } from '@element-plus/icons-vue'
import ApplicantNav from '@/components/applicant/ApplicantNav.vue'
import { getMyApplications, getApplicationDetail } from '@/api/application'

const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)

const detailVisible = ref(false)
const detail = ref(null)

onMounted(load)

async function load() {
  loading.value = true
  try {
    const res = await getMyApplications({ page: page.value, size: pageSize.value })
    if (res.code === 200) {
      list.value = res.data.records
      total.value = res.data.total
    }
  } finally {
    loading.value = false
  }
}

async function openDetail(id) {
  const res = await getApplicationDetail(id)
  if (res.code === 200) {
    detail.value = res.data
    detailVisible.value = true
  }
}

function statusText(s) {
  return { 1: '已投递', 2: '筛选中', 3: '面试中', 4: '已录用', 5: '不合适' }[s] || '-'
}

function statusTagType(s) {
  return { 1: 'info', 2: 'warning', 3: 'primary', 4: 'success', 5: 'danger' }[s] || 'info'
}

function ivStatusText(s) {
  return { 0: '待面试', 1: '已完成', 2: '已取消' }[s] || '-'
}

function ivStatusTagType(s) {
  return { 0: 'warning', 1: 'success', 2: 'info' }[s] || 'info'
}

function formatTime(t) {
  if (!t) return '-'
  return String(t).replace('T', ' ').slice(0, 16)
}
</script>

<style scoped>
.track-page {
  min-height: 100vh;
  background: var(--color-background);
}

.page-body {
  max-width: 1080px;
  margin: 0 auto;
  padding: 24px;
}

.page-title {
  margin: 0 0 16px;
  font-size: 22px;
  color: var(--color-text);
}

.track-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.track-card {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  border: 1px solid var(--color-border);
  cursor: pointer;
  transition: box-shadow 0.2s;
}

.track-card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
}

.track-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.track-job {
  flex: 1;
  min-width: 0;
  margin-right: 8px;
  font-weight: 600;
  font-size: 15px;
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.track-company {
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-bottom: 4px;
}

.track-time {
  font-size: 12px;
  color: var(--color-text-muted);
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.feedback-text {
  color: var(--color-danger);
}

.interview-block {
  margin-top: 16px;
}

.block-title {
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: 8px;
}

.interview-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid var(--color-surface-muted);
  font-size: 13px;
  color: var(--color-text-secondary);
}

.cal-icon {
  color: var(--color-primary);
  margin-top: 2px;
}

.interview-sub {
  margin-top: 2px;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.iv-remark {
  color: var(--color-text-muted);
}

.no-interview {
  color: var(--color-text-muted);
  font-size: 13px;
}
</style>
