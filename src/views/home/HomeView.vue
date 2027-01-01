<template>
  <div class="home-page">
      <section class="welcome-banner" aria-label="快捷入口">
        <div class="banner-content">
          <p class="banner-greeting">欢迎回来，{{ displayName }}</p>
          <h1 class="banner-heading">让每一段经历，都有被看见的力量。</h1>
          <div class="banner-actions">
            <el-button type="primary" :icon="Plus" @click="handleQuickCreateResume">
              新建简历
            </el-button>
            <el-button class="banner-secondary-btn" @click="handleQuickAddJob">
              添加岗位
            </el-button>
          </div>
        </div>

        <div class="banner-illustration" aria-hidden="true">
          <div class="sheet sheet-back" />
          <div class="sheet sheet-front">
            <span class="sheet-dot" />
            <span class="sheet-line is-wide" />
            <span class="sheet-line" />
            <span class="sheet-line is-medium" />
            <span class="sheet-line" />
            <span class="sheet-line is-short" />
          </div>
        </div>
      </section>

      <section class="overview-grid" aria-label="工作台概览">
        <OverviewStatCard
          label="基础简历"
          :count="materialCountText"
          :unit="materialCount != null ? '条素材' : ''"
        />
        <OverviewStatCard
          label="岗位库"
          :count="activeJobCountText"
          :unit="activeJobCount != null ? '个在用岗位' : ''"
        />
        <OverviewStatCard
          label="简历库"
          :count="resumeCountText"
          :unit="resumeCount != null ? '份正式稿' : ''"
        />
      </section>

      <section class="recent-grid" aria-label="最近记录">
        <RecentRecordList
          title="最近简历"
          :items="resumeItems"
          :interactive="isResumeListReady"
          @select="openResume"
        >
          <template #header-extra>
            <RouterLink class="view-all-link" to="/resumes">
              查看全部
              <el-icon :size="14"><ArrowRight /></el-icon>
            </RouterLink>
          </template>

          <template v-if="resumeState.loading.value" #default>
            <ListSkeleton :rows="3" label="正在加载最近简历…" />
          </template>

          <template v-else-if="resumeState.error.value" #default>
            <StatePanel
              variant="error"
              compact
              title="最近简历加载失败"
              :description="resumeState.error.value"
              action-text="重新加载"
              :loading="resumeState.loading.value"
              @action="reloadResumes"
            />
          </template>

          <template v-else-if="resumeState.isEmptyState.value" #default>
            <StatePanel
              variant="empty"
              compact
              title="还没有简历"
              description="创建第一份正式稿，开始整理你的求职履历。"
              action-text="新建简历"
              @action="handleQuickCreateResume"
            />
          </template>
        </RecentRecordList>

        <RecentRecordList
          title="最近岗位"
          :items="jobItems"
          :interactive="isJobListReady"
          @select="openJob"
        >
          <template #header-extra>
            <RouterLink class="view-all-link" to="/jobs">
              查看全部
              <el-icon :size="14"><ArrowRight /></el-icon>
            </RouterLink>
          </template>

          <template v-if="jobState.loading.value" #default>
            <ListSkeleton :rows="3" label="正在加载最近岗位…" />
          </template>

          <template v-else-if="jobState.error.value" #default>
            <StatePanel
              variant="error"
              compact
              title="最近岗位加载失败"
              :description="jobState.error.value"
              action-text="重新加载"
              :loading="jobState.loading.value"
              @action="reloadJobs"
            />
          </template>

          <template v-else-if="jobState.isEmptyState.value" #default>
            <StatePanel
              variant="empty"
              compact
              title="还没有在用岗位"
              description="添加目标岗位后，可按岗位准备与管理专属简历。"
              action-text="添加岗位"
              action-type="default"
              @action="handleQuickAddJob"
            />
          </template>
        </RecentRecordList>
      </section>

      <CreateResumeDialog
        v-model="createDialogOpen"
        :templates="templates"
        :jobs="jobChoicesList"
        @created="handleResumeCreated"
      />

      <JobFormDialog
        v-model="jobDialogOpen"
        @saved="handleJobAdded"
        @inspect="handleInspectJob"
      />
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowRight, Plus } from '@element-plus/icons-vue'
import { getResumes } from '@/api/resume'
import { getJobChoices, listJobs, label as formatJobLabel } from '@/api/jobs'
import { getProfileItemSummary } from '@/api/profileItems'
import { getTemplates } from '@/api/template'
import { useAuthStore } from '@/stores/auth'
import { useAsyncState } from '@/composables/useAsyncState'
import { formatRecentTime, compareTimeDesc } from '@/utils/date'
import { notifySuccess } from '@/utils/feedback'
import OverviewStatCard from '@/components/workspace/OverviewStatCard.vue'
import RecentRecordList from '@/components/workspace/RecentRecordList.vue'
import CreateResumeDialog from '@/components/resume/CreateResumeDialog.vue'
import JobFormDialog from '@/components/jobs/JobFormDialog.vue'
import ListSkeleton from '@/components/common/ListSkeleton.vue'
import StatePanel from '@/components/common/StatePanel.vue'

