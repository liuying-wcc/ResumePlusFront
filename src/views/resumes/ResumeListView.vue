<template>
  <div class="resume-library-page">
      <header class="library-toolbar">
        <h1 class="sr-only">简历库</h1>
        <div class="toolbar-filter-group">
          <el-select
            v-model="store.jobId"
            filterable
            clearable
            placeholder="全部岗位"
            class="job-filter-select"
            @change="handleFilterChange"
          >
            <el-option label="未关联" :value="0" />
            <el-option
              v-for="job in jobList"
              :key="job.id"
              :value="job.id"
              :label="formatJobLabel(job)"
            />
          </el-select>

          <span class="library-count">
            {{ store.loading && !store.loaded ? '加载中…' : `共 ${store.total} 份正式简历` }}
          </span>
        </div>

        <div class="toolbar-actions">
          <el-button type="primary" :icon="Plus" @click="openCreateDialog">
            新建简历
          </el-button>
        </div>
      </header>

      <Transition name="panel-fade">
        <FeedbackBanner
          v-if="hiddenResultTip"
          tone="info"
          :title="hiddenResultTip.title"
          :description="hiddenResultTip.description"
          action-text="查看结果"
          action-link
          dismissible
          @action="revealHiddenResult"
          @dismiss="hiddenResultTip = null"
        />
      </Transition>

      <section class="library-content" aria-live="polite" :aria-busy="store.loading">
        <ListSkeleton
          v-if="store.loading && !store.loaded"
          variant="card"
          :rows="6"
          label="正在加载简历…"
        />

        <div v-else-if="store.error && !store.list.length" class="library-empty-wrap">
          <StatePanel
            variant="error"
            title="简历列表加载失败"
            :description="store.error"
            action-text="重新加载"
            @action="store.fetchResumes(store.page)"
          />
        </div>

        <div v-else-if="!store.loading && store.loaded && store.list.length === 0" class="library-empty-wrap">
          <StatePanel
            v-if="store.jobId != null"
            variant="unmatched"
            title="当前筛选下没有简历"
            description="清除岗位筛选即可查看全部正式简历。"
            action-text="清除筛选"
            @action="clearJobFilter"
          />
          <StatePanel
            v-else
            variant="empty"
            title="还没有简历"
            description="选择喜欢的模板，创建你的第一份正式简历。"
            action-text="新建简历"
            @action="openCreateDialog"
          />
        </div>

        <div v-else v-loading="store.loading" class="resume-grid">
          <article v-for="r in store.list" :key="r.id" class="resume-card">
            <button
              type="button"
              class="card-thumb"
              :aria-label="`编辑简历：${r.title}`"
              @click="goEdit(r.id)"
            >
              <el-image
                v-if="templateThumb(r.templateId) && !failedThumbs.has(r.templateId)"
                fit="cover"
                :src="templateThumb(r.templateId)"
                class="card-thumb-img"
                alt=""
                loading="lazy"
                @error="failedThumbs.add(r.templateId)"
              />
              <div v-else class="mini-paper" aria-hidden="true">
                <span class="mini-head" />
                <span class="mini-line is-wide" />
                <span class="mini-line" />
                <span class="mini-line is-med" />
                <span class="mini-line" />
                <span class="mini-line is-short" />
              </div>
            </button>

            <div class="card-info">
              <div class="card-head">
                <button
                  type="button"
                  class="card-title-btn"
                  :title="r.title"
                  @click="goEdit(r.id)"
                >
                  {{ r.title }}
                </button>

                <el-dropdown
                  trigger="click"
                  :disabled="busyResumeId === r.id"
                  @command="(cmd) => handleCommand(cmd, r)"
                >
                  <el-button
                    text
                    class="card-more-btn"
                    :icon="MoreFilled"
                    :disabled="busyResumeId === r.id"
                    :aria-label="`更多操作：${r.title}`"
                  />
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="top">
                        {{ r.isTop ? '取消置顶' : '置顶' }}
                      </el-dropdown-item>
                      <el-dropdown-item command="edit">编辑</el-dropdown-item>
                      <el-dropdown-item command="duplicate">复制</el-dropdown-item>
                      <el-dropdown-item command="delete" divided>删除</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>

              <button
                type="button"
                class="card-job-btn"
                :class="{ 'is-unlinked': !r.jobId }"
                :title="jobDisplayText(r)"
                @click="openBindDialog(r)"
              >
                {{ jobDisplayText(r) }}
              </button>

              <div class="card-meta-row">
                <span class="card-template">{{ r.templateName || '默认模板' }}</span>
                <span v-if="r.isTop" class="card-pinned">已置顶</span>
              </div>

              <p class="card-caption">
                模板示意 · 更新于 {{ formatShortDate(r.updateTime) }}
              </p>
            </div>
          </article>
        </div>
      </section>

      <footer v-if="showPagination" class="library-pagination">
        <span class="page-summary">
          第 {{ pageRangeText }} 份，共 {{ store.total }} 份
        </span>
        <el-pagination
          :current-page="store.page"
          :page-size="store.pageSize"
          :total="store.total"
          layout="prev, pager, next"
          @current-change="handlePageChange"
        />
      </footer>

      <CreateResumeDialog
        v-model="createDialogOpen"
        :templates="templates"
        :jobs="jobList"
        :default-job-id="store.jobId && store.jobId > 0 ? store.jobId : null"
        @created="handleResumeCreated"
      />

      <el-dialog
        :model-value="!!bindingResume"
        title="关联岗位"
        width="min(460px, 94vw)"
        destroy-on-close
        @close="bindingResume = null"
      >
        <p v-if="bindingResume" class="bind-target-note">
          当前简历：<strong>{{ bindingResume.title }}</strong>
        </p>
        <el-select
          v-model="bindTargetJobId"
          filterable
          clearable
          placeholder="选择要关联的在用岗位（留空为未关联）"
          style="width: 100%"
        >
          <el-option
            v-for="job in jobList"
            :key="job.id"
            :value="job.id"
            :label="formatJobLabel(job)"
            :disabled="!!job.archived"
          />
        </el-select>
        <template #footer>
          <div class="dialog-footer">
            <el-button :disabled="bindingSaving" @click="bindingResume = null">取消</el-button>
            <el-button
              v-if="bindingResume?.jobId"
              :disabled="bindingSaving"
              @click="unbindCurrent"
            >
              解除关联
            </el-button>
            <el-button
              type="primary"
              :loading="bindingSaving"
              :disabled="!canConfirmBind"
              @click="confirmBind"
            >
              {{ bindConfirmText }}
            </el-button>
          </div>
        </template>
      </el-dialog>
    </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { MoreFilled, Plus } from '@element-plus/icons-vue'
