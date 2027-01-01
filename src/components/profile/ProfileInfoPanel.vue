<template>
  <div class="info-panel">
    <section class="info-preview-card" aria-label="新建简历自动带入预览">
      <div class="preview-top">
        <div class="preview-identity">
          <span class="preview-avatar" aria-hidden="true">{{ previewInitial }}</span>
          <div class="preview-text">
            <strong class="preview-name">{{ draft.name.trim() || '未填写姓名' }}</strong>
            <div class="preview-meta">
              <span>{{ draft.city.trim() || '现居城市待补充' }}</span>
              <span class="meta-dot">·</span>
              <span>{{ draft.phone.trim() || '手机号码待补充' }}</span>
              <span class="meta-dot">·</span>
              <span>{{ draft.email.trim() || '邮箱待补充' }}</span>
            </div>
          </div>
        </div>
        <span class="preview-tag">新建简历自动带入</span>
      </div>
      <p class="preview-note">照片与求职意向不在基础简历维护，创建正式稿后可在编辑器中单独设置。</p>
    </section>

    <el-form
      ref="formRef"
      :model="draft"
      label-position="top"
      class="info-form"
      @submit.prevent
    >
      <div class="field-grid">
        <el-form-item label="姓名" prop="name">
          <el-input
            v-model="draft.name"
            placeholder="请输入姓名"
            clearable
            :disabled="machine.fieldsDisabled.value"
          />
        </el-form-item>
        <el-form-item label="现居城市" prop="city">
          <el-input
            v-model="draft.city"
            placeholder="例如：杭州"
            clearable
            :disabled="machine.fieldsDisabled.value"
          />
        </el-form-item>
        <el-form-item label="手机号码" prop="phone">
          <el-input
            v-model="draft.phone"
            placeholder="请输入手机号码"
            clearable
            :disabled="machine.fieldsDisabled.value"
          />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input
            v-model="draft.email"
            placeholder="例如：lin@example.com"
            clearable
            :disabled="machine.fieldsDisabled.value"
          />
        </el-form-item>
      </div>
    </el-form>

    <div class="form-footer">
      <el-button
        v-if="machine.isEditing.value || (machine.isCreating.value && machine.isDirty.value)"
        :disabled="machine.isSaving.value"
        @click="handleCancel"
      >
        取消
      </el-button>
      <el-button
        v-if="machine.showEditButton.value"
        :disabled="!machine.canEdit.value"
        @click="handleStartEdit"
      >
        编辑
      </el-button>
      <el-button
        type="primary"
        :loading="machine.isSaving.value"
        :disabled="!machine.canSave.value"
        @click="handleSave"
      >
        保存
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, watch } from 'vue'
import { buildProfilePayloadData } from '@/models/profileItem'
import { useFormEditMachine } from '@/composables/useFormEditMachine'

const props = defineProps({
  item: { type: Object, default: null },
  saving: { type: Boolean, default: false },
  saveVersion: { type: Number, default: 0 },
})

const emit = defineEmits(['save', 'cancel', 'dirty-change', 'mode-change'])

const draft = reactive({
  name: '',
  city: '',
  phone: '',
  email: '',
})

function hasPersistedInfo(item) {
  const data = item?.data
  if (!data) return false
  return Boolean(
    (data.name || '').trim() ||
      (data.city || '').trim() ||
      (data.phone || '').trim() ||
      (data.email || '').trim(),
  )
}

const machine = useFormEditMachine({
  getSnapshot: () => buildProfilePayloadData('info', draft),
  requireEditToggle: true,
})

const previewInitial = computed(() => {
  const name = draft.name.trim()
  return name ? name.slice(0, 1).toUpperCase() : '简'
})

function fillDraftFromItem(item) {
  const data = item?.data || {}
  draft.name = data.name || ''
  draft.city = data.city || ''
  draft.phone = data.phone || ''
  draft.email = data.email || ''
}

function syncFromProps() {
  fillDraftFromItem(props.item)
  machine.syncBaseline({ hasContent: hasPersistedInfo(props.item) })
}

watch(() => props.item, syncFromProps, { immediate: true, deep: true })

watch(
  () => props.saveVersion,
  (next, prev) => {
    if (next !== prev) {
      fillDraftFromItem(props.item)
      machine.finishSaving({ hasContent: hasPersistedInfo(props.item) })
    }
  },
)

watch(
  () => props.saving,
  (next, prev) => {
    if (prev && !next && machine.isSaving.value) {
      machine.failSaving()
    }
  },
)

watch(
  () => machine.isDirty.value,
  (dirty) => {
    emit('dirty-change', dirty)
  },
  { immediate: true },
)

watch(
  () => machine.mode.value,
  (nextMode) => {
    emit('mode-change', nextMode)
  },
  { immediate: true },
)

function handleStartEdit() {
  machine.enterEdit()
}

function handleCancel() {
  const hadChanges = machine.isDirty.value
  fillDraftFromItem(props.item)
  machine.cancelEdit({ hasContent: hasPersistedInfo(props.item) })
  if (hadChanges) {
    emit('cancel')
  }
}

function handleSave() {
  if (!machine.startSaving()) return
  emit('save', {
    id: props.item?.id || null,
    category: 'info',
    data: buildProfilePayloadData('info', draft),
  })
}
</script>

<style scoped>
.info-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
}

.info-preview-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-xl);
  border-radius: var(--card-radius);
  border: 1px solid var(--color-border);
  background: var(--color-primary-soft);
}

.preview-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
}

.preview-identity {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  min-width: 0;
}

.preview-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  color: var(--color-primary);
  font-size: var(--font-size-section);
  font-weight: 700;
  flex-shrink: 0;
}

.preview-text {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  min-width: 0;
}

.preview-name {
  font-size: var(--font-size-section);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.preview-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-sm);
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
}

.meta-dot {
  color: var(--color-border-strong);
}

.preview-tag {
  padding: var(--space-xs) var(--space-sm);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  font-size: var(--font-size-caption);
  font-weight: 500;
  color: var(--color-primary);
  white-space: nowrap;
}

.preview-note {
  padding-top: var(--space-sm);
  border-top: 1px solid color-mix(in srgb, var(--color-primary), white 82%);
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-lg);
}

.info-form :deep(.el-form-item) {
  margin-bottom: 0;
}

.form-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-md);
  padding-top: var(--space-lg);
  border-top: 1px solid var(--color-border);
}

.form-footer .el-button {
  margin-left: 0;
}

@media (max-width: 720px) {
  .field-grid {
    grid-template-columns: 1fr;
  }
}
</style>
