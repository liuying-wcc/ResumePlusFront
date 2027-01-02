<template>
  <el-dialog
    :model-value="modelValue"
    :title="dialogTitle"
    width="min(840px, 94vw)"
    destroy-on-close
    class="create-resume-dialog"
    @update:model-value="handleVisibleChange"
  >
    <div class="dialog-body">
      <FeedbackBanner
        v-if="formSubmit.submitError.value"
        tone="danger"
        compact
        title="创建失败，输入已保留"
        :description="formSubmit.submitError.value"
      />

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        class="create-form"
        @submit.prevent
      >
        <div class="top-fields" :class="{ 'is-single': !!lockedJob }">
          <el-form-item label="简历名称" prop="title">
            <el-input
              v-model="form.title"
              placeholder="例如：Java 后端开发 · 校招版"
              maxlength="100"
              clearable
              :disabled="formSubmit.submitting.value"
              @input="titleTouched = true"
            />
          </el-form-item>

          <el-form-item
            v-if="!lockedJob"
            label="关联岗位（使用 AI 推荐时必选）"
            prop="jobId"
            :class="{ 'is-job-guided': jobGuideActive }"
          >
            <el-select
              ref="jobSelectRef"
              v-model="form.jobId"
              placeholder="选择在用岗位（可留空）"
              filterable
              clearable
              :disabled="formSubmit.submitting.value"
              style="width: 100%"
              @change="handleJobChange"
            >
              <el-option
                v-for="job in activeJobs"
                :key="job.id"
                :value="job.id"
                :label="formatJobLabel(job)"
              />
            </el-select>
            <span v-if="jobGuideActive && !hasTargetJob" class="job-guide-hint">
              请先选择目标岗位，选完即可使用 AI 推荐
            </span>
          </el-form-item>
        </div>
      </el-form>

      <section class="template-section" aria-label="选择模板">
        <div class="template-bar">
          <div class="template-bar-left">
            <span class="section-label">选择模板</span>
            <el-select
              v-model="selectedCategory"
              size="small"
              class="category-select"
              :disabled="formSubmit.submitting.value"
              @change="templatePage = 1"
            >
              <el-option v-for="cat in categories" :key="cat" :label="cat" :value="cat" />
            </el-select>
          </div>

          <div v-if="totalTemplatePages > 1" class="template-pager">
            <button
              type="button"
              class="pager-btn"
              aria-label="上一页模板"
              :disabled="templatePage <= 1"
              @click="templatePage -= 1"
            >
              <el-icon :size="14"><ArrowLeft /></el-icon>
            </button>
            <span class="pager-text">{{ templatePage }} / {{ totalTemplatePages }}</span>
            <button
              type="button"
              class="pager-btn"
              aria-label="下一页模板"
              :disabled="templatePage >= totalTemplatePages"
              @click="templatePage += 1"
            >
              <el-icon :size="14"><ArrowRight /></el-icon>
            </button>
          </div>
        </div>

        <Transition name="panel-fade" mode="out-in">
          <div
            v-if="pagedTemplates.length"
            :key="`${selectedCategory}-${templatePage}`"
            class="template-grid"
            role="radiogroup"
            aria-label="简历模板列表"
          >
            <article
              v-for="tpl in pagedTemplates"
              :key="tpl.id"
              class="tpl-card"
              :class="{ selected: form.templateId === tpl.id }"
            >
              <button
                type="button"
                class="tpl-select-area"
                role="radio"
                :aria-checked="form.templateId === tpl.id"
                :disabled="formSubmit.submitting.value"
                @click="form.templateId = tpl.id"
              >
                <span v-if="form.templateId === tpl.id" class="tpl-check" aria-hidden="true">
                  <el-icon :size="12"><Check /></el-icon>
                </span>
                <div class="tpl-thumb">
                  <el-image
                    v-if="tpl.thumbnail && !failedImages.has(tpl.thumbnail)"
                    :src="tpl.thumbnail"
                    fit="cover"
                    class="tpl-thumb-img"
                    :alt="`${tpl.name}模板示意`"
                    @error="failedImages.add(tpl.thumbnail)"
                  />
                  <div v-else class="tpl-mini-sheet" aria-hidden="true">
                    <span class="mini-bar is-title" />
                    <span class="mini-bar is-sub" />
                    <span class="mini-bar" />
                    <span class="mini-bar is-med" />
                    <span class="mini-bar" />
                    <span class="mini-bar is-short" />
                  </div>
                </div>
              </button>

              <div class="tpl-footer">
                <span class="tpl-name" :title="tpl.name">{{ tpl.name }}</span>
                <button
                  type="button"
                  class="tpl-preview-link"
                  @click="previewTemplate = tpl"
                >
                  看大图
                </button>
              </div>
            </article>
          </div>

          <p v-else key="empty-tpl" class="empty-templates">暂无可用模板</p>
        </Transition>
      </section>

      <section class="mode-section" aria-label="创建方式">
        <span class="section-label">创建方式</span>
        <div class="mode-grid" role="radiogroup" aria-label="创建方式选择">
          <button
            v-for="mode in createModes"
            :key="mode.value"
            type="button"
            role="radio"
            class="mode-card"
            :class="{
              selected: form.mode === mode.value,
              'needs-job': mode.value === 'ai' && !hasTargetJob,
            }"
            :aria-checked="form.mode === mode.value"
            :disabled="formSubmit.submitting.value"
            @click="selectMode(mode.value)"
          >
            <span class="mode-dot" aria-hidden="true" />
            <span class="mode-label">{{ mode.label }}</span>
            <span v-if="mode.value === 'ai' && !hasTargetJob" class="mode-hint">需先选岗位</span>
          </button>
        </div>
      </section>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button :disabled="formSubmit.submitting.value" @click="closeDialog">取消</el-button>
        <el-button
          type="primary"
          :loading="formSubmit.submitting.value"
          :disabled="!canSubmitCreate"
          @click="handleConfirm"
        >
          {{ confirmButtonText }}
        </el-button>
      </div>
    </template>
  </el-dialog>

  <el-dialog
    :model-value="!!previewTemplate"
    :title="previewTemplate?.name || '模板预览'"
    width="min(920px, 94vw)"
    append-to-body
    destroy-on-close
    @close="previewTemplate = null"
  >
    <template v-if="previewTemplate">
      <p class="preview-desc">
        {{ previewTemplate.configJson?.description || '以下内容为虚构示例，仅用于确认版式效果。' }}
      </p>
      <div class="preview-canvas-wrap">
        <ResumePreview
          :data="demoFor(previewTemplate)"
          :config="previewTemplate.configJson"
        />
      </div>
    </template>
    <template #footer>
      <el-button @click="previewTemplate = null">关闭</el-button>
      <el-button type="primary" @click="pickPreviewTemplate">使用此模板</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { ArrowLeft, ArrowRight, Check } from '@element-plus/icons-vue'
