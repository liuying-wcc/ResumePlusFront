<template>
  <div class="jobs-page">
    <div class="jobs-workspace">
      <!-- 左栏：岗位清单（外层 stretch，内层 sticky 吸顶） -->
      <aside class="jobs-sidebar" aria-label="岗位清单">
        <div class="sidebar-sticky">
          <h1 class="sr-only">岗位库</h1>
          <header class="sidebar-head">
            <div class="archive-segmented" role="tablist" aria-label="岗位列表视图切换">
              <button
                type="button"
                role="tab"
                class="segmented-btn"
                :class="{ active: !showArchived }"
                :aria-selected="!showArchived"
                @click="setArchiveView(false)"
              >
                <span>在用</span>
                <span class="segmented-count">{{ activeJobCount }}</span>
              </button>
              <button
                type="button"
                role="tab"
                class="segmented-btn"
                :class="{ active: showArchived }"
                :aria-selected="showArchived"
                @click="setArchiveView(true)"
              >
                <span>已归档</span>
                <span class="segmented-count">{{ archivedJobCount }}</span>
              </button>
            </div>
            <el-button
              :type="activeDetail && !activeDetail.archived ? 'default' : 'primary'"
              size="small"
              :icon="Plus"
              @click="openAddDialog"
            >
              添加岗位
            </el-button>
          </header>

          <el-input
            v-model="keyword"
            :prefix-icon="Search"
            placeholder="搜索已添加的岗位、公司、城市或 JD"
            clearable
            @input="handleKeywordInput"
            @clear="handleFilterImmediate"
          />

          <div v-if="!showArchived" class="status-filter-bar" role="tablist" aria-label="求职进度筛选">
            <button
              v-for="tab in statusFilterTabs"
              :key="tab.value"
              type="button"
              role="tab"
              class="status-tab"
              :class="{ active: statusFilter === tab.value }"
              :aria-selected="statusFilter === tab.value"
              @click="selectStatusFilter(tab.value)"
            >
              {{ tab.label }}
            </button>
          </div>

          <div class="job-list-body">
            <ListSkeleton v-if="listState.loading.value" :rows="4" label="正在加载岗位…" />

            <StatePanel
              v-else-if="listState.error.value"
              variant="error"
              compact
              title="岗位列表加载失败"
              :description="listState.error.value"
              action-text="重新加载"
              @action="reloadList"
            />

            <StatePanel
              v-else-if="listState.isUnmatchedState.value"
              variant="unmatched"
              compact
              title="没有匹配的岗位"
              description="当前搜索或进度筛选下没有岗位。"
              action-text="清除筛选"
              @action="clearFilters"
            />

            <StatePanel
              v-else-if="listState.isEmptyState.value"
              variant="empty"
              compact
              :title="showArchived ? '没有已归档岗位' : '还没有添加岗位'"
              :description="showArchived ? '归档后的岗位会存放在这里，可随时恢复。' : '添加目标岗位后，可按岗位准备与管理专属简历。'"
              :action-text="showArchived ? '返回在用' : '添加岗位'"
              @action="showArchived ? setArchiveView(false) : openAddDialog()"
            />

            <div v-else class="job-cards">
              <button
                v-for="job in jobRecords"
                :key="job.id"
                type="button"
                class="job-card"
                :class="{ active: selectedJobId === job.id }"
                @click="selectJob(job)"
              >
                <div class="job-card-top">
                  <strong class="job-card-title" :title="job.title">{{ job.title }}</strong>
                  <span v-if="job.salary" class="job-card-salary">{{ job.salary }}</span>
                </div>
                <div class="job-card-bottom">
                  <span class="job-card-meta" :title="formatCompanyLine(job)">
                    {{ formatCompanyLine(job) }}
                  </span>
                  <span class="job-card-status">
                    {{ job.archived ? '已归档' : statusLabelOf(job.status) }}
                  </span>
                </div>
              </button>
            </div>
          </div>

          <footer v-if="totalListPages > 1" class="sidebar-pager">
            <button
              type="button"
              class="pager-arrow"
              aria-label="上一页"
              :disabled="listPage <= 1 || listState.loading.value"
              @click="goPage(listPage - 1)"
            >
              ‹
            </button>
            <span class="pager-num">{{ listPage }} / {{ totalListPages }}</span>
            <button
              type="button"
              class="pager-arrow"
              aria-label="下一页"
              :disabled="listPage >= totalListPages || listState.loading.value"
              @click="goPage(listPage + 1)"
            >
              ›
            </button>
          </footer>
        </div>
      </aside>

      <!-- 右栏：岗位详情 -->
      <section class="job-detail-panel" aria-label="岗位详情">
        <Transition name="panel-fade">
          <FeedbackBanner
            v-if="hiddenCreatedBanner"
            tone="info"
            compact
            :title="hiddenCreatedBanner.title"
            :description="hiddenCreatedBanner.description"
            action-text="清除筛选查看"
            action-link
            dismissible
            @action="revealHiddenCreated"
            @dismiss="hiddenCreatedBanner = null"
          />
        </Transition>

        <Transition name="panel-fade">
          <FeedbackBanner
            v-if="undoArchiveJob"
            tone="info"
            compact
            :title="`已归档「${undoArchiveJob.title}」`"
            description="仍可撤销恢复到在用岗位，或稍后从「已归档」中恢复。"
            action-text="撤销"
            action-type="primary"
            action-plain
            dismissible
            @action="undoArchive"
            @dismiss="undoArchiveJob = null"
          />
        </Transition>

        <Transition name="panel-fade" mode="out-in">
          <div v-if="!selectedJobId" key="empty-detail" class="detail-empty">
            <StatePanel
              variant="empty"
              title="选择左侧岗位查看详情"
              description="或点击「添加岗位」收藏新的求职机会。"
              action-text="添加岗位"
              @action="openAddDialog"
            />
          </div>

          <div v-else-if="detailState.loading.value && !activeDetail" key="loading-detail" class="detail-loading">
            <ListSkeleton :rows="5" label="正在加载岗位详情…" />
          </div>

          <div v-else-if="detailState.error.value && !activeDetail" key="error-detail" class="detail-empty">
            <StatePanel
              variant="error"
              title="岗位详情加载失败"
              :description="detailState.error.value"
              action-text="重新加载"
              @action="loadSelectedDetail(selectedJobId, { immediate: true })"
            />
          </div>

          <div v-else-if="activeDetail" :key="`job-${activeDetail.id}`" class="detail-content">
            <header class="detail-head">
              <div class="detail-title-group">
                <h2 class="detail-title">{{ activeDetail.title }}</h2>

                <el-dropdown
                  v-if="!activeDetail.archived"
                  trigger="click"
                  :disabled="statusBusy"
                  @command="handleStatusChange"
                >
                  <button type="button" class="status-dropdown-btn" :disabled="statusBusy">
                    <span>{{ statusLabelOf(activeDetail.status) }}</span>
                    <el-icon :size="12"><ArrowDown /></el-icon>
                  </button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item
                        v-for="opt in statusOptions"
                        :key="opt.value"
                        :command="opt.value"
                        :class="{ 'is-current-status': activeDetail.status === opt.value }"
                      >
                        {{ opt.label }}
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
                <el-tag v-else type="info" effect="light">已归档</el-tag>
              </div>

              <div class="detail-head-ops">
                <template v-if="activeDetail.archived">
                  <el-button
                    type="primary"
                    :loading="actionBusy"
                    :disabled="actionBusy"
                    @click="restoreJob(activeDetail)"
                  >
                    恢复为在用
                  </el-button>
                </template>

                <template v-else>
                  <el-button :disabled="actionBusy" @click="openEditDialog">编辑</el-button>
                  <el-button
                    :disabled="actionBusy"
                    @click="archiveCurrentJob(activeDetail)"
                  >
                    归档
                  </el-button>

                  <el-dropdown
                    trigger="click"
                    placement="bottom-end"
                    :disabled="actionBusy"
                    @command="handlePrepareCommand"
                  >
                    <el-button type="primary" :disabled="actionBusy">
                      准备简历
                      <el-icon class="el-icon--right"><ArrowDown /></el-icon>
                    </el-button>
                    <template #dropdown>
                      <el-dropdown-menu class="prepare-menu">
                        <el-dropdown-item command="create">
                          <div class="prepare-menu-item">
                            <strong>新建简历</strong>
                            <span>选择模板，从头开始</span>
                          </div>
                        </el-dropdown-item>
                        <el-dropdown-item command="copy">
                          <div class="prepare-menu-item">
                            <strong>复制已有简历</strong>
                            <span>保留原稿，编辑副本</span>
                          </div>
                        </el-dropdown-item>
                        <el-dropdown-item command="bind">
                          <div class="prepare-menu-item">
                            <strong>关联已有简历</strong>
                            <span>直接使用原稿，可能改绑</span>
                          </div>
                        </el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </template>
              </div>
            </header>

            <div class="detail-meta-block">
              <p class="detail-meta-line">
                {{ [activeDetail.company, activeDetail.department, activeDetail.city, activeDetail.salary].filter(Boolean).join('  /  ') }}
              </p>
              <a
                v-if="activeDetail.url"
                class="source-link"
                :href="activeDetail.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ activeDetail.source || '来源链接' }} ↗
              </a>
              <span v-else-if="activeDetail.source" class="source-platform-only">
                来源：{{ activeDetail.source }}
              </span>
            </div>

            <!-- 关联简历常显区 -->
            <section class="linked-resumes-box" aria-label="关联简历">
              <div class="linked-head">
                <strong class="linked-title">关联简历</strong>
                <span class="linked-count">{{ linkedResumes.length }}</span>
              </div>

              <div v-if="linkedResumes.length" class="linked-chips">
                <div v-for="r in linkedResumes" :key="r.id" class="linked-chip">
                  <button
                    type="button"
                    class="linked-chip-title"
                    :title="r.title"
                    @click="openResumeEditor(r.id)"
                  >
                    {{ r.title }}
                  </button>
                  <el-dropdown
                    trigger="click"
                    :disabled="actionBusy"
                    @command="(cmd) => handleLinkedResumeCmd(cmd, r)"
                  >
                    <el-button
                      text
                      size="small"
                      class="chip-more-btn"
                      :icon="MoreFilled"
                      :disabled="actionBusy"
                      :aria-label="`操作简历：${r.title}`"
                    />
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item command="edit">打开编辑</el-dropdown-item>
                        <el-dropdown-item command="unbind" divided>解除关联</el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
              </div>

              <p v-else class="linked-empty">
                {{
                  activeDetail.archived
                    ? '当前岗位已归档，恢复后可准备新简历。'
                    : '暂未关联简历，可点击右上角「准备简历」新建、复制或关联已有稿件。'
                }}
              </p>
            </section>

            <!-- 职位说明 / 个人备注切换区 -->
            <section class="detail-tabs-section">
              <div class="detail-tabs-bar">
                <div class="detail-tab-buttons" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    class="detail-tab-btn"
                    :class="{ active: detailTab === 'jd' }"
                    :aria-selected="detailTab === 'jd'"
                    @click="detailTab = 'jd'"
                  >
                    职位说明
                  </button>
                  <button
                    type="button"
                    role="tab"
                    class="detail-tab-btn"
                    :class="{ active: detailTab === 'notes' }"
                    :aria-selected="detailTab === 'notes'"
                    @click="detailTab = 'notes'"
                  >
                    个人备注
                  </button>
                </div>

                <el-button
                  v-if="detailTab === 'jd' && activeDetail.description && activeDetail.description.length > 180"
                  link
                  type="primary"
                  size="small"
                  @click="jdFullOpen = !jdFullOpen"
                >
                  {{ jdFullOpen ? '收起全文' : '查看全文' }}
                </el-button>
              </div>

              <Transition name="panel-fade" mode="out-in">
                <div v-if="detailTab === 'jd'" key="jd" class="tab-content-box">
                  <p
                    v-if="activeDetail.description"
                    class="jd-prose"
                    :class="{ 'is-clamped': !jdFullOpen }"
                  >
                    {{ activeDetail.description }}
                  </p>
                  <p v-else class="tab-empty-copy">暂未填写职位说明，可点击「编辑」补充。</p>
                </div>

                <div v-else key="notes" class="tab-content-box">
                  <p v-if="activeDetail.notes" class="jd-prose">{{ activeDetail.notes }}</p>
                  <p v-else class="tab-empty-copy">暂无个人备注（备注仅个人可见，不会进入简历正文或 PDF）。</p>
                </div>
              </Transition>
            </section>
          </div>
        </Transition>
      </section>
    </div>

    <!-- 共用添加 / 编辑岗位弹窗 -->
    <JobFormDialog
      v-model="jobDialogOpen"
      :job="editingJob"
      @saved="handleJobSaved"
      @inspect="handleInspectMatch"
    />

    <!-- 准备简历 → 新建简历（复用共用弹窗，锁定当前岗位） -->
    <CreateResumeDialog
      v-model="createResumeOpen"
      :templates="templates"
      :jobs="allJobsList"
      :locked-job="activeDetail"
      @created="handlePreparedCreated"
    />

    <!-- 准备简历 → 复制 / 关联已有简历共用选择弹窗 -->
    <PrepareResumeDialog
      v-model="prepareDialogOpen"
      :mode="prepareMode"
      :target-job="activeDetail"
      :resumes="allResumes"
      :job-map="jobMap"
      @done="handlePreparedDone"
      @switch-create="openCreateForJob"
    />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowDown, MoreFilled, Plus, Search } from '@element-plus/icons-vue'
