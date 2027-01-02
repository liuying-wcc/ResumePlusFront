<template>
  <div class="compact-rich" :class="{ 'is-focused': focused }">
    <div v-if="focused" class="compact-bar" role="toolbar" aria-label="简易格式工具">
      <button
        type="button"
        class="compact-tool"
        title="加粗"
        @mousedown.prevent="applyCommand('bold')"
      >
        B 加粗
      </button>
      <button
        type="button"
        class="compact-tool"
        title="清除格式"
        @mousedown.prevent="applyCommand('removeFormat')"
      >
        清格式
      </button>
      <button
        v-if="showLink"
        type="button"
        class="compact-tool"
        title="插入链接"
        @mousedown.prevent="insertLink"
      >
        链接
      </button>
      <button
        v-if="removable"
        type="button"
        class="compact-tool is-danger"
        title="删除此条"
        @mousedown.prevent="emit('remove')"
      >
        删除
      </button>
    </div>
    <div
      ref="editable"
      class="compact-editable workbench-rich-text rich-content"
      contenteditable="true"
      role="textbox"
      aria-multiline="true"
      :aria-label="placeholder"
      :data-placeholder="placeholder"
      @focus="focused = true"
      @blur="handleBlur"
      @input="handleInput"
      @paste.prevent="handlePaste"
      @drop.prevent
    />
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import { hasRichText, sanitizeHtml } from '@/utils/sanitize'
import { prepareRichTextPaste } from '@/utils/richTextClipboard'

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '输入内容…' },
  removable: { type: Boolean, default: false },
  showLink: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'remove'])

const editable = ref(null)
const focused = ref(false)

function handleInput() {
  const html = sanitizeHtml(editable.value?.innerHTML || '')
  emit('update:modelValue', hasRichText(html) ? html : '')
}

function handleBlur() {
  focused.value = false
  handleInput()
}

function applyCommand(command) {
  editable.value?.focus()
  document.execCommand(command)
  handleInput()
}

async function insertLink() {
  try {
    const res = await ElMessageBox.prompt('请输入链接地址', '插入链接', {
      inputValue: 'https://',
      inputPattern: /^(https?:\/\/|mailto:|tel:)/i,
      inputErrorMessage: '请输入有效的链接地址',
    })
    editable.value?.focus()
    document.execCommand('createLink', false, res.value.trim())
    handleInput()
  } catch {
    // 取消插入链接
  }
}

function handlePaste(event) {
  const html = event.clipboardData?.getData('text/html')
  const text = event.clipboardData?.getData('text/plain') || ''
  const paste = prepareRichTextPaste(html, text)
  if (!paste.value) return
  document.execCommand(paste.command, false, paste.value)
  handleInput()
}

onMounted(() => {
  if (editable.value) {
    editable.value.innerHTML = sanitizeHtml(props.modelValue || '')
  }
})

watch(
  () => props.modelValue,
  (val) => {
    if (editable.value && document.activeElement !== editable.value) {
      const next = sanitizeHtml(val || '')
      if (editable.value.innerHTML !== next) {
        editable.value.innerHTML = next
      }
    }
  },
)
</script>

<style scoped>
.compact-rich {
  width: 100%;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  overflow: hidden;
  transition:
    border-color var(--duration-fast),
    box-shadow var(--duration-fast);
}

.compact-rich.is-focused {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary), transparent 86%);
}

.compact-bar {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-sm);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-background);
}

.compact-tool {
  padding: var(--space-2xs) var(--space-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xs);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--font-size-micro);
  font-weight: 600;
  line-height: var(--line-height-heading);
  transition:
    border-color var(--duration-fast),
    color var(--duration-fast),
    background-color var(--duration-fast);
}

.compact-tool:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background: var(--color-primary-soft);
}

.compact-tool.is-danger {
  margin-left: auto;
  color: var(--color-text-secondary);
}

.compact-tool.is-danger:hover {
  border-color: var(--color-danger-border);
  color: var(--color-danger);
  background: var(--color-danger-soft);
}

.compact-editable {
  min-height: 54px;
  max-height: 220px;
  overflow-y: auto;
  padding: var(--space-sm) var(--space-md);
  outline: none;
}

.compact-editable:empty::before {
  content: attr(data-placeholder);
  color: var(--color-text-muted);
  pointer-events: none;
}
</style>
