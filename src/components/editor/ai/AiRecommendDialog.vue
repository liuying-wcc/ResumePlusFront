<template>
  <el-dialog
    :model-value="modelValue"
    width="min(1180px, 95vw)"
    align-center
    destroy-on-close
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    :show-close="false"
    class="ai-recommend-dialog"
  >
    <template #header>
      <div class="rec-header">
        <div class="rec-title-group">
          <h2 class="rec-title">{{ AI_TERMS.recommendTitle }}</h2>
          <span v-if="rec.job.value" class="rec-job-pill">
            {{ formatJobLabel(rec.job.value) }}
          </span>
        </div>

        <div class="rec-header-actions">
          <el-select
            v-if="rec.models.value.length > 1"
            v-model="rec.modelCode.value"
            size="small"
            class="rec-model-select"
            :disabled="rec.isRunning.value || rec.savingStep.value"
          >
            <el-option
              v-for="m in rec.models.value"
              :key="m.modelCode"
              :label="m.modelName"
              :value="m.modelCode"
            />
          </el-select>
          <el-button
            text
            size="small"
            :disabled="rec.savingStep.value"
            @click="requestExit"
          >
            退出向导
          </el-button>
        </div>
      </div>
    </template>

    <!-- 1. 读库初始化骨架（区别于 AI 生成态） -->
    <div v-if="rec.initializing.value" class="rec-init-skeleton">
      <ListSkeleton :rows="5" />
    </div>

    <!-- 2. 初始化失败 -->
    <div v-else-if="rec.initError.value" class="rec-init-error">
      <StatePanel
        variant="error"
        title="暂时无法开启智能生成"
        :description="rec.initError.value"
        action-text="重新检测"
        @action="rec.init"
      />
    </div>

    <!-- 3. 双栏分步主界面 -->
    <div v-else class="rec-body">
      <nav class="rec-stepper" aria-label="生成步骤">
        <button
          v-for="(step, idx) in rec.steps.value"
          :key="step.key"
          type="button"
          class="step-pill"
          :class="{
            active: idx === rec.currentIndex.value,
            done: rec.stepStates[step.key]?.confirmed,
          }"
          :disabled="rec.isRunning.value || rec.savingStep.value"
          @click="rec.goToStep(idx)"
        >
          <span class="step-index">
            {{ rec.stepStates[step.key]?.confirmed ? '✓' : idx + 1 }}
          </span>
          <span class="step-name">{{ step.label }}</span>
          <span v-if="step.mode === 'ai'" class="step-ai-mark" aria-hidden="true">✦</span>
        </button>
      </nav>

      <div class="rec-columns">
        <!-- 左栏：居中生成态 / 失败态 / 清晰分层编辑态 -->
        <section class="rec-left" aria-label="当前步骤内容">
          <template v-if="rec.currentStep.value && rec.currentState.value">
            <!-- AI 生成进行中：水平与垂直居中、简洁三步、零专有名词、无思考流 -->
            <div v-if="rec.isRunning.value" class="running-stage" role="status" aria-live="polite">
              <div class="running-card">
                <div class="running-emblem" aria-hidden="true">
                  <span class="pulse-dot" />
                </div>

                <div class="running-head">
                  <h3 class="running-title">正在整理「{{ rec.currentStep.value.label }}」</h3>
                  <span class="running-elapsed">已等待 {{ rec.currentState.value.elapsedSec }}s</span>
                </div>

                <div class="progress-rail" aria-hidden="true">
                  <div class="progress-fill" :style="{ width: progressWidth }" />
                </div>

                <ol class="simple-steps">
                  <li
                    v-for="(stage, sIdx) in stages"
                    :key="stage.key"
                    class="simple-step"
                    :class="stageStatus(sIdx)"
                  >
                    <span class="simple-step-left">
                      <span class="s-badge">
                        {{ stageStatus(sIdx) === 'done' ? '✓' : sIdx + 1 }}
                      </span>
                      <span>{{ stage.label }}</span>
                    </span>
                    <span class="s-state">{{ stageStateText(sIdx) }}</span>
                  </li>
                </ol>

                <el-button
                  size="small"
                  class="stop-btn"
                  :loading="rec.currentState.value.stopping"
                  @click="rec.stopActiveStream(true)"
                >
                  停止生成
                </el-button>
              </div>
            </div>

            <!-- 生成失败或主动停止 -->
            <div
              v-else-if="rec.currentState.value.status === 'error' || rec.currentState.value.status === 'cancelled'"
              class="running-stage"
            >
              <div class="error-box">
                <FeedbackBanner
                  :tone="rec.currentState.value.status === 'cancelled' ? 'warning' : 'danger'"
                  :title="rec.currentState.value.status === 'cancelled' ? '已停止本步生成' : '本步生成未完成'"
                  :description="rec.currentState.value.error"
                  action-text="重新生成"
                  @action="rec.runStep(rec.currentIndex.value, { force: true })"
                />
              </div>
            </div>

            <!-- 就绪态：零 AI 快选或 AI 定制结果 -->
            <template v-else-if="rec.currentState.value.status === 'ready' && rec.currentState.value.draft">
              <header class="step-head">
                <div class="step-head-left">
                  <h3 class="step-heading">{{ rec.currentStep.value.label }}</h3>
                  <span
                    class="step-mode-badge"
                    :class="rec.currentStep.value.mode === 'ai' ? 'is-ai' : 'is-manual'"
                  >
                    {{ rec.currentStep.value.mode === 'ai' ? '智能整理' : '直接选择' }}
                  </span>
                </div>

                <div class="step-head-right">
                  <span v-if="manualHelperText" class="step-helper">{{ manualHelperText }}</span>
                  <el-button
                    v-if="rec.currentStep.value.mode === 'ai'"
                    size="small"
                    :disabled="rec.savingStep.value"
                    @click="rec.runStep(rec.currentIndex.value, { force: true })"
                  >
                    重新生成
                  </el-button>
                </div>
              </header>

              <div
                v-if="rec.currentStep.value.mode === 'ai' && rec.currentState.value.rationale"
                class="rationale-bar"
              >
                <span class="rationale-badge">整理说明</span>
                <span class="rationale-text">{{ rec.currentState.value.rationale }}</span>
              </div>

              <div class="step-scroll">
                <FeedbackBanner
                  v-if="rec.currentState.value.error"
                  tone="danger"
                  compact
                  title="写入失败"
                  :description="rec.currentState.value.error"
                />
                <AiRecommendStepEditor
                  v-model:draft="rec.currentState.value.draft"
                  :step-key="rec.currentStep.value.key"
                  :step-label="rec.currentStep.value.label"
                  :step-mode="rec.currentStep.value.mode"
                  :missing-skills="rec.currentState.value.missingSkills"
                  :raw-skill-items="rec.rawSkillItems.value"
                  @add-skill="rec.addBlankSkill"
                  @append-raw-skill="rec.appendRawSkill"
                />
              </div>
            </template>
          </template>
        </section>

        <!-- 右栏：实时 A4 预览与页数提示 -->
        <aside class="rec-right" aria-label="实时简历预览">
          <div class="preview-bar">
            <span class="preview-bar-title">实时效果预览</span>
            <span class="preview-page-count">预计 {{ previewPages }} 页</span>
          </div>
          <div v-if="rec.isRunning.value && rec.currentStep.value" class="preview-running-strip">
            正在整理「{{ rec.currentStep.value.label }}」，完成后将自动更新预览…
          </div>
          <div class="preview-stage">
            <ResumePreview
              :data="rec.livePreviewData.value"
              :config="store.currentTemplate?.configJson"
              @page-count="previewPages = Math.max(1, $event)"
            />
          </div>
        </aside>
      </div>
    </div>

    <template #footer>
      <div v-if="!rec.initializing.value && !rec.initError.value" class="rec-footer">
        <div class="footer-left">
          <el-button
            :disabled="rec.currentIndex.value <= 0 || rec.isRunning.value || rec.savingStep.value"
            @click="rec.goToStep(rec.currentIndex.value - 1)"
          >
            上一步
          </el-button>
          <el-button
            text
            :disabled="rec.isRunning.value || rec.savingStep.value"
            @click="handleNext({ skip: true })"
          >
            跳过此步
          </el-button>
        </div>

        <div class="footer-right">
          <el-button
            type="primary"
            :loading="rec.savingStep.value"
            :disabled="rec.isRunning.value || rec.currentState.value?.status !== 'ready'"
            @click="handleNext({ skip: false })"
          >
            {{ rec.isLastStep.value ? '完成并进入编辑器' : '确认写入并下一步' }}
          </el-button>
        </div>
      </div>
      <div v-else class="rec-footer is-end">
        <el-button @click="emit('update:modelValue', false)">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { label as formatJobLabel } from '@/api/jobs'
