<template>
  <div class="row" :class="{ selected }">
    <div v-if="editing" class="inline-edit">
      <el-input
        ref="inputRef"
        v-model="draftTitle"
        size="small"
        maxlength="80"
        placeholder="输入会话名称"
        :disabled="busy"
        @keyup.enter="commitRename"
        @keyup.esc="cancelRename"
      />
      <el-button
        size="small"
        type="primary"
        text
        :loading="busy"
        :disabled="!canSave"
        @click="commitRename"
      >
        保存
      </el-button>
      <el-button size="small" text :disabled="busy" @click="cancelRename">取消</el-button>
    </div>

    <template v-else>
      <button
        type="button"
        class="name"
        :aria-current="selected ? 'true' : undefined"
        :disabled="busy"
        @click="emit('open')"
      >
        <span class="title-text">{{ item.title }}</span>
        <small>{{ item.running ? '正在生成' : formatTime(item.lastUsedAt) }}</small>
      </button>
      <el-button text size="small" :disabled="busy" @click="startRename">改名</el-button>
      <el-button text size="small" type="danger" :loading="deleting" :disabled="busy" @click="remove">
        删除
      </el-button>
    </template>
  </div>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import { ElMessageBox } from 'element-plus'

const props = defineProps({
  item: { type: Object, required: true },
  selected: Boolean,
  onChange: { type: Function, default: null },
})
const emit = defineEmits(['open'])

const editing = ref(false)
const draftTitle = ref('')
const busy = ref(false)
const deleting = ref(false)
const inputRef = ref(null)

const trimmed = computed(() => draftTitle.value.trim())
const canSave = computed(
  () =>
    !busy.value &&
    Boolean(trimmed.value) &&
    trimmed.value.length <= 80 &&
    trimmed.value !== (props.item.title || '').trim(),
)

function formatTime(raw) {
  if (!raw) return ''
  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString()
}

async function startRename() {
  draftTitle.value = props.item.title || ''
  editing.value = true
  await nextTick()
  inputRef.value?.focus()
  inputRef.value?.select?.()
}

function cancelRename() {
  if (busy.value) return
  editing.value = false
}

async function commitRename() {
  if (!canSave.value) {
    if (trimmed.value === (props.item.title || '').trim()) editing.value = false
    return
  }
  busy.value = true
  try {
    await props.onChange?.(trimmed.value)
    editing.value = false
  } finally {
    busy.value = false
  }
}

async function remove() {
  const warning = `删除「${props.item.title || '该会话'}」后将停止生成，并清除整段对话及未采纳的修改建议。正式简历不受影响。`
  const confirmed = await ElMessageBox.confirm(warning, '删除会话', {
    confirmButtonText: '确认删除',
    cancelButtonText: '取消',
    confirmButtonClass: 'el-button--danger',
    type: 'warning',
  }).catch(() => false)
  if (!confirmed) return
  busy.value = true
  deleting.value = true
  try {
    await props.onChange?.(null)
  } finally {
    busy.value = false
    deleting.value = false
  }
}
</script>

<style scoped>
.row {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-sm);
  border-radius: var(--radius-sm);
  border-bottom: 1px solid var(--color-border);
}

.row:hover,
.row:focus-within,
.selected {
  background: var(--color-primary-soft);
}

.inline-edit {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.name {
  flex: 1;
  min-width: 0;
  background: none;
  color: inherit;
  border: 0;
  text-align: left;
  overflow-wrap: anywhere;
  cursor: pointer;
}

.title-text {
  display: block;
  font-size: var(--font-size-description);
  font-weight: 500;
  color: var(--color-text);
}

small {
  display: block;
  font-size: var(--font-size-micro);
  color: var(--color-text-muted);
  margin-top: var(--space-xs);
}

.row .el-button {
  margin: 0;
}
</style>
