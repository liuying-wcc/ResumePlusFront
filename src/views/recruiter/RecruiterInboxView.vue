<template>
  <AppBox class="inbox-page">
    <RecruiterNav />

    <AppBox class="page-body">
      <AppBox class="page-header">
        <AppHeading class="page-title">简历接收箱</AppHeading>
        <AppBox class="filter-bar">
          <el-select
            v-model="filterStatus"
            placeholder="全部状态"
            clearable
            style="width: 130px"
            @change="load"
          >
            <el-option :value="1" label="已投递" />
            <el-option :value="2" label="筛选中" />
            <el-option :value="3" label="面试中" />
            <el-option :value="4" label="已录用" />
            <el-option :value="5" label="不合适" />
          </el-select>
          <el-checkbox v-model="filterFavorite" @change="load">仅看人才库</el-checkbox>
        </AppBox>
      </AppBox>

      <el-table v-loading="loading" :data="list" empty-text="暂无收到的投递">
        <el-table-column prop="candidateName" label="候选人" width="140" />
        <el-table-column prop="jobTitle" label="投递职位" min-width="140" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" size="small">{{
              statusText(row.status)
            }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="人才库" width="90">
          <template #default="{ row }">
            <el-icon v-if="row.isFavorite" color="#f56c6c"><StarFilled /></el-icon>
            <el-text class="component-text" v-else>-</el-text>
          </template>
        </el-table-column>
        <el-table-column label="投递时间" width="150">
          <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="90" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row.id)">查看</el-button>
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

    <!-- 投递详情弹窗 -->
    <el-dialog v-model="detailVisible" title="投递详情" width="min(1200px, 96vw)" top="4vh">
      <AppBox v-if="detail" class="detail-wrap">
        <!-- 左侧：候选人 + 操作 -->
        <AppBox class="detail-left">
          <el-descriptions :column="1" border size="small" title="候选人">
            <el-descriptions-item label="姓名">{{
              detail.candidateName || '-'
            }}</el-descriptions-item>
            <el-descriptions-item label="求职意向">{{
              detail.candidateTitle || '-'
            }}</el-descriptions-item>
            <el-descriptions-item label="手机号">{{
              detail.candidatePhone || '-'
            }}</el-descriptions-item>
            <el-descriptions-item label="邮箱">{{
              detail.candidateEmail || '-'
            }}</el-descriptions-item>
          </el-descriptions>

          <AppBox class="action-block">
            <AppBox class="block-title">状态流转</AppBox>
            <el-space wrap>
              <el-button
                size="small"
                :type="detail.status === 2 ? 'primary' : ''"
                @click="setStatus(2)"
                >筛选中</el-button
              >
              <el-button
                size="small"
                :type="detail.status === 3 ? 'primary' : ''"
                @click="setStatus(3)"
                >面试中</el-button
              >
              <el-button
                size="small"
                :type="detail.status === 4 ? 'success' : ''"
                @click="setStatus(4)"
                >已录用</el-button
              >
              <el-button
                size="small"
                :type="detail.status === 5 ? 'danger' : ''"
                @click="setStatus(5)"
                >不合适</el-button
              >
            </el-space>
            <AppBox v-if="detail.status === 5" class="feedback-tip">
              反馈：{{ detail.feedbackMsg || '-' }}
            </AppBox>
          </AppBox>

          <AppBox class="action-block">
            <AppBox class="block-title">人才库</AppBox>
            <el-button size="small" :type="detail.isFavorite ? 'danger' : ''" @click="toggleFav">
              {{ detail.isFavorite ? '取消收藏' : '收藏进人才库' }}
            </el-button>
          </AppBox>

          <AppBox class="action-block">
            <AppBox class="block-title">面试邀约</AppBox>
            <el-form :model="interviewForm" label-width="70px" size="small">
              <el-form-item label="时间">
                <el-date-picker
                  v-model="interviewForm.interviewTime"
                  type="datetime"
                  placeholder="选择时间"
                  style="width: 100%"
                />
              </el-form-item>
              <el-form-item label="地点">
                <el-input v-model="interviewForm.location" placeholder="线上/线下地址" />
              </el-form-item>
              <el-form-item label="面试官">
                <el-input v-model="interviewForm.interviewer" placeholder="面试官姓名" />
              </el-form-item>
              <el-form-item label="备注">
                <el-input v-model="interviewForm.remark" placeholder="备注" />
              </el-form-item>
              <el-button type="primary" size="small" :loading="inviting" @click="handleInvite"
                >发送邀约</el-button
              >
            </el-form>

            <AppBox v-if="detail.interviews?.length" class="interview-list">
              <AppBox v-for="iv in detail.interviews" :key="iv.id" class="interview-row">
                <el-text class="component-text">{{ formatTime(iv.interviewTime) }} · {{ iv.location }}</el-text>
                <el-tag size="small" :type="ivStatusTagType(iv.status)">{{
                  ivStatusText(iv.status)
                }}</el-tag>
                <template v-if="iv.status === 0">
                  <el-button link size="small" type="success" @click="changeInterview(iv, 1)"
                    >完成</el-button
                  >
                  <el-button link size="small" type="info" @click="changeInterview(iv, 2)"
                    >取消</el-button
                  >
                </template>
              </AppBox>
            </AppBox>
          </AppBox>
        </AppBox>

        <!-- 右侧：快照简历 -->
        <AppBox class="detail-right">
          <AppBox class="block-title">投递时简历快照</AppBox>
          <AppBox class="snapshot-box">
            <ResumePreview :data="previewData" :config="detail.snapshotStyle" />
          </AppBox>
        </AppBox>
      </AppBox>
    </el-dialog>
  </AppBox>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { StarFilled } from '@element-plus/icons-vue'
