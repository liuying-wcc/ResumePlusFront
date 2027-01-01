<template>
  <el-dialog
    :model-value="modelValue"
    :title="dialogTitle"
    width="min(720px, 94vw)"
    destroy-on-close
    @update:model-value="handleVisibleChange"
  >
    <div class="prepare-body">
      <div class="target-job-row">
        <span class="target-label">目标岗位</span>
        <strong class="target-value">{{ targetJobLabel }}</strong>
      </div>

      <FeedbackBanner
        v-if="formSubmit.submitError.value"
        tone="danger"
        compact
        title="操作失败，选择已保留"
        :description="formSubmit.submitError.value"
      />

      <el-input
        v-model="keyword"
        :prefix-icon="Search"
        placeholder="搜索简历名称或关联岗位"
        clearable
        @input="page = 1"
      />

      <div v-if="!filteredResumes.length" class="empty-candidates">
        <StatePanel
          variant="empty"
          compact
          :title="keyword.trim() ? '没有匹配的简历' : '没有可选的简历'"
          :description="
            keyword.trim()
              ? '请调整搜索关键词，或直接新建一份简历。'
              : '可以先为该岗位新建一份专属简历。'
          "
          :action-text="keyword.trim() ? '清除搜索' : '转为新建简历'"
          @action="keyword.trim() ? (keyword = '') : switchToCreate()"
        />
      </div>

      <div v-else class="candidate-table">
        <div class="table-head">
          <span class="col-radio" />
          <span class="col-title">简历名称</span>
          <span class="col-job">原关联岗位</span>
          <span class="col-date">更新日期</span>
        </div>

        <div class="table-rows" role="radiogroup" :aria-label="dialogTitle">
          <button
            v-for="item in pagedResumes"
            :key="item.id"
            type="button"
            role="radio"
            class="candidate-row"
            :class="{ selected: selectedId === item.id }"
            :aria-checked="selectedId === item.id"
            @click="selectedId = item.id"
          >
            <span class="col-radio">
              <span class="radio-dot" :class="{ checked: selectedId === item.id }" />
            </span>
            <span class="col-title" :title="item.title">{{ item.title }}</span>
            <span class="col-job" :title="item.jobLabel">{{ item.jobLabel }}</span>
            <span class="col-date">{{ formatShortDate(item.updateTime) }}</span>
          </button>
        </div>

        <div v-if="totalPages > 1" class="candidate-pager">
          <span class="pager-info">共 {{ filteredResumes.length }} 份可选</span>
          <el-pagination
            v-model:current-page="page"
            :page-size="pageSize"
            :total="filteredResumes.length"
            layout="prev, pager, next"
            size="small"
          />
        </div>
      </div>

      <FeedbackBanner
        v-if="rebindNotice"
        tone="warning"
        compact
        title="将解除原岗位关联"
        :description="rebindNotice"
      />
    </div>

    <template #footer>
      <div class="prepare-footer">
        <span class="footer-note">{{ footerNote }}</span>
        <div class="footer-actions">
          <el-button :disabled="formSubmit.submitting.value" @click="closeDialog">取消</el-button>
          <el-button
            type="primary"
            :loading="formSubmit.submitting.value"
            :disabled="!selectedResume || formSubmit.submitting.value"
            @click="handleConfirm"
          >
            {{ confirmButtonText }}
          </el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { Search } from '@element-plus/icons-vue'
import { bindResume, prepareJobResume, label as formatJobLabel } from '@/api/jobs'
import { useFormSubmit } from '@/composables/useFormSubmit'
import { formatShortDate } from '@/utils/date'
import FeedbackBanner from '@/components/common/FeedbackBanner.vue'
import StatePanel from '@/components/common/StatePanel.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  mode: {
    type: String,
    default: 'copy',
    validator: (v) => ['copy', 'bind'].includes(v),
  },
  targetJob: { type: Object, default: null },
  resumes: { type: Array, default: () => [] },
  jobMap: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue', 'done', 'switch-create'])

const formSubmit = useFormSubmit()
const keyword = ref('')
const selectedId = ref(null)
const page = ref(1)
const pageSize = 5

let idempotencyKey = ''
let lastSelectionFp = ''

const dialogTitle = computed(() => (props.mode === 'copy' ? '复制已有简历' : '关联已有简历'))
const targetJobLabel = computed(() => formatJobLabel(props.targetJob))

const candidateList = computed(() => {
  return props.resumes
    .filter((r) => (props.mode === 'bind' ? r.jobId !== props.targetJob?.id : true))
    .map((r) => ({
      ...r,
      jobLabel: r.jobId
        ? props.jobMap[r.jobId]
          ? formatJobLabel(props.jobMap[r.jobId])
          : '已关联岗位'
        : '未关联',
    }))
})

const filteredResumes = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return candidateList.value
  return candidateList.value.filter(
    (r) => r.title.toLowerCase().includes(kw) || r.jobLabel.toLowerCase().includes(kw),
  )
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredResumes.value.length / pageSize)))