const router = useRouter()
const authStore = useAuthStore()

const displayName = computed(
  () => authStore.userInfo?.userName || authStore.userInfo?.username || '用户',
)

const materialCount = ref(null)
const resumeTotal = ref(null)
const jobTotal = ref(null)
const jobChoiceMap = ref({})
const jobChoicesList = ref([])
const templates = ref([])
const createDialogOpen = ref(false)
const jobDialogOpen = ref(false)

const materialCountText = computed(() =>
  materialCount.value == null ? '—' : materialCount.value,
)
const activeJobCount = computed(() => jobTotal.value)
const activeJobCountText = computed(() =>
  jobState.loading.value || activeJobCount.value == null ? '—' : activeJobCount.value,
)
const resumeCount = computed(() => resumeTotal.value)
const resumeCountText = computed(() =>
  resumeState.loading.value || resumeCount.value == null ? '—' : resumeCount.value,
)

const resumeState = useAsyncState(
  async () => {
    const data = await getResumes({ page: 1, size: 3, ignoreTop: true })
    const records = data?.records || []
    resumeTotal.value = data?.total ?? records.length
    return [...records].sort((a, b) => compareTimeDesc(a.updateTime, b.updateTime)).slice(0, 3)
  },
  { initialData: [], delayMs: 200 },
)

const jobState = useAsyncState(
  async () => {
    const data = await listJobs({ page: 1, size: 3, archived: false })
    const records = data?.records || []
    jobTotal.value = data?.total ?? records.length
    return [...records].sort((a, b) => compareTimeDesc(a.updateTime, b.updateTime)).slice(0, 3)
  },
  { initialData: [], delayMs: 200 },
)

const isResumeListReady = computed(
  () =>
    resumeState.loaded.value &&
    !resumeState.loading.value &&
    !resumeState.error.value &&
    !resumeState.isEmptyState.value,
)

const isJobListReady = computed(
  () =>
    jobState.loaded.value &&
    !jobState.loading.value &&
    !jobState.error.value &&
    !jobState.isEmptyState.value,
)

const resumeItems = computed(() =>
  resumeState.data.value.map((item) => {
    const linked = item.jobId ? jobChoiceMap.value[item.jobId] : null
    return {
      id: item.id,
      title: item.title,
      subtitle: item.jobId
        ? linked
          ? formatJobLabel(linked)
          : '已关联岗位'
        : '未关联',
      meta: formatRecentTime(item.updateTime),
    }
  }),
)

const jobItems = computed(() =>
  jobState.data.value.map((item) => ({
    id: item.id,
    title: item.title,
    subtitle: [item.company, item.city].filter(Boolean).join(' · ') || '未填写公司',
    meta: formatRecentTime(item.updateTime),
  })),
)

