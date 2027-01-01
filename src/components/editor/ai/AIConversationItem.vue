<template>
  <div class="row" :class="{ selected }">
    <button class="name" :aria-current="selected ? 'true' : undefined" @click="$emit('open')">
      {{ item.title }}
      <small>{{ item.running ? '正在生成' : new Date(item.lastUsedAt).toLocaleString() }}</small>
    </button>
    <el-button text @click="rename">改名</el-button>
    <el-button text type="danger" @click="remove">删除</el-button>
  </div>
</template>
<script setup>
import { ElMessageBox } from 'element-plus'
const props = defineProps({ item: Object, selected: Boolean })
const emit = defineEmits(['open', 'change'])
async function rename() {
  const result = await ElMessageBox.prompt('请输入会话名称', '重命名', {
    inputValue: props.item.title,
    inputValidator: (v) => (!!v?.trim() && v.length <= 80) || '请输入 1 至 80 个字符',
  }).catch(() => null)
  if (result) emit('change', result.value.trim())
}
async function remove() {
  const warning = '删除后将停止生成，清除整段对话及未采纳的修改建议。正式简历不受影响。'
  if (
    await ElMessageBox.confirm(warning, '删除会话', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    }).catch(() => false)
  )
    emit('change', null)
}
</script>
<style scoped>
.row {
  display: flex;
  align-items: center;
  padding: var(--space-sm);
  border-radius: var(--radius-sm);
  border-bottom: 1px solid var(--color-border);
}
.row:hover,
.row:focus-within,
.selected {
  background: var(--color-primary-soft);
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
small {
  display: block;
  color: var(--color-text-muted);
  margin-top: 5px;
}
.row .el-button {
  margin: 0;
}
</style>