import {
  archiveJob,
  bindResume,
  getJobChoices,
  getJobDetail,
  listJobs,
  updateJobStatus,
} from '@/api/jobs'
import { getTemplates } from '@/api/template'
import { useEnumsStore } from '@/stores/enums'
import { useAsyncState } from '@/composables/useAsyncState'
import { notifyInfo, notifySuccess } from '@/utils/feedback'
import ListSkeleton from '@/components/common/ListSkeleton.vue'
import StatePanel from '@/components/common/StatePanel.vue'
import FeedbackBanner from '@/components/common/FeedbackBanner.vue'
import JobFormDialog from '@/components/jobs/JobFormDialog.vue'
import PrepareResumeDialog from '@/components/jobs/PrepareResumeDialog.vue'
import CreateResumeDialog from '@/components/resume/CreateResumeDialog.vue'

const route = useRoute()
const router = useRouter()
const enumsStore = useEnumsStore()

const showArchived = ref(false)
const keyword = ref('')
const statusFilter = ref('all')
const listPage = ref(1)
const pageSize = 6
const totalJobs = ref(0)
const selectedJobId = ref(null)
const detailTab = ref('jd')
const jdFullOpen = ref(false)
const undoArchiveJob = ref(null)
const hiddenCreatedBanner = ref(null)
const statusBusy = ref(false)
const actionBusy = ref(false)

