<template>
  <main class="editor-page">
    <ToolBar
      :read-only="editorLocked"
      :ai-locked="chat.locked"
      @fullscreen="fullscreenOpen = true"
    />

    <div v-if="store.conflictError" class="conflict-bar">
      <FeedbackBanner
        tone="danger"
        title="检测到跨窗口版本冲突，已暂停自动保存"
        :description="store.conflictError"
        action-text="加载最新内容"
        @action="handleReloadLatest"
      />
    </div>

    <div v-if="store.loadError && !store.loading" class="editor-load-error">
      <StatePanel
        variant="error"
        title="简历加载失败"
        :description="store.loadError"
        action-text="重新加载"
        @action="reloadResume"
      />
      <el-button text @click="router.push('/resumes')">返回简历库</el-button>
    </div>

    <div v-else v-loading="store.loading" class="editor-body">
      <section class="editor-workspace" aria-label="简历工作区">
        <header class="workspace-tabs-bar" role="tablist" aria-label="工作区切换">
          <button
            type="button"
            role="tab"
            class="workspace-tab"
            :class="{ active: activeWorkspace === 'editor' }"
            :aria-selected="activeWorkspace === 'editor'"
            @click="switchWorkspace('editor')"
          >
            {{ EDITOR_TERMS.tabEditor }}
          </button>
          <button
            type="button"
            role="tab"
            class="workspace-tab"
            :class="{ active: activeWorkspace === 'material' }"
            :aria-selected="activeWorkspace === 'material'"
            @click="switchWorkspace('material')"
          >
            {{ EDITOR_TERMS.tabMaterial }}
          </button>
          <button
            type="button"
            role="tab"
            class="workspace-tab"
            :class="{ active: activeWorkspace === 'assistant' }"
            :aria-selected="activeWorkspace === 'assistant'"
            @click="switchWorkspace('assistant')"
          >
            {{ EDITOR_TERMS.tabAssistant }}
            <span v-if="chat.suggestions.length" class="tab-badge">
              {{ chat.suggestions.length }}
            </span>
          </button>
          <button
            v-if="store.jobId"
            type="button"
            role="tab"
            class="workspace-tab"
            :class="{ active: activeWorkspace === 'job' }"
            :aria-selected="activeWorkspace === 'job'"
            @click="switchWorkspace('job')"
          >
            {{ EDITOR_TERMS.tabJob }}
          </button>
        </header>

        <div class="workspace-stage">
          <Transition name="panel-fade" mode="out-in">
            <div v-if="activeWorkspace === 'editor'" key="editor" class="stage-pane">
              <div v-if="chat.locked" class="lock-notice-bar">
                <FeedbackBanner
                  tone="info"
                  compact
                  :title="AI_TERMS.aiGeneratingBadge"
                  description="AI 助手正在生成或处理建议，完成后自动恢复编辑。"
                  action-text="前往查看"
                  @action="switchWorkspace('assistant')"
                />
              </div>
              <div class="pane-inner" :inert="editorLocked">
                <ModulePanel @pick-material="openMaterialPicker" />
              </div>
            </div>

            <div
              v-else-if="activeWorkspace === 'material'"
              key="material"
              class="stage-pane is-padded"
            >
              <div v-if="chat.locked" class="lock-notice-bar is-flush">
                <FeedbackBanner
                  tone="info"
                  compact
                  :title="AI_TERMS.aiGeneratingBadge"
                  description="AI 助手处理完成后即可继续选取素材写入。"
                  action-text="前往查看"
                  @action="switchWorkspace('assistant')"
                />
              </div>
              <div class="pane-inner" :inert="editorLocked">
                <MaterialPickerPanel
                  :initial-category="materialCategory"
                  @preview-diff="diffPreviewData = $event"
                  @applied="handleMaterialApplied"
                  @cancel="switchWorkspace('editor')"
                />
              </div>
            </div>

            <div v-else-if="activeWorkspace === 'assistant'" key="assistant" class="stage-pane">
              <AIChatPanel
                ref="aiPanelRef"
                :chat="chat"
                :visible="activeWorkspace === 'assistant'"
                :job-label="jobLabelText"
                :unlinked-job="!store.jobId"
                @quote="handleQuote"
                @resolve="chat.resolveSuggestion"
                @locate="handleLocateSuggestion"
                @bind-job="openBindJobDialog"
              />
            </div>

            <div v-else-if="activeWorkspace === 'job'" key="job" class="stage-pane is-padded">
              <div v-if="jobLoading" class="jd-loading">正在加载岗位说明…</div>
              <StatePanel
                v-else-if="jobError"
                variant="error"
                title="岗位说明加载失败"
                :description="jobError"
                action-text="重新加载"
                @action="loadJobDetail"
              />
              <el-scrollbar v-else-if="job">
                <article class="job-description">
                  <h3 class="jd-title">{{ label(job) }}</h3>
                  <p class="jd-meta">
                    {{ [job.department, job.city, job.salary].filter(Boolean).join('  /  ') }}
                  </p>
                  <div class="jd-divider" />
                  <p class="jd-text">{{ job.description || '暂未填写职位说明' }}</p>
                  <template v-if="job.notes">
                    <div class="jd-divider" />
                    <h4 class="jd-notes-title">个人备注（仅本人可见，不进入 PDF 与 AI 上下文）</h4>
                    <p class="jd-text">{{ job.notes }}</p>
                  </template>
                </article>
              </el-scrollbar>
            </div>
          </Transition>
        </div>
      </section>

      <PreviewCanvas
        ref="previewRef"
        class="editor-right"
        :assistant="activeWorkspace === 'assistant'"
        :editable="activeWorkspace === 'editor' && !editorLocked"
        :suggestions="chat.suggestions"
        :locked="chat.locked || Boolean(store.conflictError)"
        :loading="chat.suggestionsLoading"
        :diff-preview-data="diffPreviewData"
        :mode-label="
          activeWorkspace === 'material' ? EDITOR_TERMS.formalDraft : EDITOR_TERMS.livePreview
        "
        @select-module="handleSelectModule"
        @quote="handleQuote"
        @resolve="chat.resolveSuggestion"
      />
    </div>

    <!-- 一次性「AI 分步推荐」大弹窗：仅从新建简历选择「AI 推荐」进入时打开 -->
    <AiRecommendDialog
      v-if="recommendOpen"
      v-model="recommendOpen"
      @finished="recommendOpen = false"
    />

    <!-- 未关联岗位引导框触发的轻量原地关联岗位弹窗 -->
    <el-dialog
      v-model="bindJobOpen"
      title="关联目标岗位"
      width="min(460px, 92vw)"
      align-center
      destroy-on-close
    >
      <p class="bind-job-desc">
        关联在用目标岗位后，AI 助手将自动结合该岗位 JD 为你提供更有针对性的诊断与改写（不含个人备注）。
      </p>
      <el-select
        v-model="selectedBindJobId"
        placeholder="请选择在用目标岗位"
        filterable
        :loading="bindJobsLoading"
        style="width: 100%"
      >
        <el-option
          v-for="item in activeJobOptions"
          :key="item.id"
          :label="label(item)"
          :value="item.id"
        />
      </el-select>
      <template #footer>
        <el-button :disabled="bindJobSaving" @click="bindJobOpen = false">取消</el-button>
        <el-button
          type="primary"
          :loading="bindJobSaving"
          :disabled="!selectedBindJobId"
          @click="confirmBindJob"
        >
          确认关联
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="fullscreenOpen"
      :title="`${store.meta.title || '简历'} · 全屏预览`"
      width="min(920px, 94vw)"
      align-center
      destroy-on-close
      class="fullscreen-preview-dialog"
      @open="fullscreenPage = 1"
    >
      <div class="fullscreen-paper-wrap">
        <ResumePreview
          :data="store.previewData"
          :config="store.currentTemplate?.configJson"
          paged
          :current-page="fullscreenPage"
          @page-count="handleFullscreenPageCount"
        />
      </div>
      <template #footer>
        <div class="fullscreen-footer">
          <div class="fullscreen-pager" aria-label="全屏预览翻页">
            <el-button
              size="small"
              :disabled="fullscreenPage <= 1"
              @click="fullscreenPage -= 1"
            >
              上一页
            </el-button>
            <span class="fullscreen-page-text">{{ fullscreenPage }} / {{ fullscreenPageCount }}</span>
            <el-button
              size="small"
              :disabled="fullscreenPage >= fullscreenPageCount"
              @click="fullscreenPage += 1"
            >
              下一页
            </el-button>
          </div>
          <el-button type="primary" @click="fullscreenOpen = false">退出全屏预览</el-button>
        </div>
      </template>
    </el-dialog>
  </main>
