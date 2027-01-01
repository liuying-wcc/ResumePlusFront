<template>
  <el-dialog
    :model-value="modelValue"
    :title="dialogTitle"
    width="min(860px, 94vw)"
    destroy-on-close
    @update:model-value="handleVisibleChange"
  >
    <Transition name="panel-fade" mode="out-in">
      <!-- 视图 B：发现相似岗位对照 -->
      <div v-if="matchStep" key="match" class="match-view">
        <FeedbackBanner
          v-if="formSubmit.submitError.value"
          tone="danger"
          compact
          title="操作失败，输入已保留"
          :description="formSubmit.submitError.value"
        />

        <div class="match-columns">
          <section class="match-col">
            <h3 class="match-col-title">本次填写</h3>
            <div class="draft-summary-card">
              <div class="summary-head">
                <strong class="summary-title">{{ form.title }}</strong>
                <span v-if="form.salary" class="summary-salary">{{ form.salary }}</span>
              </div>
              <p class="summary-meta">
                {{ [form.company, form.department, form.city].filter(Boolean).join(' · ') }}
              </p>
              <p v-if="form.source || form.url" class="summary-source">
                <span>{{ form.source || '来源链接' }}</span>
                <span v-if="form.url" class="source-url">{{ form.url }}</span>
              </p>
              <p v-if="form.description" class="summary-jd">{{ form.description }}</p>
              <p v-if="form.notes" class="summary-notes">备注：{{ form.notes }}</p>
            </div>
          </section>

          <section class="match-col">
            <h3 class="match-col-title">发现 {{ matches.length }} 个相似岗位</h3>
            <div class="match-list">
              <article v-for="item in matches" :key="item.id" class="match-item-card">
                <div class="match-item-head">
                  <strong class="match-item-title">{{ item.title }}</strong>
                  <span class="match-reason">
                    {{ item.matchReason || (item.sameUrl ? '相同链接' : '相似岗位') }}
                  </span>
                </div>
                <p class="match-item-meta">
                  {{ [item.company, item.department, item.city].filter(Boolean).join(' · ') }}
                </p>
                <p v-if="item.url" class="match-item-url">{{ item.url }}</p>
                <div class="match-item-footer">
                  <span class="match-archive-tag" :class="{ 'is-archived': item.archived }">
                    {{ item.archived ? '已归档' : '在用' }}
                  </span>
                  <div class="match-item-ops">
                    <el-button
                      v-if="!item.archived"
                      type="primary"
                      plain
                      size="small"
                      :disabled="formSubmit.submitting.value"
                      @click="confirmUpdateExisting(item)"
                    >
                      更新此岗位
                    </el-button>
                    <el-button
                      link
                      size="small"
                      @click="inspectMatch(item)"
                    >
                      查看详情
                    </el-button>
                  </div>
                </div>
              </article>
            </div>
          </section>
        </div>
      </div>

      <!-- 视图 A：添加 / 编辑岗位表单 -->
      <div v-else key="form" class="form-view">
        <FeedbackBanner
          v-if="formSubmit.submitError.value"
          tone="danger"
          compact
          title="保存失败，输入已保留"
          :description="formSubmit.submitError.value"
        />

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          class="job-form"
          @submit.prevent
        >
          <div class="form-columns">
            <div class="form-col">
              <el-form-item label="岗位名称" prop="title">
                <el-input
                  v-model="form.title"
                  placeholder="例如：Java 后端开发工程师"
                  clearable
                  :disabled="formSubmit.submitting.value"
                />
              </el-form-item>

              <div class="sub-grid-2">
                <el-form-item label="公司" prop="company">
                  <el-input
                    v-model="form.company"
                    placeholder="请输入公司名称"
                    clearable
                    :disabled="formSubmit.submitting.value"
                  />
                </el-form-item>
                <el-form-item label="部门" prop="department">
                  <el-input
                    v-model="form.department"
                    placeholder="例如：交易平台部"
                    clearable
                    :disabled="formSubmit.submitting.value"
                  />
                </el-form-item>
              </div>

              <div class="sub-grid-2">
                <el-form-item label="城市" prop="city">
                  <el-input
                    v-model="form.city"
                    placeholder="例如：杭州"
                    clearable
                    :disabled="formSubmit.submitting.value"
                  />
                </el-form-item>
                <el-form-item label="薪资" prop="salary">
                  <el-input
                    v-model="form.salary"
                    placeholder="例如：18–25K"
                    clearable
                    :disabled="formSubmit.submitting.value"
                  />
                </el-form-item>
              </div>

              <el-form-item label="来源平台" prop="source">
                <el-select
                  v-model="form.source"
                  filterable
                  allow-create
                  default-first-option
                  clearable
                  placeholder="选择或输入来源平台"
                  style="width: 100%"
                  :disabled="formSubmit.submitting.value"
                >
                  <el-option
                    v-for="p in JOB_SOURCE_PLATFORMS"
                    :key="p"
                    :label="p"
                    :value="p"
                  />
                </el-select>
              </el-form-item>

              <el-form-item label="来源链接" prop="url">
                <el-input
                  v-model="form.url"
                  placeholder="https://jobs.example.com/1024"
                  clearable
                  :disabled="formSubmit.submitting.value"
                  @input="handleUrlInput"
                />
              </el-form-item>
            </div>

            <div class="form-col">
              <el-form-item prop="description" class="jd-form-item">
                <template #label>
                  <div class="jd-label-bar">
                    <span>职位说明（JD）</span>
                    <div class="jd-label-actions">
                      <el-button
                        size="small"
                        class="jd-ai-btn"
                        @click="handleAiExtractPlaceholder"
                      >
                        AI 提取
                      </el-button>
                      <el-button link size="small" @click="jdExpanded = !jdExpanded">
                        {{ jdExpanded ? '收起' : '展开' }}
                      </el-button>
                    </div>
                  </div>
                </template>
                <el-input
                  v-model="form.description"
                  type="textarea"
                  :rows="7"
                  class="jd-textarea"
                  :class="{ 'is-expanded': jdExpanded }"
                  placeholder="手写或粘贴完整职位说明，便于后续对照编写简历"
                  :disabled="formSubmit.submitting.value"
                />
              </el-form-item>

              <el-form-item label="个人备注" prop="notes">
                <el-input
                  v-model="form.notes"
                  type="textarea"
                  :rows="4"
                  placeholder="记录面试重点、内推人或团队信息（不会带入简历正文或 PDF）"
                  :disabled="formSubmit.submitting.value"
                />
              </el-form-item>
            </div>
          </div>
        </el-form>
      </div>
    </Transition>

    <template #footer>
      <div class="dialog-footer" :class="{ 'is-split': matchStep }">
        <el-button
          v-if="matchStep"
          :disabled="formSubmit.submitting.value"
          @click="matchStep = false"
        >
          返回修改
        </el-button>

        <div class="footer-right">
          <el-button :disabled="formSubmit.submitting.value" @click="closeDialog">取消</el-button>
          <el-button
            v-if="matchStep"
            type="primary"
            :loading="formSubmit.submitting.value"
            :disabled="formSubmit.submitting.value"
            @click="saveAsNew"
          >
            另存新岗位
          </el-button>
          <el-button
            v-else
            type="primary"
            :loading="formSubmit.submitting.value"
            :disabled="!canSubmitForm"
            @click="handleConfirm"
          >
            {{ isEdit ? '保存修改' : '确认添加' }}
          </el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import { previewJobImport, saveJob } from '@/api/jobs'