const allJobsList = ref([])
const allResumes = ref([])
const templates = ref([])

const jobDialogOpen = ref(false)
const editingJob = ref(null)
const createResumeOpen = ref(false)
const prepareDialogOpen = ref(false)
const prepareMode = ref('copy')

let searchTimer = null

const statusOptions = computed(() => enumsStore.optionsOf('job-status'))
const statusFilterTabs = computed(() => [{ value: 'all', label: '全部' }, ...statusOptions.value])

function statusLabelOf(code) {
  const matched = statusOptions.value.find((opt) => opt.value === code)
  return matched?.label || code || '待投递'
}

const listState = useAsyncState(
  async () => {
    const res = await listJobs({
      page: listPage.value,
      size: pageSize,
      archived: showArchived.value,
      q: keyword.value.trim() || undefined,
      status: !showArchived.value && statusFilter.value !== 'all' ? statusFilter.value : undefined,
    })
    totalJobs.value = res?.total ?? 0
    return res?.records || []
  },
  { initialData: [], delayMs: 150 },
)

const detailState = useAsyncState(
  async (id) => {
    if (!id) return null
    return await getJobDetail(id)
  },
  { initialData: null, isEmpty: (v) => !v, delayMs: 120 },
)

const jobRecords = computed(() => listState.data.value || [])
const totalListPages = computed(() => Math.max(1, Math.ceil(totalJobs.value / pageSize)))
const activeDetail = computed(() => detailState.data.value)