</template>

<script setup>
import { computed, nextTick, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { bindResume, getJobChoices, getJobDetail, label } from '@/api/jobs'
import { AI_TERMS, EDITOR_TERMS } from '@/constants/terms'
import { useEditorStore } from '@/stores/editor'
import { useAIChat } from '@/composables/useAIChat'
import ToolBar from '@/components/editor/ToolBar.vue'
import ModulePanel from '@/components/editor/ModulePanel.vue'
import MaterialPickerPanel from '@/components/editor/MaterialPickerPanel.vue'
import AIChatPanel from '@/components/editor/AIChatPanel.vue'
import AiRecommendDialog from '@/components/editor/ai/AiRecommendDialog.vue'
import PreviewCanvas from '@/components/editor/PreviewCanvas.vue'
import ResumePreview from '@/components/resume/ResumePreview.vue'
import FeedbackBanner from '@/components/common/FeedbackBanner.vue'
import StatePanel from '@/components/common/StatePanel.vue'

const VALID_TABS = new Set(['editor', 'material', 'assistant', 'job'])

const route = useRoute()
const router = useRouter()
const store = useEditorStore()

const activeWorkspace = ref(resolveTab(route.query.tab))
const chat = useAIChat(store, activeWorkspace)
const aiPanelRef = ref(null)
const previewRef = ref(null)

const materialCategory = ref('project')
const diffPreviewData = ref(null)
const fullscreenOpen = ref(false)
const fullscreenPage = ref(1)
const fullscreenPageCount = ref(1)
const recommendOpen = ref(false)
const pendingRecommend = ref(route.query.recommend === '1')
const job = ref(null)
const jobLoading = ref(false)
const jobError = ref('')

const bindJobOpen = ref(false)
const bindJobsLoading = ref(false)
const bindJobSaving = ref(false)
const bindJobList = ref([])
const selectedBindJobId = ref(null)

let moduleTimer = null
let metaTimer = null

const editorLocked = computed(
  () => !store.hydrated || chat.locked || Boolean(store.conflictError),
)
const jobLabelText = computed(() => (job.value ? label(job.value) : ''))
const activeJobOptions = computed(() => bindJobList.value.filter((item) => !item.archived))

function resolveTab(raw) {
  const val = Array.isArray(raw) ? raw[0] : raw
  return VALID_TABS.has(val) ? val : 'editor'
}

function handleFullscreenPageCount(count) {
  fullscreenPageCount.value = Math.max(1, count)
  if (fullscreenPage.value > fullscreenPageCount.value) {
    fullscreenPage.value = fullscreenPageCount.value
  }
}

function switchWorkspace(tab) {
  if (tab === 'job' && !store.jobId) return
  if (tab !== 'material') diffPreviewData.value = null
  activeWorkspace.value = tab
}

function openMaterialPicker(category) {
  if (editorLocked.value) return
  if (category) materialCategory.value = category
  switchWorkspace('material')
}

function handleMaterialApplied() {
  diffPreviewData.value = null
  activeWorkspace.value = 'editor'
}

function handleSelectModule(tab) {
  if (tab) store.activeModule = tab
}

async function handleQuote(source, item, title) {
  chat.quote(source, item, title)
  await nextTick()
  aiPanelRef.value?.focus()
}

function handleLocateSuggestion(card) {
  previewRef.value?.locateCard(card)
}

async function openBindJobDialog() {
  selectedBindJobId.value = null
  bindJobOpen.value = true
  if (bindJobList.value.length) return
  bindJobsLoading.value = true
  try {
    const data = await getJobChoices()
    bindJobList.value = data?.jobs || []
  } catch {
    bindJobList.value = []
  } finally {
    bindJobsLoading.value = false
  }
}

async function confirmBindJob() {
  if (!selectedBindJobId.value || !store.resumeId || bindJobSaving.value) return
  bindJobSaving.value = true
  try {
    await bindResume(store.resumeId, selectedBindJobId.value, store.jobId || null)
    store.setJobId(selectedBindJobId.value)
    bindJobOpen.value = false
    await loadJobDetail()
    ElMessage.success({ message: '已关联目标岗位，后续对话将自动带入岗位说明', grouping: true })
  } catch (error) {
    if (!error?.handled) ElMessage.error(error?.message || '关联岗位失败，请重试')
  } finally {
    bindJobSaving.value = false
  }
}

async function loadJobDetail() {
  const id = store.jobId
  if (!id) {
    job.value = null
    jobError.value = ''
    return
  }
  if (job.value && Number(job.value.id) === Number(id) && !jobError.value) return
  job.value = null
  jobError.value = ''
  jobLoading.value = true
  try {
    const detail = await getJobDetail(id)
    if (store.jobId === id) job.value = detail
  } catch (error) {
    if (store.jobId === id) {
      jobError.value = error?.message || '请稍后重试获取岗位信息。'
    }
  } finally {
    if (store.jobId === id) jobLoading.value = false
  }
}

async function loadCurrentResume(id) {
  if (!id) return
  diffPreviewData.value = null
  job.value = null
  jobError.value = ''
  try {
    await store.loadResume(id)
    if (activeWorkspace.value === 'job' && !store.jobId) {
      activeWorkspace.value = 'editor'
    }
    if (pendingRecommend.value && store.jobId) {
      pendingRecommend.value = false
      recommendOpen.value = true
      const nextQuery = { ...route.query }
      delete nextQuery.recommend
      void router.replace({ query: nextQuery })
    } else if (pendingRecommend.value) {
      pendingRecommend.value = false
    }
  } catch (error) {
    if (!error?.handled) {
      ElMessage.error(error?.message || '简历加载失败')
    }
  }
}

function reloadResume() {
  void loadCurrentResume(route.params.id)
}

async function handleReloadLatest() {
  await store.reloadLatest()
  if (activeWorkspace.value === 'assistant' && chat.cid) {
    void chat.loadSuggestions(chat.cid)
  }
  ElMessage.success({ message: '已同步最新简历内容', grouping: true })
}

watch(
  () => route.query.tab,
  (tab) => {
    const resolved = resolveTab(tab)
    if (resolved === 'job' && !store.jobId) return
    switchWorkspace(resolved)
  },
)

watch(
  () => route.params.id,
  (nextId, prevId) => {
    if (nextId && nextId !== prevId) {
      pendingRecommend.value = route.query.recommend === '1'
      recommendOpen.value = false
      void loadCurrentResume(nextId)
    }
  },
)

watch([() => store.jobId, activeWorkspace], ([id, tab]) => {
  if (!id) {
    job.value = null
    jobError.value = ''
    if (tab === 'job') activeWorkspace.value = 'editor'
    return
  }
  if (tab === 'job' || !job.value) {
    void loadJobDetail()
  }
})

watch(
  () => store.content,
  () => {
    if (!store.hydrated || store.conflictError || chat.locked) return
    clearTimeout(moduleTimer)
    moduleTimer = setTimeout(() => store.saveDirtyModules(), 500)
  },
  { deep: true, flush: 'sync' },
)

watch(
  () => store.meta,
  () => {
    if (!store.hydrated || store.conflictError || chat.locked) return
    clearTimeout(metaTimer)
    metaTimer = setTimeout(() => store.saveMeta(), 600)
  },
  { deep: true, flush: 'sync' },
)

function handleBeforeUnload(event) {
  if (!store.hydrated || !store.dirty || store.conflictError) return
  store.flushOnUnload()
  event.preventDefault()
  event.returnValue = ''
}

onBeforeRouteLeave(async () => {
  clearTimeout(moduleTimer)
  clearTimeout(metaTimer)
  if (!store.hydrated || !store.dirty || store.conflictError) return true
  const saved = await store.flushPendingSaves()
  if (!saved) {
    ElMessage.error(store.saveError || store.titleError || '当前修改尚未保存完成，请重试后再离开')
    return false
  }
  return true
})

onMounted(() => {
  window.addEventListener('beforeunload', handleBeforeUnload)
  void loadCurrentResume(route.params.id)
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload)
  clearTimeout(moduleTimer)
  clearTimeout(metaTimer)
})
</script>