import { getJobChoices, bindResume, label as formatJobLabel } from '@/api/jobs'
import { getTemplates } from '@/api/template'
import { useResumeStore } from '@/stores/resume'
import { formatShortDate } from '@/utils/date'
import { notifySuccess } from '@/utils/feedback'
import CreateResumeDialog from '@/components/resume/CreateResumeDialog.vue'
import FeedbackBanner from '@/components/common/FeedbackBanner.vue'
import ListSkeleton from '@/components/common/ListSkeleton.vue'
import StatePanel from '@/components/common/StatePanel.vue'

const router = useRouter()
const store = useResumeStore()

const jobList = ref([])
const templates = ref([])
const failedThumbs = reactive(new Set())
const createDialogOpen = ref(false)
const hiddenResultTip = ref(null)

const bindingResume = ref(null)
const bindTargetJobId = ref(null)
const bindingSaving = ref(false)
const busyResumeId = ref(null)

const showPagination = computed(() => store.total > store.pageSize)

const canConfirmBind = computed(() => {
  if (!bindingResume.value || bindingSaving.value) return false
  return (bindTargetJobId.value || null) !== (bindingResume.value.jobId || null)
})

const pageRangeText = computed(() => {
  if (!store.total) return '0'
  const start = (store.page - 1) * store.pageSize + 1
  const end = Math.min(store.page * store.pageSize, store.total)
  return `${start}–${end}`
})

