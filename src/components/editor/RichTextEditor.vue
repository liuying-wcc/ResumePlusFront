<template>
  <div class="rich-editor">
    <div class="rt-toolbar" @mousedown.prevent>
      <el-button size="small" text @click="exec('bold')"><b>B</b></el-button>
      <el-button size="small" text @click="exec('italic')"><i>I</i></el-button>
      <el-button size="small" text @click="exec('underline')"><u>U</u></el-button>
      <span class="rt-sep" />
      <el-button size="small" text @click="exec('insertUnorderedList')">• 列表</el-button>
      <el-button size="small" text @click="exec('insertOrderedList')">1. 列表</el-button>
      <span class="rt-sep" />
      <el-button size="small" text @click="insertLink">链接</el-button>
      <el-button size="small" text @click="exec('removeFormat')">清除格式</el-button>
    </div>
    <div
      ref="editable"
      class="rt-editable"
      contenteditable="true"
      :data-placeholder="placeholder"
      @input="onInput"
      @blur="onInput"
    ></div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '填写内容...' },
})
const emit = defineEmits(['update:modelValue'])

const editable = ref(null)

function onInput() {
  emit('update:modelValue', editable.value?.innerHTML || '')
}

function exec(cmd) {
  editable.value?.focus()
  document.execCommand(cmd)
  onInput()
}

function insertLink() {
  editable.value?.focus()
  const url = window.prompt('输入链接地址（https://...）', 'https://')
  if (url) {
    document.execCommand('createLink', false, url)
    onInput()
  }
}

onMounted(() => {
  editable.value.innerHTML = props.modelValue || ''
})

// 外部值变化（如切换简历/加载）时同步到编辑区
watch(
  () => props.modelValue,
  (val) => {
    if (editable.value && editable.value.innerHTML !== val) {
      editable.value.innerHTML = val || ''
    }
  },
)
</script>

<style scoped>
.rich-editor {
  width: 100%;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
}

.rt-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
  padding: 4px 8px;
  border-bottom: 1px solid #ebeef5;
  background: #fafbfc;
}

.rt-toolbar :deep(.el-button) {
  height: 26px;
  padding: 0 6px;
}

.rt-sep {
  width: 1px;
  height: 16px;
  background: #dcdfe6;
  margin: 0 4px;
}

.rt-editable {
  min-height: 90px;
  max-height: 300px;
  overflow-y: auto;
  padding: 8px 12px;
  font-size: 13px;
  line-height: 1.6;
  color: #303133;
  outline: none;
}

.rt-editable:empty::before {
  content: attr(data-placeholder);
  color: #c0c4cc;
}

.rt-editable ul,
.rt-editable ol {
  padding-left: 20px;
  margin: 4px 0;
}
</style>
