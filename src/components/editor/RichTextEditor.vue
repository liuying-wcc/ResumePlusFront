<template>
  <div class="rich-editor">
    <div class="rt-toolbar" role="toolbar" aria-label="文本格式">
      <button
        v-for="tool in tools"
        :key="tool.command"
        type="button"
        class="rt-tool"
        :data-command="tool.command"
        :aria-label="tool.label"
        :title="tool.label"
        @mousedown.prevent="rememberSelection"
        @click="exec(tool.command)"
      >
        <span v-if="tool.text">{{ tool.text }}</span>
        <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path :d="tool.path" />
        </svg>
      </button>
    </div>
    <div
      ref="editable"
      class="rt-editable rich-content"
      contenteditable="true"
      role="textbox"
      aria-multiline="true"
      :aria-label="placeholder"
      :data-placeholder="placeholder"
      @input="onInput"
      @blur="rememberSelection"
      @keyup="rememberSelection"
      @mouseup="rememberSelection"
      @paste.prevent="onPaste"
      @drop.prevent
    ></div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { sanitizeHtml, hasRichText } from '@/utils/sanitize'
import '@/assets/rich-text.css'

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '内容' },
})
const emit = defineEmits(['update:modelValue'])
const editable = ref(null)
let savedRange = null

const tools = [
  { command: 'undo', label: '撤销', path: 'M9 4 4 9l5 5M4 9h10a6 6 0 0 1 0 12' },
  { command: 'redo', label: '重做', path: 'm15 4 5 5-5 5M20 9H10a6 6 0 0 0 0 12' },
  { command: 'bold', label: '加粗', text: 'B' },
  { command: 'italic', label: '斜体', text: 'I' },
  { command: 'underline', label: '下划线', text: 'U' },
  { command: 'justifyLeft', label: '左对齐', path: 'M4 5h16M4 10h10M4 15h16M4 20h10' },
  { command: 'justifyCenter', label: '居中', path: 'M4 5h16M7 10h10M4 15h16M7 20h10' },
  { command: 'justifyRight', label: '右对齐', path: 'M4 5h16M10 10h10M4 15h16M10 20h10' },
  { command: 'insertUnorderedList', label: '无序列表', path: 'M9 5h11M9 12h11M9 19h11M4 5h.01M4 12h.01M4 19h.01' },
  { command: 'insertOrderedList', label: '有序列表', path: 'M10 5h10M10 12h10M10 19h10M3 3h1v5M3 11c3-2 4 1 1 3l-1 1h3M3 18h3l-2 2h2l-1 2H3' },
  { command: 'outdent', label: '减少缩进', path: 'M4 5h16M11 10h9M11 15h9M4 20h16m2-10-3 3 3 3' },
  { command: 'indent', label: '增加缩进', path: 'M4 5h16M11 10h9M11 15h9M4 20h16m-17-10 3 3-3 3' },
  { command: 'createLink', label: '链接', path: 'm10 13 4-4M8 15l-2 2a4 4 0 0 1-5-5l4-4a4 4 0 0 1 6 0m2 1 2-2a4 4 0 0 1 5 5l-4 4a4 4 0 0 1-6 0' },
  { command: 'removeFormat', label: '清除格式', path: 'M4 5h14M11 5 7 19M4 19h7m4-5 6 6m0-6-6 6' },
]

function rememberSelection() {
  const selection = window.getSelection()
  if (selection?.rangeCount && editable.value?.contains(selection.anchorNode) && editable.value.contains(selection.focusNode)) {
    savedRange = selection.getRangeAt(0).cloneRange()
  }
}

function restoreSelection() {
  editable.value?.focus()
  const selection = window.getSelection()
  if (!selection || !editable.value) return
  const range = savedRange && editable.value.contains(savedRange.commonAncestorContainer)
    ? savedRange : document.createRange()
  if (range !== savedRange) {
    range.selectNodeContents(editable.value)
    range.collapse(false)
  }
  selection.removeAllRanges()
  selection.addRange(range)
}

function onInput() {
  const html = sanitizeHtml(editable.value?.innerHTML || '')
  emit('update:modelValue', hasRichText(html) ? html : '')
  rememberSelection()
}

function exec(command) {
  restoreSelection()
  if (command === 'createLink') {
    const url = window.prompt('链接地址', 'https://')?.trim()
    if (!url || !/^(https?:\/\/|mailto:|tel:)/i.test(url)) return
    restoreSelection()
    document.execCommand(command, false, url)
  } else {
    document.execCommand(command)
  }
  onInput()
}

function onPaste(event) {
  const html = event.clipboardData?.getData('text/html')
  const text = event.clipboardData?.getData('text/plain') || ''
  if (html) {
    document.execCommand('insertHTML', false, sanitizeHtml(html))
  } else {
    document.execCommand('insertText', false, text)
  }
  onInput()
}

onMounted(() => {
  editable.value.innerHTML = sanitizeHtml(props.modelValue)
})

watch(() => props.modelValue, (value) => {
  if (editable.value && document.activeElement !== editable.value) {
    const html = sanitizeHtml(value)
    if (editable.value.innerHTML !== html) {
      editable.value.innerHTML = html
      savedRange = null
    }
  }
})
</script>

<style scoped>
.rich-editor {
  width: 100%;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: var(--color-surface);
}
.rich-editor:focus-within {
  border-color: var(--color-primary);
}
.rt-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  padding: 8px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-background);
}
.rt-tool {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  padding: 5px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--color-text);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}
.rt-tool:hover,
.rt-tool:focus-visible {
  background: var(--color-primary-soft);
  color: var(--color-primary);
}
.rt-tool svg {
  width: 20px;
  height: 20px;
}
.rt-tool[data-command='bold'] {
  font-weight: 700;
}
.rt-tool[data-command='italic'] {
  font-family: Georgia, serif;
  font-style: italic;
}
.rt-tool[data-command='underline'] {
  text-decoration: underline;
}
.rt-editable {
  min-height: 180px;
  max-height: 460px;
  overflow-y: auto;
  padding: 12px;
  font-size: 14px;
  line-height: 1.7;
  color: var(--color-text);
  outline: none;
}
.rt-editable:empty::before {
  content: attr(data-placeholder);
  color: var(--color-text-muted);
  pointer-events: none;
}
</style>