const bindConfirmText = computed(() => {
  const r = bindingResume.value
  if (r?.jobId && bindTargetJobId.value && r.jobId !== bindTargetJobId.value) {
    return '确认改绑'
  }
  return '保存关联'
})

function templateThumb(templateId) {
  return templates.value.find((item) => item.id === templateId)?.thumbnail || ''
}

function jobDisplayText(r) {
  if (!r.jobId) return '+ 关联岗位'
  const matched = jobList.value.find((j) => j.id === r.jobId)
  return matched ? formatJobLabel(matched) : r.jobLabel || '已关联岗位'
}

async function loadTemplates() {
  try {
    templates.value = (await getTemplates()) || []
  } catch {
    // 模板加载失败时由打开弹窗重试或使用空列表兜底
  }
}

function handleFilterChange() {
  hiddenResultTip.value = null
  store.fetchResumes(1)
}

function clearJobFilter() {
  hiddenResultTip.value = null
  store.jobId = undefined
  store.fetchResumes(1)
}

function handlePageChange(nextPage) {
  store.fetchResumes(nextPage)
}

function openCreateDialog() {
  if (!templates.value.length) loadTemplates()
  createDialogOpen.value = true
}

async function handleResumeCreated({ id, mode, jobId }) {
  notifySuccess('简历已创建')
  if (id) {
    const tab = mode === 'manual' ? 'material' : mode === 'ai' ? 'assistant' : undefined
    router.push({ path: `/resumes/${id}`, query: tab ? { tab } : undefined })
    return
  }
  await store.fetchResumes(1)
  if (store.jobId != null && (jobId ?? 0) !== store.jobId) {
    hiddenResultTip.value = {
      title: '新简历已创建，但被当前岗位筛选隐藏',
      description: '可切换到对应筛选范围查看新创建的简历。',
      targetJobId: jobId ?? 0,
    }
  }
}

function revealHiddenResult() {
  if (!hiddenResultTip.value) return
  store.jobId = hiddenResultTip.value.targetJobId
  hiddenResultTip.value = null
  store.fetchResumes(1)
}

function goEdit(id) {
  router.push(`/resumes/${id}`)
}

function openBindDialog(r) {
  bindingResume.value = r
  bindTargetJobId.value = r.jobId || null
}

async function unbindCurrent() {
  bindTargetJobId.value = null
  await confirmBind()
}

async function confirmBind() {
  const r = bindingResume.value
  if (!r || bindingSaving.value) return

  if (r.jobId && bindTargetJobId.value && r.jobId !== bindTargetJobId.value) {
    const confirmed = await ElMessageBox.confirm(
      '将解除原岗位关联并绑定到新目标岗位，简历正文与排版保持不变。确认继续？',
      '确认改绑岗位',
      { confirmButtonText: '确认改绑', cancelButtonText: '取消', type: 'warning' },
    ).catch(() => false)
    if (!confirmed) return
  }

  bindingSaving.value = true
  try {
    await bindResume(r.id, bindTargetJobId.value || null, r.jobId || null)
    bindingResume.value = null
    await store.fetchResumes(store.page)
  } finally {
    bindingSaving.value = false
  }
}

async function handleCommand(command, r) {
  if (command === 'edit') {
    goEdit(r.id)
    return
  }
  if (busyResumeId.value === r.id) return
  if (command === 'top') {
    busyResumeId.value = r.id
    try {
      await store.topResume(r.id, !r.isTop)
      await store.fetchResumes(store.page)
    } catch (error) {
      if (!error?.handled) ElMessage.error(error?.message || '更新置顶失败')
    } finally {
      busyResumeId.value = null
    }
    return
  }
  if (command === 'duplicate') {
    busyResumeId.value = r.id
    try {
      const newId = await store.copyResume(r.id)
      if (!newId) return
      notifySuccess('已生成未关联岗位的独立副本')
      goEdit(newId)
    } catch (error) {
      if (!error?.handled) ElMessage.error(error?.message || '复制简历失败')
    } finally {
      busyResumeId.value = null
    }
    return
  }
  if (command === 'delete') {
    const confirmed = await ElMessageBox.confirm(
      `删除「${r.title}」后，该简历正文及排版配置将无法恢复，但不会影响基础简历素材。`,
      '确认删除简历',
      {
        confirmButtonText: '删除简历',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger',
      },
    ).catch(() => false)
    if (!confirmed) return
    busyResumeId.value = r.id
    try {
      await store.removeResume(r.id)
      const nextPage = store.list.length <= 1 && store.page > 1 ? store.page - 1 : store.page
      await store.fetchResumes(nextPage)
    } catch (error) {
      if (!error?.handled) ElMessage.error(error?.message || '删除简历失败')
    } finally {
      busyResumeId.value = null
    }
  }
}