import { useFormEditMachine } from '@/composables/useFormEditMachine'
import { useFormSubmit } from '@/composables/useFormSubmit'
import { JOB_SOURCE_PLATFORMS, detectPlatformFromUrl } from '@/utils/jobSource'
import { showFeatureUnavailable } from '@/utils/feedback'
import FeedbackBanner from '@/components/common/FeedbackBanner.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  job: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved', 'inspect'])

const formRef = ref(null)
const formSubmit = useFormSubmit()
const matchStep = ref(false)
const matches = ref([])
const jdExpanded = ref(false)

let idempotencyKey = ''
let lastFingerprint = ''

const form = reactive({
  title: '',
  company: '',
  department: '',
  city: '',
  salary: '',
  source: '',
  url: '',
  description: '',
  notes: '',
})

const rules = {
  title: [{ required: true, message: '请填写岗位名称', trigger: 'blur' }],
  company: [{ required: true, message: '请填写公司名称', trigger: 'blur' }],
  url: [
    {
      validator: (_rule, val, cb) => {
        const s = (val || '').trim()
        if (!s) return cb()
        try {
          const parsed = new URL(s)
          if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return cb()
        } catch {
          // fall through
        }
        return cb(new Error('请填写有效的 HTTP 或 HTTPS 链接'))
      },
      trigger: 'blur',
    },
  ],
}

const isEdit = computed(() => !!props.job?.id)
const dialogTitle = computed(() => (isEdit.value ? '编辑岗位' : '添加岗位'))

const editMachine = useFormEditMachine({
  getSnapshot: () => buildPayload(),
  requireEditToggle: false,
})

const canSubmitForm = computed(() => {
  if (formSubmit.submitting.value) return false
  if (isEdit.value) return editMachine.canSave.value
  return Boolean(form.title.trim() && form.company.trim())
})

function handleAiExtractPlaceholder() {
  // TODO(Batch 6): 接入岗位 JD AI 提取能力，由用户主动触发且不自动保存。
  showFeatureUnavailable()
}

function resetForm() {
  formSubmit.reset()
  matchStep.value = false
  matches.value = []
  jdExpanded.value = false
  idempotencyKey = ''
  lastFingerprint = ''

  const j = props.job || {}
  form.title = j.title || ''
  form.company = j.company || ''
  form.department = j.department || ''
  form.city = j.city || ''
  form.salary = j.salary || ''
  form.source = j.source || ''
  form.url = j.url || ''
  form.description = j.description || ''
  form.notes = j.notes || ''
  editMachine.syncBaseline({ hasContent: isEdit.value })
}

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) resetForm()
  },
)