const jobMap = computed(() =>
  Object.fromEntries(allJobsList.value.map((item) => [item.id, item])),
)

const activeJobCount = computed(() => allJobsList.value.filter((item) => !item.archived).length)
const archivedJobCount = computed(() => allJobsList.value.filter((item) => item.archived).length)

const linkedResumes = computed(() => activeDetail.value?.resumes || [])

function formatCompanyLine(job) {
  return [job.company, job.department, job.city].filter(Boolean).join(' · ')
}

async function loadSideResources() {
  const [choicesRes, tplRes] = await Promise.allSettled([getJobChoices(), getTemplates()])
  if (choicesRes.status === 'fulfilled') {
    allJobsList.value = choicesRes.value?.jobs || []
    allResumes.value = choicesRes.value?.resumes || []
  }
  if (tplRes.status === 'fulfilled') {
    templates.value = tplRes.value || []
  }
}

async function loadSelectedDetail(id, options = {}) {
  const { preserveData = false, immediate = false } = options
  if (!id) {
    detailState.reset(null)
    return null
  }
  if (!preserveData) {
    // 切换岗位先清空旧详情，彻底防止跨岗位串页
    detailState.data.value = null
  }
  const res = await detailState.run(id, { preserveData, immediate })
  return res.ok ? res.data : null
}