import { label as formatJobLabel } from '@/api/jobs'
import { AI_TERMS } from '@/constants/terms'
import { useResumeStore } from '@/stores/resume'
import { useFormSubmit } from '@/composables/useFormSubmit'
import { RESUME_DEMO, RESUME_DEMO_EN } from '@/templates/demo'
import ResumePreview from './ResumePreview.vue'
import FeedbackBanner from '@/components/common/FeedbackBanner.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  templates: { type: Array, default: () => [] },
  jobs: { type: Array, default: () => [] },
  lockedJob: { type: Object, default: null },
  defaultJobId: { type: [Number, null], default: null },
})

const emit = defineEmits(['update:modelValue', 'created'])

const resumeStore = useResumeStore()
const formSubmit = useFormSubmit()
const formRef = ref(null)
const jobSelectRef = ref(null)
const jobGuideActive = ref(false)
const titleTouched = ref(false)
const selectedCategory = ref('全部分类')
const templatePage = ref(1)
const previewTemplate = ref(null)
const failedImages = reactive(new Set())

const createModes = [
  { value: 'direct', label: '直接编辑', buttonText: '创建并直接编辑' },
  { value: 'manual', label: '手动选材', buttonText: '创建并手动选材' },
  { value: 'ai', label: 'AI 推荐', buttonText: '创建并进入 AI 推荐' },
]

const form = reactive({
  title: '',
  jobId: null,
  templateId: null,
  mode: 'direct',
})