function handleUrlInput(value) {
  if (form.source?.trim()) return
  const detected = detectPlatformFromUrl(value)
  if (detected) form.source = detected
}

function buildPayload() {
  return {
    title: form.title.trim(),
    company: form.company.trim(),
    department: form.department.trim(),
    city: form.city.trim(),
    salary: form.salary.trim(),
    source: form.source.trim(),
    url: form.url.trim(),
    description: form.description.trim(),
    notes: form.notes.trim(),
  }
}

function getWriteKey(payload) {
  const fp = JSON.stringify(payload)
  if (fp !== lastFingerprint || !idempotencyKey) {
    lastFingerprint = fp
    idempotencyKey = crypto.randomUUID()
  }
  return idempotencyKey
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
  if (!canSubmitForm.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  const payload = buildPayload()

  if (isEdit.value) {
    const res = await formSubmit.submit(() => saveJob(props.job.id, payload))
    if (res.ok) {
      emit('update:modelValue', false)
      emit('saved', { id: props.job.id, action: 'updated' })
    }
    return
  }

  // 新增岗位先只读查重
  const check = await formSubmit.submit(async () => {
    const preview = await previewJobImport(payload)
    const list = preview?.matches || []
    if (list.length) {
      matches.value = list
      matchStep.value = true
      return { matched: true }
    }
    const saved = await saveJob(null, payload, getWriteKey(payload))
    idempotencyKey = ''
    return { matched: false, id: saved?.id ?? saved }
  })

  if (check.ok && !check.data.matched) {
    emit('update:modelValue', false)
    emit('saved', { id: check.data.id, action: 'created' })
  }
}

async function saveAsNew() {
  const payload = buildPayload()
  const res = await formSubmit.submit(async () => {
    const saved = await saveJob(null, payload, getWriteKey(payload))
    idempotencyKey = ''
    return saved?.id ?? saved
  })
  if (res.ok) {
    emit('update:modelValue', false)
    emit('saved', { id: res.data, action: 'created' })
  }
}

async function confirmUpdateExisting(target) {
  const confirmed = await ElMessageBox.confirm(
    `更新「${target.company} · ${target.title}」将替换其原有的基本字段、职位说明与个人备注。确认更新？`,
    '确认更新已有岗位',
    { confirmButtonText: '确认更新', cancelButtonText: '取消', type: 'warning' },
  ).catch(() => false)
  if (!confirmed) return

  const payload = buildPayload()
  const res = await formSubmit.submit(() => saveJob(target.id, payload))
  if (res.ok) {
    emit('update:modelValue', false)
    emit('saved', { id: target.id, action: 'updated' })
  }
}

function inspectMatch(item) {
  emit('inspect', item)
}
</script>

<style scoped>
.form-view,
.match-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.form-columns,
.match-columns {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-xl);
}

.form-col,
.match-col {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  min-width: 0;
}

.job-form :deep(.el-form-item) {
  margin-bottom: 0;
}

.sub-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-md);
}

.jd-label-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  width: 100%;
}

.jd-form-item :deep(.el-form-item__label) {
  width: 100%;
  padding-right: 0;
}

.jd-label-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}

.jd-ai-btn {
  height: 26px;
  padding: 0 10px;
  font-size: var(--font-size-caption);
}

.jd-textarea :deep(.el-textarea__inner) {
  height: 184px;
  min-height: 184px;
  resize: none;
  transition: height 220ms ease-out;
}

.jd-textarea.is-expanded :deep(.el-textarea__inner) {
  height: 312px;
}

.match-col-title {
  font-size: var(--font-size-card);
  font-weight: 600;
  color: var(--color-text);
}

.draft-summary-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  background: var(--color-primary-soft);
}

.summary-head,
.match-item-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-sm);
}

.summary-title,
.match-item-title {
  font-size: var(--font-size-card);
  font-weight: 600;
  color: var(--color-text);
}

.summary-salary {
  font-size: var(--font-size-body);
  font-weight: 600;
  color: var(--color-primary);
  white-space: nowrap;
}

.summary-meta,
.match-item-meta,
.summary-notes {
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
}

.summary-source,
.match-item-url {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
  font-size: var(--font-size-caption);
  color: var(--color-primary);
  overflow-wrap: anywhere;
}

.source-url {
  color: var(--color-text-muted);
}

.summary-jd {
  font-size: var(--font-size-body);
  color: var(--color-text);
  line-height: var(--line-height-body);
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.match-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.match-item-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  background: var(--color-surface);
}

.match-reason {
  font-size: var(--font-size-caption);
  font-weight: 600;
  color: var(--color-accent);
  white-space: nowrap;
}

.match-item-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  margin-top: var(--space-sm);
}

.match-archive-tag {
  font-size: var(--font-size-caption);
  color: var(--color-primary);
}

.match-archive-tag.is-archived {
  color: var(--color-text-muted);
}

.match-item-ops {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}

.dialog-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-md);
}

.dialog-footer.is-split {
  justify-content: space-between;
}

.footer-right {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.footer-right .el-button {
  margin-left: 0;
}

@media (max-width: 760px) {
  .form-columns,
  .match-columns {
    grid-template-columns: 1fr;
  }
}
</style>