async function loadJobs(preferId = null) {
  const hasFilter = Boolean(keyword.value.trim()) || (!showArchived.value && statusFilter.value !== 'all')
  const res = await listState.run(undefined, { hasFilter, preserveData: false })
  if (!res.ok) return

  if (listPage.value > totalListPages.value && totalJobs.value > 0) {
    listPage.value = totalListPages.value
    const retryRes = await listState.run(undefined, { hasFilter, preserveData: false })
    if (!retryRes.ok) return
  }

  const list = jobRecords.value
  const routeId = Number(route.params.id) || null
  const targetId = preferId ?? routeId ?? selectedJobId.value

  if (targetId && list.some((j) => Number(j.id) === Number(targetId))) {
    selectedJobId.value = Number(targetId)
    await loadSelectedDetail(selectedJobId.value)
    return
  }

  // 支持 /jobs/:id 深链（例如该岗位在第 2 页或已归档）
  if (targetId && preferId != null) {
    selectedJobId.value = Number(targetId)
    const detail = await loadSelectedDetail(selectedJobId.value)
    if (detail) {
      if (Boolean(detail.archived) !== showArchived.value) {
        showArchived.value = Boolean(detail.archived)
        listPage.value = 1
        await listState.run(undefined, { hasFilter: false, preserveData: false })
      }
      return
    }
  }

  selectedJobId.value = list[0]?.id ?? null
  if (selectedJobId.value) {
    await loadSelectedDetail(selectedJobId.value)
  } else {
    detailState.reset(null)
  }
}

function reloadList() {
  void loadJobs()
}

function handleKeywordInput() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    listPage.value = 1
    hiddenCreatedBanner.value = null
    void loadJobs()
  }, 300)
}

function handleFilterImmediate() {
  clearTimeout(searchTimer)
  listPage.value = 1
  hiddenCreatedBanner.value = null
  void loadJobs()
}

function selectStatusFilter(val) {
  statusFilter.value = val
  listPage.value = 1
  hiddenCreatedBanner.value = null
  void loadJobs()
}

function clearFilters() {
  clearTimeout(searchTimer)
  keyword.value = ''
  statusFilter.value = 'all'
  listPage.value = 1
  hiddenCreatedBanner.value = null
  void loadJobs()
}

function goPage(nextPage) {
  if (nextPage < 1 || nextPage > totalListPages.value) return
  listPage.value = nextPage
  void loadJobs()
}

function setArchiveView(archived) {
  if (showArchived.value === archived) return
  clearTimeout(searchTimer)
  showArchived.value = archived
  statusFilter.value = 'all'
  listPage.value = 1
  selectedJobId.value = null
  hiddenCreatedBanner.value = null
  detailState.reset(null)
  void loadJobs()
}

function selectJob(job) {
  if (selectedJobId.value === job.id && activeDetail.value) return
  selectedJobId.value = job.id
  detailTab.value = 'jd'
  jdFullOpen.value = false
  router.replace(`/jobs/${job.id}`).catch(() => {})
  void loadSelectedDetail(job.id)
}

function openAddDialog() {
  editingJob.value = null
  jobDialogOpen.value = true
}

function openEditDialog() {
  if (!activeDetail.value) return
  editingJob.value = { ...activeDetail.value }
  jobDialogOpen.value = true
}