onMounted(() => {
  getJobChoices()
    .then((data) => {
      jobList.value = data?.jobs || []
    })
    .catch(() => {})
  loadTemplates()
  store.fetchResumes(store.page)
})
</script>

<style scoped>
.resume-library-page {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.library-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-lg);
  flex-wrap: wrap;
}

.toolbar-filter-group {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  flex-wrap: wrap;
}

.library-count {
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.toolbar-actions {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  flex-wrap: wrap;
}

.toolbar-actions .el-button {
  margin-left: 0;
}

.job-filter-select {
  width: 200px;
}

.library-content {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.library-empty-wrap {
  flex: 1;
  display: flex;
  flex-direction: column;
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--card-radius);
  background: var(--card-bg);
}

.resume-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-lg);
  align-items: stretch;
}

.resume-card {
  display: flex;
  align-items: stretch;
  gap: var(--space-lg);
  min-width: 0;
  padding: var(--space-lg);
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: var(--card-radius);
  box-shadow: var(--shadow-card);
  transition: border-color var(--duration-fast);
}

.resume-card:hover {
  border-color: var(--color-border-strong);
}

.card-thumb {
  width: 82px;
  min-height: 112px;
  flex-shrink: 0;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-background);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.card-thumb-img {
  display: block;
  width: 100%;
  height: 100%;
}

.mini-paper {
  flex: 1;
  padding: var(--space-sm);
  background: var(--color-surface);
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.mini-head {
  display: block;
  height: 5px;
  width: 60%;
  border-radius: var(--radius-xs);
  background: var(--color-primary);
}

.mini-line {
  display: block;
  height: 3.5px;
  width: 100%;
  border-radius: var(--radius-xs);
  background: var(--color-border);
}

.mini-line.is-wide {
  width: 85%;
  background: var(--color-border-strong);
}

.mini-line.is-med {
  width: 74%;
}

.mini-line.is-short {
  width: 52%;
}

.card-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-xs);
}

.card-title-btn {
  flex: 1;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  font-size: var(--font-size-card);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-title-btn:hover {
  color: var(--color-primary);
}

.card-more-btn {
  width: 32px;
  height: 32px;
  padding: 0;
  margin: -4px -6px 0 0;
  flex-shrink: 0;
  color: var(--color-text-secondary);
}

.card-job-btn {
  align-self: flex-start;
  max-width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-primary);
  font-size: var(--font-size-description);
  font-weight: 500;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-job-btn:hover {
  color: var(--color-primary-hover);
  text-decoration: underline;
}

.card-job-btn.is-unlinked {
  color: var(--color-text-secondary);
}

.card-job-btn.is-unlinked:hover {
  color: var(--color-primary);
}

.card-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  margin-top: auto;
  font-size: var(--font-size-description);
}

.card-template {
  color: var(--color-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-pinned {
  color: var(--color-primary);
  font-weight: 600;
  white-space: nowrap;
}

.card-caption {
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.library-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
  padding-top: var(--space-sm);
}

.page-summary {
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.bind-target-note {
  margin-bottom: var(--space-md);
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
}

.dialog-footer .el-button {
  margin-left: 0;
}

@media (max-width: 1200px) {
  .resume-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .resume-grid {
    grid-template-columns: 1fr;
  }
}
</style>