import { AI_TERMS } from '@/constants/terms'
import { useEditorStore } from '@/stores/editor'
import { useAIRecommend } from '@/composables/useAIRecommend'
import FeedbackBanner from '@/components/common/FeedbackBanner.vue'
import ListSkeleton from '@/components/common/ListSkeleton.vue'
import StatePanel from '@/components/common/StatePanel.vue'
import ResumePreview from '@/components/resume/ResumePreview.vue'
import AiRecommendStepEditor from './AiRecommendStepEditor.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue', 'finished'])

const store = useEditorStore()
const rec = useAIRecommend(store)
const previewPages = ref(1)

const stages = [
  { key: 'analyzing', label: '读取岗位要求' },
  { key: 'generating', label: '筛选并润色内容' },
  { key: 'formatting', label: '生成建议结果' },
]

const activeStageIndex = computed(() => {
  const cur = rec.currentState.value?.stage || 'analyzing'
  if (cur === 'formatting') return 2
  if (cur === 'generating' || cur === 'refining') return 1
  return 0
})

const progressWidth = computed(() => {
  const widths = ['26%', '58%', '88%']
  return widths[activeStageIndex.value] || '26%'
})

const manualHelperText = computed(() => {
  const key = rec.currentStep.value?.key
  if (key === 'BASIC') return '已自动填入岗位信息，可直接调整'
  if (key === 'EDU') return '已按最高学历默认置顶'
  if (key === 'HONORS' || key === 'SUMMARY' || key === 'OPENSOURCE') return '勾选需要写入简历的内容'
  return ''
})