async function handleJobSaved({ id, action }) {
  notifySuccess(action === 'updated' ? '岗位信息已更新' : '已添加新岗位')
  await loadSideResources()

  const isFilteredOut =
    action === 'created' &&
    (showArchived.value || Boolean(keyword.value.trim()) || (statusFilter.value !== 'all' && statusFilter.value !== 'pending'))

  if (isFilteredOut && id) {
    hiddenCreatedBanner.value = {
      id,
      title: '新岗位已添加，但被当前搜索或筛选隐藏',
      description: '可清除筛选查看并选中刚添加的岗位。',
    }
    await loadJobs()
    return
  }

  hiddenCreatedBanner.value = null
  listPage.value = 1
  await loadJobs(id)
  if (id) router.replace(`/jobs/${id}`).catch(() => {})
}

async function revealHiddenCreated() {
  const targetId = hiddenCreatedBanner.value?.id
  hiddenCreatedBanner.value = null
  showArchived.value = false
  keyword.value = ''
  statusFilter.value = 'all'
  listPage.value = 1
  await loadJobs(targetId)
  if (targetId) router.replace(`/jobs/${targetId}`).catch(() => {})
}

async function handleInspectMatch(item) {
  jobDialogOpen.value = false
  showArchived.value = Boolean(item.archived)
  keyword.value = ''
  statusFilter.value = 'all'
  listPage.value = 1
  await loadJobs(item.id)
  if (item.id) router.replace(`/jobs/${item.id}`).catch(() => {})
}

async function handleStatusChange(nextStatus) {
  if (!activeDetail.value || activeDetail.value.status === nextStatus || statusBusy.value) return
  const jobId = activeDetail.value.id
  statusBusy.value = true
  try {
    await updateJobStatus(jobId, nextStatus)
    if (activeDetail.value?.id === jobId) {
      activeDetail.value.status = nextStatus
    }
    const row = jobRecords.value.find((item) => item.id === jobId)
    if (row) row.status = nextStatus
    notifySuccess(`进度已更新为「${statusLabelOf(nextStatus)}」`)
    if (!showArchived.value && statusFilter.value !== 'all' && statusFilter.value !== nextStatus) {
      await loadJobs()
    }
  } catch (error) {
    if (!error?.handled) ElMessage.error(error?.message || '更新进度失败')
  } finally {
    statusBusy.value = false
  }
}

async function archiveCurrentJob(job) {
  if (actionBusy.value) return
  actionBusy.value = true
  try {
    await archiveJob(job.id, true)
    undoArchiveJob.value = { ...job }
    await loadSideResources()
    await loadJobs()
  } catch (error) {
    if (!error?.handled) ElMessage.error(error?.message || '归档岗位失败')
  } finally {
    actionBusy.value = false
  }
}

async function restoreJob(job) {
  if (actionBusy.value) return
  actionBusy.value = true
  try {
    await archiveJob(job.id, false)
    undoArchiveJob.value = null
    notifySuccess(`已恢复「${job.title}」至在用岗位`)
    await loadSideResources()
    await loadJobs(showArchived.value ? null : job.id)
  } catch (error) {
    if (!error?.handled) ElMessage.error(error?.message || '恢复岗位失败')
  } finally {
    actionBusy.value = false
  }
}

async function undoArchive() {
  if (!undoArchiveJob.value || actionBusy.value) return
  const target = undoArchiveJob.value
  actionBusy.value = true
  try {
    await archiveJob(target.id, false)
    undoArchiveJob.value = null
    notifyInfo(`已撤销归档「${target.title}」`)
    await loadSideResources()
    await loadJobs(target.id)
  } catch (error) {
    if (!error?.handled) ElMessage.error(error?.message || '撤销归档失败')
  } finally {
    actionBusy.value = false
  }
}

function handlePrepareCommand(cmd) {
  if (!activeDetail.value) return
  if (cmd === 'create') {
    createResumeOpen.value = true
    return
  }
  prepareMode.value = cmd
  prepareDialogOpen.value = true
}

function openCreateForJob() {
  createResumeOpen.value = true
}

function navigateToEditor(id, mode) {
  const tab = mode === 'manual' ? 'material' : mode === 'ai' ? 'assistant' : undefined
  router.push({ path: `/resumes/${id}`, query: tab ? { tab } : undefined })
}

async function handlePreparedCreated({ id, mode }) {
  notifySuccess('已为当前岗位创建专属简历')
  if (id) {
    navigateToEditor(id, mode)
    return
  }
  await loadSideResources()
  if (selectedJobId.value) await loadSelectedDetail(selectedJobId.value, { preserveData: true })
}

