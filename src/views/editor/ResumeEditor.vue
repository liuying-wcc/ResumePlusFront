<template>
  <main class="editor-page">
    <ToolBar :read-only="!store.hydrated" @fullscreen="fullscreenOpen = true" />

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
              <ModulePanel @pick-material="openMaterialPicker" />
            </div>

            <div v-else-if="activeWorkspace === 'material'" key="material" class="stage-pane is-padded">
              <MaterialPickerPanel
                :initial-category="materialCategory"
                @preview-diff="diffPreviewData = $event"
                @applied="handleMaterialApplied"
                @cancel="switchWorkspace('editor')"
              />
            </div>

            <!-- TODO(Batch 6): 接入完整 AI 助手流式对话、岗位 JD 带入、素材推荐与安全采纳 -->
            <div v-else-if="activeWorkspace === 'assistant'" key="assistant" class="stage-pane is-padded assistant-placeholder">
              <StatePanel
                variant="empty"
                title="AI 助手将于第 6 批次开放"
                description="当前已完成无 AI 的完整求职编辑与 PDF 导出闭环；请先使用「简历编辑」与「素材选取」，后续批次将统一开放流式 AI 助手、按岗推荐素材与安全采纳。"
                action-text="返回简历编辑"
                @action="switchWorkspace('editor')"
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
                    <h4 class="jd-notes-title">个人备注（仅本人可见，不进入 PDF）</h4>
                    <p class="jd-text">{{ job.notes }}</p>
                  </template>
                </article>
              </el-scrollbar>
            </div>
          </Transition>
        </div>
      </section>

      <PreviewCanvas
        class="editor-right"
        :assistant="false"
        :editable="activeWorkspace === 'editor'"
        :suggestions="[]"
        :locked="false"
        :loading="false"
        :diff-preview-data="diffPreviewData"
        :mode-label="activeWorkspace === 'material' ? EDITOR_TERMS.formalDraft : EDITOR_TERMS.livePreview"
        @select-module="handleSelectModule"
      />
    </div>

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
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getJobDetail, label } from '@/api/jobs'
import { EDITOR_TERMS } from '@/constants/terms'
import { useEditorStore } from '@/stores/editor'
import ToolBar from '@/components/editor/ToolBar.vue'
import ModulePanel from '@/components/editor/ModulePanel.vue'
import MaterialPickerPanel from '@/components/editor/MaterialPickerPanel.vue'
import PreviewCanvas from '@/components/editor/PreviewCanvas.vue'
import ResumePreview from '@/components/resume/ResumePreview.vue'
import StatePanel from '@/components/common/StatePanel.vue'

const VALID_TABS = new Set(['editor', 'material', 'assistant', 'job'])

const route = useRoute()
const router = useRouter()
const store = useEditorStore()

const activeWorkspace = ref(resolveTab(route.query.tab))
const materialCategory = ref('project')
const diffPreviewData = ref(null)
const fullscreenOpen = ref(false)
const fullscreenPage = ref(1)
const fullscreenPageCount = ref(1)
const job = ref(null)
const jobLoading = ref(false)
const jobError = ref('')

let moduleTimer = null
let metaTimer = null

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
  } catch (error) {
    if (!error?.handled) {
      ElMessage.error(error?.message || '简历加载失败')
    }
  }
}

function reloadResume() {
  void loadCurrentResume(route.params.id)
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
    if (!store.hydrated) return
    clearTimeout(moduleTimer)
    moduleTimer = setTimeout(() => store.saveDirtyModules(), 500)
  },
  { deep: true, flush: 'sync' },
)

watch(
  () => store.meta,
  () => {
    if (!store.hydrated) return
    clearTimeout(metaTimer)
    metaTimer = setTimeout(() => store.saveMeta(), 600)
  },
  { deep: true, flush: 'sync' },
)

function handleBeforeUnload(event) {
  if (!store.hydrated || !store.dirty) return
  store.flushOnUnload()
  event.preventDefault()
  event.returnValue = ''
}

onBeforeRouteLeave(async () => {
  clearTimeout(moduleTimer)
  clearTimeout(metaTimer)
  if (!store.hydrated || !store.dirty) return true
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
  padding: var(--space-md) var(--space-xl);
  gap: var(--space-lg);
  overflow: hidden;
}

.editor-workspace {
  width: clamp(500px, 49%, 780px);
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
  gap: var(--space-xl);
  padding: 0 var(--space-xl);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
  flex-shrink: 0;
}

.workspace-tab {
  position: relative;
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
  padding: var(--space-lg) var(--space-xl);
}

.assistant-placeholder {
  justify-content: center;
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