const pagedResumes = computed(() => {
  const start = (page.value - 1) * pageSize
  return filteredResumes.value.slice(start, start + pageSize)
})

const selectedResume = computed(
  () => filteredResumes.value.find((r) => r.id === selectedId.value) || null,
)

watch(filteredResumes, (list) => {
  if (!list.some((r) => r.id === selectedId.value)) {
    selectedId.value = list[0]?.id ?? null
  }
})

const isRebind = computed(
  () => props.mode === 'bind' && !!selectedResume.value?.jobId,
)

const rebindNotice = computed(() => {
  if (!isRebind.value || !selectedResume.value) return ''
  return `「${selectedResume.value.title}」当前关联「${selectedResume.value.jobLabel}」，确认后将改绑至「${targetJobLabel.value}」，简历正文保持不变。`
})

const footerNote = computed(() => {
  if (props.mode === 'copy') return '仅副本关联当前岗位，原稿和原关联不变。'
  return '关联不会修改简历正文或创建新稿件。'
})

const confirmButtonText = computed(() => {
  if (props.mode === 'copy') return '复制并编辑'
  return isRebind.value ? '确认改绑' : '确认关联'
})

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      formSubmit.reset()
      keyword.value = ''
      page.value = 1
      selectedId.value = candidateList.value[0]?.id ?? null
      idempotencyKey = ''
      lastSelectionFp = ''
    }
  },
)

function handleVisibleChange(val) {
  if (!val && formSubmit.submitting.value) return
  emit('update:modelValue', val)
}

function closeDialog() {
  if (formSubmit.submitting.value) return
  emit('update:modelValue', false)
}

function switchToCreate() {
  emit('update:modelValue', false)
  emit('switch-create')
}

async function handleConfirm() {
  if (!selectedResume.value || !props.targetJob || formSubmit.submitting.value) return

  const fp = `${props.mode}:${props.targetJob.id}:${selectedResume.value.id}`
  if (fp !== lastSelectionFp || !idempotencyKey) {
    lastSelectionFp = fp
    idempotencyKey = crypto.randomUUID()
  }

  const res = await formSubmit.submit(async () => {
    if (props.mode === 'copy') {
      const createdId = await prepareJobResume(
        props.targetJob.id,
        selectedResume.value.id,
        null,
        idempotencyKey,
      )
      idempotencyKey = ''
      return { mode: 'copy', resumeId: createdId?.id ?? createdId }
    }
    await bindResume(
      selectedResume.value.id,
      props.targetJob.id,
      selectedResume.value.jobId || null,
    )
    idempotencyKey = ''
    return { mode: 'bind', resumeId: selectedResume.value.id }
  })

  if (res.ok) {
    emit('update:modelValue', false)
    emit('done', res.data)
  }
}
</script>

<style scoped>
.prepare-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.target-job-row {
  display: flex;
  align-items: baseline;
  gap: var(--space-md);
}

.target-label {
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.target-value {
  font-size: var(--font-size-body);
  font-weight: 600;
  color: var(--color-text);
}

.empty-candidates {
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--card-radius);
}

.candidate-table {
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  overflow: hidden;
}

.table-head,
.candidate-row {
  display: grid;
  grid-template-columns: 36px minmax(0, 1.2fr) minmax(0, 1.2fr) 96px;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-md) var(--space-lg);
}

.table-head {
  background: var(--color-background);
  border-bottom: 1px solid var(--color-border);
  font-size: var(--font-size-description);
  font-weight: 600;
  color: var(--color-text-secondary);
}

.table-rows {
  display: flex;
  flex-direction: column;
}

.candidate-row {
  width: 100%;
  border: 0;
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
  text-align: left;
  font-size: var(--font-size-body);
  color: var(--color-text);
  transition: background-color var(--duration-fast);
}

.candidate-row:first-child {
  border-top: 0;
}

.candidate-row:hover {
  background: var(--color-row-hover);
}

.candidate-row.selected {
  background: var(--color-primary-soft);
}

.col-title,
.col-job {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.col-title {
  font-weight: 600;
}

.col-job {
  color: var(--color-text-secondary);
  font-size: var(--font-size-description);
}

.col-date {
  text-align: right;
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.col-radio {
  display: grid;
  place-items: center;
}

.radio-dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 1.5px solid var(--color-border-strong);
  position: relative;
}

.radio-dot.checked {
  border-color: var(--color-primary);
}

.radio-dot.checked::after {
  content: '';
  position: absolute;
  inset: 3px;
  border-radius: 50%;
  background: var(--color-primary);
}

.candidate-pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-sm) var(--space-lg);
  border-top: 1px solid var(--color-border);
  background: var(--color-background);
}

.pager-info {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}

.prepare-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
}

.footer-note {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}

.footer-actions {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.footer-actions .el-button {
  margin-left: 0;
}
</style>