const rules = {
  title: [{ required: true, message: '请填写简历名称', trigger: 'blur' }],
}

const activeJobs = computed(() => props.jobs.filter((job) => !job.archived))
const hasTargetJob = computed(() => Boolean(props.lockedJob || form.jobId))

const dialogTitle = computed(() =>
  props.lockedJob ? `为「${formatJobLabel(props.lockedJob)}」新建简历` : '新建简历',
)

const categories = computed(() => [
  '全部分类',
  ...new Set(props.templates.map((item) => item.category || '通用')),
])

const filteredTemplates = computed(() => {
  if (selectedCategory.value === '全部分类') return props.templates
  return props.templates.filter((item) => (item.category || '通用') === selectedCategory.value)
})

const pageSize = 4
const totalTemplatePages = computed(() =>
  Math.max(1, Math.ceil(filteredTemplates.value.length / pageSize)),
)

const pagedTemplates = computed(() => {
  const start = (templatePage.value - 1) * pageSize
  return filteredTemplates.value.slice(start, start + pageSize)
})

const confirmButtonText = computed(() => {
  const meta = createModes.find((item) => item.value === form.mode) || createModes[0]
  return meta.buttonText
})

const canSubmitCreate = computed(
  () => !formSubmit.submitting.value && Boolean(form.title.trim()) && form.templateId != null,
)

function demoFor(tpl) {
  return tpl?.configJson?.options?.labelLanguage === 'en' ? RESUME_DEMO_EN : RESUME_DEMO
}

function suggestTitle(job) {
  return job ? `${job.title}简历` : ''
}

function initForm() {
  formSubmit.reset()
  jobGuideActive.value = false
  titleTouched.value = false
  selectedCategory.value = '全部分类'
  templatePage.value = 1
  form.mode = 'direct'

  const targetJob =
    props.lockedJob || activeJobs.value.find((job) => job.id === props.defaultJobId) || null
  form.jobId = targetJob ? targetJob.id : null
  form.title = suggestTitle(targetJob)
  form.templateId = props.templates[0]?.id ?? null
}

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) initForm()
  },
)

watch(
  () => props.templates,
  (list) => {
    if (props.modelValue && !form.templateId && list.length) {
      form.templateId = list[0].id
    }
  },
)

function selectMode(mode) {
  if (mode === 'ai' && !hasTargetJob.value) {
    jobGuideActive.value = true
    ElMessage.warning({ message: AI_TERMS.recommendRequireJobTip, grouping: true })
    jobSelectRef.value?.focus?.()
    return
  }
  jobGuideActive.value = false
  form.mode = mode
}

function handleJobChange(jobId) {
  if (jobId) {
    jobGuideActive.value = false
  } else if (form.mode === 'ai') {
    form.mode = 'direct'
    ElMessage.info({ message: '已取消关联岗位，创建方式已切回「直接编辑」', grouping: true })
  }
  if (titleTouched.value && form.title.trim()) return
  const matched = activeJobs.value.find((item) => item.id === jobId)
  if (matched) form.title = suggestTitle(matched)
}

function pickPreviewTemplate() {
  if (previewTemplate.value) {
    form.templateId = previewTemplate.value.id
  }
  previewTemplate.value = null
}

function handleVisibleChange(val) {
  if (!val && formSubmit.submitting.value) return
  emit('update:modelValue', val)
}

function closeDialog() {
  if (formSubmit.submitting.value) return
  emit('update:modelValue', false)
}

async function handleConfirm() {
  if (!canSubmitCreate.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  const res = await formSubmit.submit(async () => {
    const payload = {
      title: form.title.trim(),
      templateId: form.templateId,
      jobId: props.lockedJob ? props.lockedJob.id : form.jobId || null,
    }
    const id = await resumeStore.addResume(payload)
    if (!id) throw new Error('未能创建简历，请重试')
    return { id, mode: form.mode, jobId: payload.jobId }
  })

  if (res.ok) {
    emit('update:modelValue', false)
    emit('created', res.data)
  }
}
</script>

<style scoped>
.dialog-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.top-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-lg);
}

.top-fields.is-single {
  grid-template-columns: 1fr;
}

.create-form :deep(.el-form-item) {
  margin-bottom: 0;
}