import RecruiterNav from '@/components/recruiter/RecruiterNav.vue'
import { readContent, contentProps } from '@/templates/content'
import ResumePreview from '@/components/resume/ResumePreview.vue'
import {
  getInbox,
  getRecruiterApplicationDetail,
  updateApplicationStatus,
  toggleFavorite,
  createInterview,
  updateInterview,
} from '@/api/application'

const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const filterStatus = ref(null)
const filterFavorite = ref(false)

const detailVisible = ref(false)
const detail = ref(null)
const previewData = computed(() =>
  contentProps(
    readContent(detail.value?.snapshotModules || {}, detail.value?.snapshotStyle?.sectionOrder),
  ),
)
const inviting = ref(false)
const interviewForm = reactive({ interviewTime: null, location: '', interviewer: '', remark: '' })

onMounted(load)

async function load() {
  loading.value = true
  try {
    const res = await getInbox({
      page: page.value,
      size: pageSize.value,
      status: filterStatus.value ?? undefined,
      favorite: filterFavorite.value ? true : undefined,
    })
    if (res.code === 200) {
      list.value = res.data.records
      total.value = res.data.total
    }
  } finally {
    loading.value = false
  }
}

async function openDetail(id) {
  const res = await getRecruiterApplicationDetail(id)
  if (res.code === 200) {
    detail.value = res.data
    interviewForm.interviewTime = null
    interviewForm.location = ''
    interviewForm.interviewer = ''
    interviewForm.remark = ''
    detailVisible.value = true
  } else {
    ElMessage.error(res.message || '加载失败')
  }
}

async function setStatus(status) {
  let body = { status }
  if (status === 5) {
    // 不合适需填反馈
    try {
      const { value } = await ElMessageBox.prompt('请输入反馈意见', '标记不合适', {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        inputPlaceholder: '如：项目经验与岗位不匹配',
      })
      body = { status: 5, feedbackMsg: value }
    } catch {
      return
    }
  }
  const res = await updateApplicationStatus(detail.value.id, body)
  if (res.code === 200) {
    ElMessage.success('状态已更新')
    openDetail(detail.value.id)
    load()
  }
}

async function toggleFav() {
  await toggleFavorite(detail.value.id, { favorite: !detail.value.isFavorite })
  ElMessage.success(detail.value.isFavorite ? '已取消收藏' : '已收藏进人才库')
  openDetail(detail.value.id)
  load()
}

async function handleInvite() {
  if (!interviewForm.interviewTime) return ElMessage.warning('请选择面试时间')
  inviting.value = true
  try {
    const res = await createInterview(detail.value.id, { ...interviewForm })
    if (res.code === 200) {
      ElMessage.success('邀约已发送')
      openDetail(detail.value.id)
    }
  } finally {
    inviting.value = false
  }
}

async function changeInterview(iv, status) {
  await updateInterview(detail.value.id, iv.id, { status })
  ElMessage.success(status === 1 ? '面试已完成' : '面试已取消')
  openDetail(detail.value.id)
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
.inbox-page {
  min-height: 100vh;
  background: var(--color-background);
}

.page-body {
  max-width: 1080px;
  margin: 0 auto;
  padding: 24px;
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

.filter-bar {
  display: flex;
  align-items: center;
  gap: 12px;
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}

.detail-wrap {
  display: flex;
  gap: 20px;
}

.detail-left {
  width: 340px;
  flex-shrink: 0;
  max-height: 70vh;
  overflow-y: auto;
  padding-right: 4px;
}

.detail-right {
  flex: 1;
  min-width: 0;
}

.action-block {
  margin-top: 16px;
}

.block-title {
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: 8px;
}

.feedback-tip {
  margin-top: 8px;
  font-size: 12px;
  color: var(--color-danger);
}

.interview-list {
  margin-top: 12px;
  border-top: 1px solid var(--color-surface-muted);
  padding-top: 8px;
}

.interview-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--color-text-secondary);
  padding: 4px 0;
  flex-wrap: wrap;
}

.snapshot-box {
  border: 1px solid var(--color-border);
  border-radius: 6px;
  max-height: 70vh;
  overflow-y: auto;
  overflow-x: auto;
  padding: 12px;
  background: var(--color-surface-muted);
}
</style>