function stageStatus(idx) {
  if (idx < activeStageIndex.value) return 'done'
  if (idx === activeStageIndex.value) return 'active'
  return 'pending'
}

function stageStateText(idx) {
  if (idx < activeStageIndex.value) return '已完成'
  if (idx === activeStageIndex.value) return '进行中'
  return '待处理'
}

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      previewPages.value = 1
      void rec.init()
    }
  },
  { immediate: true },
)

async function requestExit() {
  const confirmed = await ElMessageBox.confirm(
    '退出后将无法再次打开本次生成向导。已确认写入的模块会保留在当前简历中，其余内容可继续在编辑器中完善。确认退出？',
    '确认退出向导',
    {
      confirmButtonText: '确认退出',
      cancelButtonText: '继续完善',
      type: 'warning',
    },
  ).catch(() => false)
  if (!confirmed) return
  await rec.stopActiveStream(true)
  emit('update:modelValue', false)
}

async function handleNext({ skip }) {
  const res = await rec.confirmCurrentAndNext({ skip })
  if (res.done) {
    ElMessage.success({ message: '简历内容已生成，可继续在编辑器中调整', grouping: true })
    emit('update:modelValue', false)
    emit('finished')
  }
}
</script>

<style scoped>
.rec-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
}

.rec-title-group {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  min-width: 0;
  flex-wrap: wrap;
}

.rec-title {
  margin: 0;
  font-size: var(--font-size-section);
  font-weight: 600;
  color: var(--color-text);
}

.rec-job-pill {
  padding: var(--space-xs) var(--space-md);
  border-radius: var(--button-radius);
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-size: var(--font-size-caption);
  font-weight: 600;
}

.rec-header-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}

.rec-model-select {
  width: 180px;
}

.rec-init-skeleton,
.rec-init-error {
  padding: var(--space-xl) var(--space-md);
}

.rec-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.rec-stepper {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  flex-wrap: wrap;
  padding-bottom: var(--space-md);
  border-bottom: 1px solid var(--color-border);
}

.step-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  height: var(--control-height-sm);
  padding: 0 var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--button-radius);
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  font-weight: 500;
  transition:
    border-color var(--duration-fast),
    background-color var(--duration-fast),
    color var(--duration-fast);
}

.step-pill.done {
  border-color: var(--color-success-border);
  background: var(--color-success-soft);
  color: var(--color-success);
}

.step-pill.active {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-weight: 600;
}

.step-index {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--color-surface-muted);
  font-size: var(--font-size-micro);
  font-variant-numeric: tabular-nums;
}

.step-pill.done .step-index {
  background: var(--color-success);
  color: var(--color-surface);
}