.is-job-guided :deep(.el-select__wrapper) {
  box-shadow: 0 0 0 2px var(--color-primary) inset;
}

.job-guide-hint {
  display: block;
  margin-top: var(--space-xs);
  font-size: var(--font-size-micro);
  color: var(--color-warning);
  line-height: var(--line-height-heading);
}

.section-label {
  font-size: var(--font-size-body);
  font-weight: 600;
  color: var(--color-text);
}

.template-section,
.mode-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.template-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
}

.template-bar-left {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.category-select {
  width: 120px;
}

.template-pager {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}

.pager-btn {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text-secondary);
}

.pager-btn:hover:not(:disabled) {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.pager-btn:disabled {
  opacity: 0.45;
}

.pager-text {
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.template-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-md);
}

.tpl-card {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  background: var(--color-surface);
  overflow: hidden;
  transition:
    border-color var(--duration-fast),
    background-color var(--duration-fast);
}

.tpl-card.selected {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  box-shadow: 0 0 0 1px var(--color-primary) inset;
}

.tpl-select-area {
  position: relative;
  display: flex;
  justify-content: center;
  padding: var(--space-md) var(--space-md) var(--space-sm);
  border: 0;
  background: transparent;
}

.tpl-check {
  position: absolute;
  top: 8px;
  left: 8px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--color-primary);
  color: var(--color-surface);
}

.tpl-thumb {
  width: 92px;
  aspect-ratio: 210 / 297;
  border-radius: var(--radius-xs);
  overflow: hidden;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-card);
}

.tpl-thumb-img {
  display: block;
  width: 100%;
  height: 100%;
}

.tpl-mini-sheet {
  height: 100%;
  padding: var(--space-md) var(--space-sm);
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.mini-bar {
  display: block;
  height: 4px;
  width: 100%;
  border-radius: var(--radius-xs);
  background: var(--color-border);
}

.mini-bar.is-title {
  height: 6px;
  width: 58%;
  background: var(--color-primary);
}

.mini-bar.is-sub {
  width: 74%;
  background: var(--color-border-strong);
}

.mini-bar.is-med {
  width: 82%;
}

.mini-bar.is-short {
  width: 48%;
}

.tpl-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-xs);
  padding: var(--space-sm) var(--space-md) var(--space-md);
}

.tpl-name {
  font-size: var(--font-size-description);
  font-weight: 600;
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tpl-preview-link {
  border: 0;
  padding: 0;
  background: transparent;
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.tpl-preview-link:hover {
  color: var(--color-primary);
}

.empty-templates {
  padding: var(--space-lg);
  text-align: center;
  font-size: var(--font-size-description);
  color: var(--color-text-muted);
}

.mode-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-md);
}

.mode-card {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  min-height: var(--control-height-lg);
  padding: 0 var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--font-size-body);
  font-weight: 500;
  transition:
    border-color var(--duration-fast),
    background-color var(--duration-fast);
}

.mode-card:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.mode-card.needs-job {
  border-color: var(--color-border-strong);
  background: var(--color-background);
}

.mode-card:hover:not(:disabled) {
  border-color: var(--color-primary);
}

.mode-hint {
  margin-left: auto;
  font-size: var(--font-size-micro);
  color: var(--color-text-muted);
  font-weight: 400;
}

.mode-card.selected {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-weight: 600;
}

.mode-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1.5px solid var(--color-border-strong);
  position: relative;
  flex-shrink: 0;
}

.mode-card.selected .mode-dot {
  border-color: var(--color-primary);
}

.mode-card.selected .mode-dot::after {
  content: '';
  position: absolute;
  inset: 3px;
  border-radius: 50%;
  background: var(--color-primary);
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-md);
}

.dialog-footer .el-button {
  margin-left: 0;
}

.preview-desc {
  margin-bottom: var(--space-md);
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
}

.preview-canvas-wrap {
  max-height: 68vh;
  overflow: auto;
  padding: var(--space-lg);
  background: var(--color-surface-muted);
  border-radius: var(--radius-sm);
}

@media (max-width: 720px) {
  .top-fields,
  .mode-grid {
    grid-template-columns: 1fr;
  }

  .template-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