async function handlePreparedDone({ mode, resumeId }) {
  notifySuccess(mode === 'copy' ? '已复制简历并关联当前岗位' : '已关联简历至当前岗位')
  if (mode === 'copy' && resumeId) {
    router.push(`/resumes/${resumeId}`)
    return
  }
  await loadSideResources()
  if (selectedJobId.value) await loadSelectedDetail(selectedJobId.value, { preserveData: true })
}

function openResumeEditor(id) {
  router.push(`/resumes/${id}`)
}

async function handleLinkedResumeCmd(cmd, resume) {
  if (cmd === 'edit') {
    openResumeEditor(resume.id)
    return
  }
  if (cmd === 'unbind' && !actionBusy.value) {
    const confirmed = await ElMessageBox.confirm(
      `解除「${resume.title}」与当前岗位的关联后，简历正文保持不变。确认解除？`,
      '解除岗位关联',
      { confirmButtonText: '确认解除', cancelButtonText: '取消', type: 'warning' },
    ).catch(() => false)
    if (!confirmed) return
    actionBusy.value = true
    try {
      await bindResume(resume.id, null, activeDetail.value?.id || null)
      notifyInfo('已解除关联')
      await loadSideResources()
      if (selectedJobId.value) await loadSelectedDetail(selectedJobId.value, { preserveData: true })
    } catch (error) {
      if (!error?.handled) ElMessage.error(error?.message || '解除关联失败')
    } finally {
      actionBusy.value = false
    }
  }
}

watch(
  () => route.params.id,
  (val) => {
    const id = Number(val)
    if (id && id !== selectedJobId.value) {
      selectedJobId.value = id
      void loadSelectedDetail(id)
    }
  },
)

onMounted(async () => {
  await Promise.all([enumsStore.ensure('job-status'), loadSideResources()])
  await loadJobs(Number(route.params.id) || null)
})

onBeforeUnmount(() => {
  clearTimeout(searchTimer)
  listState.cancel()
  detailState.cancel()
})
</script>

<style scoped>
.jobs-page {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.jobs-workspace {
  flex: 1;
  display: grid;
  grid-template-columns: clamp(320px, 30vw, 400px) minmax(0, 1fr);
  gap: var(--space-lg);
  align-items: stretch;
}

.jobs-sidebar {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  padding: var(--space-xl);
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
}

.sidebar-sticky {
  position: sticky;
  top: calc(var(--nav-height) + var(--workspace-padding));
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.sidebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}

.sidebar-head .el-button {
  margin-left: 0;
  flex-shrink: 0;
}

.archive-segmented {
  display: inline-flex;
  align-items: center;
  padding: var(--space-2xs);
  border-radius: var(--radius-sm);
  background: var(--color-surface-muted);
  border: 1px solid var(--color-border);
  gap: var(--space-2xs);
}

.segmented-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  height: 28px;
  padding: 0 var(--space-sm);
  border: 0;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  font-weight: 500;
  white-space: nowrap;
  transition:
    background-color var(--duration-fast),
    color var(--duration-fast),
    box-shadow var(--duration-fast);
}

.segmented-btn:hover:not(.active) {
  color: var(--color-text);
}

.segmented-btn.active {
  background: var(--color-surface);
  color: var(--color-primary-hover);
  font-weight: 600;
  box-shadow: var(--shadow-card);
}

.segmented-count {
  font-size: var(--font-size-micro);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.segmented-btn.active .segmented-count {
  color: var(--color-primary);
}

.status-filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
  padding-bottom: var(--space-xs);
}

.status-tab {
  padding: var(--space-xs) var(--space-sm);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  font-weight: 500;
  transition:
    background-color var(--duration-fast),
    color var(--duration-fast);
}

.status-tab:hover {
  color: var(--color-primary);
  background: var(--color-row-hover);
}

.status-tab.active {
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-weight: 600;
}

.job-list-body {
  display: flex;
  flex-direction: column;
}

.job-cards {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.job-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  width: 100%;
  padding: var(--space-md) var(--space-lg);
  border: 1px solid transparent;
  border-radius: var(--card-radius);
  background: transparent;
  text-align: left;
  transition:
    background-color var(--duration-fast),
    border-color var(--duration-fast);
}

.job-card:hover {
  background: var(--color-row-hover);
}