.step-pill.active .step-index {
  background: var(--color-primary);
  color: var(--color-surface);
}

.step-ai-mark {
  font-size: var(--font-size-micro);
  color: var(--color-primary);
}

.rec-columns {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: var(--space-lg);
  height: 62vh;
  min-height: 460px;
}

.rec-left {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.running-stage {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-lg) var(--space-md);
}

.running-card {
  width: 100%;
  max-width: 440px;
  padding: var(--space-2xl) var(--space-xl) var(--space-xl);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-lg);
  text-align: center;
}

.running-emblem {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: var(--color-primary-soft);
  display: grid;
  place-items: center;
}

.pulse-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--color-primary);
  animation: rec-pulse 1.2s ease-in-out infinite;
}

@keyframes rec-pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.45;
    transform: scale(0.84);
  }
}

.running-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-xs);
}

.running-title {
  margin: 0;
  font-size: var(--font-size-card);
  font-weight: 600;
  color: var(--color-text);
  line-height: var(--line-height-heading);
}

.running-elapsed {
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.progress-rail {
  width: 100%;
  height: 4px;
  border-radius: var(--radius-xs);
  background: var(--color-surface-muted);
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: var(--radius-xs);
  background: var(--color-primary);
  transition: width var(--duration-fast) ease-out;
}

.simple-steps {
  list-style: none;
  padding: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  text-align: left;
}

.simple-step {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-sm);
  border: 1px solid transparent;
  font-size: var(--font-size-caption);
}

.simple-step-left {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}

.simple-step.done {
  background: var(--color-success-soft);
  border-color: var(--color-success-border);
  color: var(--color-success);
  font-weight: 500;
}

.simple-step.active {
  background: var(--color-primary-soft);
  border-color: var(--color-border-strong);
  color: var(--color-primary-hover);
  font-weight: 600;
}

.simple-step.pending {
  background: var(--color-background);
  color: var(--color-text-muted);
}

.s-badge {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: var(--font-size-micro);
  font-weight: 600;
  flex-shrink: 0;
}

.simple-step.done .s-badge {
  background: var(--color-success);
  color: var(--color-surface);
}

.simple-step.active .s-badge {
  background: var(--color-primary);
  color: var(--color-surface);
}

.simple-step.pending .s-badge {
  background: var(--color-border);
  color: var(--color-text-secondary);
}

.s-state {
  font-size: var(--font-size-micro);
}

.stop-btn {
  min-width: 108px;
}

.error-box {
  width: 100%;
  max-width: 480px;
}

.step-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
}

.step-head-left,
.step-head-right {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}

.step-heading {
  margin: 0;
  font-size: var(--font-size-card);
  font-weight: 600;
  color: var(--color-text);
}

.step-mode-badge {
  padding: var(--space-2xs) var(--space-sm);
  border-radius: var(--radius-xs);
  font-size: var(--font-size-micro);
  font-weight: 600;
}

.step-mode-badge.is-manual {
  background: var(--color-surface-muted);
  color: var(--color-text-secondary);
}

.step-mode-badge.is-ai {
  background: var(--color-primary-soft);
  color: var(--color-primary);
}

.step-helper {
  font-size: var(--font-size-micro);
  color: var(--color-text-muted);
}

.rationale-bar {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-background);
}

.rationale-badge {
  flex-shrink: 0;
  padding: var(--space-2xs) var(--space-xs);
  border-radius: var(--radius-xs);
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-size: var(--font-size-micro);
  font-weight: 600;
}

.rationale-text {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
  line-height: var(--line-height-body);
}

.step-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-right: var(--space-xs);
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.rec-right {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  background: var(--color-surface-muted);
  overflow: hidden;
}

.preview-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-sm) var(--space-md);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
  font-size: var(--font-size-caption);
}

.preview-bar-title {
  font-weight: 600;
  color: var(--color-text);
}

.preview-page-count {
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.preview-running-strip {
  padding: var(--space-xs) var(--space-md);
  background: var(--color-background);
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  font-size: var(--font-size-micro);
}

.preview-stage {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-md);
}

.rec-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
}

.rec-footer.is-end {
  justify-content: flex-end;
}

.footer-left,
.footer-right {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}

@media (max-width: 960px) {
  .rec-columns {
    grid-template-columns: 1fr;
    height: auto;
    max-height: 68vh;
    overflow-y: auto;
  }

  .rec-right {
    min-height: 360px;
  }
}
</style>