async function loadHomeData() {
  getProfileItemSummary()
    .then((summary) => {
      materialCount.value = summary?.total ?? null
    })
    .catch(() => {
      materialCount.value = null
    })

  getJobChoices()
    .then((res) => {
      const list = res?.jobs || []
      jobChoicesList.value = list
      jobChoiceMap.value = Object.fromEntries(list.map((j) => [j.id, j]))
    })
    .catch(() => {})

  getTemplates()
    .then((list) => {
      templates.value = list || []
    })
    .catch(() => {})

  resumeState.run(undefined, { preserveData: false })
  jobState.run(undefined, { preserveData: false })
}

function reloadResumes() {
  resumeState.run(undefined, { immediate: true, preserveData: false })
}

function reloadJobs() {
  jobState.run(undefined, { immediate: true, preserveData: false })
}

function openResume(item) {
  router.push(`/resumes/${item.id}`)
}

function openJob(item) {
  router.push(`/jobs/${item.id}`)
}

function handleQuickCreateResume() {
  createDialogOpen.value = true
}

function handleResumeCreated({ id, mode }) {
  notifySuccess('简历已创建')
  if (id) {
    const tab = mode === 'manual' ? 'material' : mode === 'ai' ? 'assistant' : undefined
    router.push({ path: `/resumes/${id}`, query: tab ? { tab } : undefined })
    return
  }
  loadHomeData()
}

function handleQuickAddJob() {
  jobDialogOpen.value = true
}

function handleJobAdded({ id, action }) {
  notifySuccess(action === 'updated' ? '岗位信息已更新' : '已添加新岗位')
  if (id) router.push(`/jobs/${id}`)
  else loadHomeData()
}

function handleInspectJob(item) {
  jobDialogOpen.value = false
  if (item?.id) router.push(`/jobs/${item.id}`)
}

onMounted(() => {
  loadHomeData()
})

onBeforeUnmount(() => {
  resumeState.cancel()
  jobState.cancel()
})
</script>

<style scoped>
.home-page {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: clamp(var(--space-lg), 2.2vh, var(--space-xl));
}

.welcome-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-xl);
  padding: clamp(var(--space-lg), 3vh, var(--space-2xl)) clamp(var(--space-xl), 3vw, var(--space-2xl));
  background: var(--color-primary-soft);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  overflow: hidden;
}

.banner-content {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  min-width: 0;
}

.banner-greeting {
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
}

.banner-heading {
  font-size: var(--font-size-page);
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.01em;
  color: var(--color-text);
}

.banner-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-md);
  margin-top: var(--space-sm);
}

.banner-actions .el-button {
  margin-left: 0;
}

.banner-secondary-btn {
  background: var(--color-surface);
}

.banner-illustration {
  position: relative;
  width: 148px;
  height: 118px;
  flex-shrink: 0;
}

.sheet {
  position: absolute;
  width: 96px;
  height: 112px;
  border-radius: var(--radius-sm);
  top: 4px;
  left: 26px;
}

.sheet-back {
  background: color-mix(in srgb, var(--color-primary), white 68%);
  transform: rotate(-10deg) translateX(-10px);
}

.sheet-front {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-md);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-card);
  transform: rotate(9deg) translateX(6px);
}

.sheet-dot {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--color-primary-soft);
  margin-bottom: var(--space-2xs);
}

.sheet-line {
  display: block;
  height: 4px;
  width: 100%;
  border-radius: var(--radius-xs);
  background: color-mix(in srgb, var(--color-primary), white 72%);
}

.sheet-line.is-wide {
  width: 88%;
}

.sheet-line.is-medium {
  width: 72%;
}

.sheet-line.is-short {
  width: 56%;
}

.overview-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-lg);
}

.recent-grid {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-lg);
  align-items: stretch;
}

.view-all-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2xs);
  font-size: var(--font-size-description);
  font-weight: 500;
  color: var(--color-primary);
  text-decoration: none;
  white-space: nowrap;
}

.view-all-link:hover {
  color: var(--color-primary-hover);
}

@media (max-width: 960px) {
  .overview-grid {
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  }

  .recent-grid {
    grid-template-columns: 1fr;
  }

  .banner-illustration {
    display: none;
  }
}
</style>