.job-card.active {
  background: var(--color-primary-soft);
  border-color: color-mix(in srgb, var(--color-primary), white 72%);
}

.job-card-top,
.job-card-bottom {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-sm);
}

.job-card-title {
  font-size: var(--font-size-body);
  font-weight: 600;
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.job-card-salary {
  font-size: var(--font-size-description);
  font-weight: 600;
  color: var(--color-primary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.job-card-meta {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.job-card-status {
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
  white-space: nowrap;
}

.sidebar-pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-md);
  padding-top: var(--space-sm);
  border-top: 1px solid var(--color-border);
}

.pager-arrow {
  width: 28px;
  height: 28px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text-secondary);
}

.pager-arrow:disabled {
  opacity: 0.4;
}

.pager-num {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.job-detail-panel {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  padding: var(--space-xl);
  box-shadow: var(--shadow-card);
}

.detail-empty,
.detail-loading,
.detail-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
}

.detail-title-group {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  flex-wrap: wrap;
  min-width: 0;
}

.detail-title {
  font-size: var(--font-size-page);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.status-dropdown-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-size: var(--font-size-description);
  font-weight: 500;
  transition:
    background-color var(--duration-fast),
    border-color var(--duration-fast);
}

.status-dropdown-btn:hover:not(:disabled) {
  border-color: var(--color-primary);
}

.detail-head-ops {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  flex-shrink: 0;
}

.detail-head-ops .el-button {
  margin-left: 0;
}

.prepare-menu-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
  padding: var(--space-2xs) 0;
}

.prepare-menu-item strong {
  font-size: var(--font-size-description);
  font-weight: 600;
  color: var(--color-text);
}

.prepare-menu-item span {
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
}

.detail-meta-block {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-md);
}

.detail-meta-line {
  font-size: var(--font-size-body);
  color: var(--color-text-secondary);
}

.source-link {
  font-size: var(--font-size-description);
  font-weight: 500;
  color: var(--color-primary);
  text-decoration: none;
}

.source-link:hover {
  text-decoration: underline;
}

.source-platform-only {
  font-size: var(--font-size-description);
  color: var(--color-text-muted);
}

.linked-resumes-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  background: var(--color-background);
}

.linked-head {
  display: flex;
  align-items: baseline;
  gap: var(--space-sm);
}

.linked-title {
  font-size: var(--font-size-card);
  font-weight: 600;
  color: var(--color-text);
}

.linked-count {
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.linked-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

.linked-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  max-width: 100%;
  padding: var(--space-xs) var(--space-sm) var(--space-xs) var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  transition: border-color var(--duration-fast);
}

.linked-chip:hover {
  border-color: var(--color-primary);
}

.linked-chip-title {
  padding: 0;
  border: 0;
  background: transparent;
  font-size: var(--font-size-description);
  font-weight: 500;
  color: var(--color-text);
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.linked-chip-title:hover {
  color: var(--color-primary);
}

.chip-more-btn {
  width: 28px;
  height: 28px;
  padding: 0;
  color: var(--color-text-muted);
}

.linked-empty {
  font-size: var(--font-size-description);
  color: var(--color-text-muted);
}

.detail-tabs-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.detail-tabs-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  border-bottom: 1px solid var(--color-border);
}

.detail-tab-buttons {
  display: flex;
  align-items: center;
  gap: var(--space-xl);
}

.detail-tab-btn {
  position: relative;
  padding: var(--space-sm) 0 var(--space-md);
  border: 0;
  background: transparent;
  font-size: var(--font-size-body);
  font-weight: 500;
  color: var(--color-text-secondary);
}

.detail-tab-btn:hover {
  color: var(--color-primary);
}

.detail-tab-btn.active {
  color: var(--color-primary-hover);
  font-weight: 600;
}

.detail-tab-btn.active::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background: var(--color-primary);
}

.tab-content-box {
  flex: 1;
}

.jd-prose {
  font-size: var(--font-size-body);
  color: var(--color-text);
  line-height: 1.75;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.jd-prose.is-clamped {
  display: -webkit-box;
  -webkit-line-clamp: 10;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.tab-empty-copy {
  font-size: var(--font-size-description);
  color: var(--color-text-muted);
}

@media (max-width: 960px) {
  .jobs-workspace {
    grid-template-columns: 1fr;
  }

  .sidebar-sticky {
    position: static;
  }
}
</style>