<style scoped>
.editor-page {
  height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--workspace-background);
}

.conflict-bar {
  padding: var(--space-sm) var(--space-xl) 0;
  flex-shrink: 0;
}

.editor-load-error {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-md);
  padding: var(--space-xl);
}

.editor-body {
  flex: 1;
  display: flex;
  min-height: 0;
  padding: var(--space-md) var(--space-lg);
  gap: var(--space-md);
  overflow: hidden;
}

.editor-workspace {
  width: clamp(540px, 52%, 860px);
  flex-shrink: 0;
  background: var(--color-surface);
  border-radius: var(--card-radius);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-card);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.workspace-tabs-bar {
  display: flex;
  align-items: center;
  gap: var(--space-lg);
  padding: 0 var(--space-lg);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
  flex-shrink: 0;
}

.workspace-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  height: 52px;
  padding: 0 var(--space-xs);
  border: 0;
  background: transparent;
  font-size: var(--font-size-body);
  font-weight: 500;
  color: var(--color-text-secondary);
  white-space: nowrap;
  transition: color var(--duration-fast);
}

.workspace-tab:hover {
  color: var(--color-primary);
}

.workspace-tab.active {
  color: var(--color-primary-hover);
  font-weight: 600;
}

.workspace-tab.active::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  border-radius: var(--radius-xs) var(--radius-xs) 0 0;
  background: var(--color-primary);
}

.tab-badge {
  padding: 0 var(--space-xs);
  border-radius: var(--radius-xs);
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-size: var(--font-size-micro);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.workspace-stage {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.stage-pane {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.stage-pane.is-padded {
  padding: var(--space-md) var(--space-lg);
}

.lock-notice-bar {
  padding: var(--space-md) var(--space-lg) 0;
  flex-shrink: 0;
}

.lock-notice-bar.is-flush {
  padding: 0 0 var(--space-md);
}

.pane-inner {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.job-description {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.jd-title {
  font-size: var(--font-size-section);
  font-weight: 600;
  color: var(--color-text);
}

.jd-meta {
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
}

.jd-divider {
  height: 1px;
  background: var(--color-border);
  margin: var(--space-sm) 0;
}

.jd-text {
  font-size: var(--font-size-body);
  color: var(--color-text);
  line-height: 1.75;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.jd-notes-title {
  margin: 0;
  font-size: var(--font-size-body);
  font-weight: 600;
  color: var(--color-text);
}

.jd-loading {
  font-size: var(--font-size-description);
  color: var(--color-text-muted);
}

.bind-job-desc {
  margin-bottom: var(--space-md);
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
}

.editor-right {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  background: transparent;
  padding: 0;
}

.fullscreen-paper-wrap {
  height: 76vh;
  padding: var(--space-md);
  background: var(--color-surface-muted);
  border-radius: var(--radius-sm);
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.fullscreen-paper-wrap::-webkit-scrollbar {
  display: none;
}

.fullscreen-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
}

.fullscreen-pager {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}

.fullscreen-page-text {
  min-width: 44px;
  text-align: center;
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}

@media (max-width: 1200px) {
  .editor-page {
    height: auto;
    min-height: 100dvh;
  }

  .editor-body {
    flex-direction: column;
    overflow: visible;
  }

  .editor-workspace {
    width: 100%;
    height: 620px;
  }

  .editor-right {
    flex: none;
    height: 75dvh;
    min-height: 480px;
  }
}
</style>
