<template>
  <form class="composer" @submit.prevent="submit">
    <div v-if="references?.length" class="references" aria-label="本次引用">
      <el-tag
        v-for="(item, i) in references"
        :key="item.source + item.id"
        closable
        :title="item.label"
        @close="$emit('remove', i)"
        >{{ item.label }}</el-tag
      >
    </div>
    <el-input
      ref="input"
      type="textarea"
      :model-value="draft"
      :autosize="{ minRows: 2, maxRows: 6 }"
      resize="none"
      aria-label="向 AI 助手提问"
      :placeholder="busy ? '可以先写下一个问题…' : '输入你的求职问题…'"
      @update:model-value="$emit('update:draft', $event)"
      @keydown="onKeydown"
    />
    <div class="actions">
      <AIModelSelect
        :models="models"
        :model-value="model"
        :loading="loading"
        :failed="modelFailed"
        :disconnected="disconnected"
        @update:model-value="$emit('update:model', $event)"
      />
      <span v-if="busy && models.length > 1" class="help">切换仅影响下次发送</span>
      <div class="send-group">
        <AIUsageInfo
          :usage="usage"
          :model="model"
          :name="models.find((m) => m.modelCode === model)?.modelName"
        />
        <el-button
          v-if="busy"
          type="primary"
          round
          native-type="button"
          :loading="stopping"
          @click="$emit('stop')"
        >
          <span v-if="!stopping" class="square" aria-hidden="true"></span
          >{{ stopping ? '停止中' : '停止' }}
        </el-button>
        <el-button
          v-else
          native-type="submit"
          round
          type="primary"
          :disabled="disabled || disconnected || !draft.trim()"
        >
          <el-icon><Top /></el-icon>发送
        </el-button>
      </div>
    </div>
  </form>
  <p class="hint">
    <span>Enter 发送 · Shift + Enter 换行</span
    >{{ hasSuggestions ? '新建议将替换本会话未采纳的建议' : 'AI 生成内容仅供参考' }}
  </p>
</template>

<script setup>
import { ref } from 'vue'
import { Top } from '@element-plus/icons-vue'
import AIUsageInfo from './AIUsageInfo.vue'
import AIModelSelect from './AIModelSelect.vue'

const props = defineProps({
  draft: String,
  references: Array,
  hasSuggestions: Boolean,
  models: Array,
  usage: Object,
  model: String,
  disabled: Boolean,
  busy: Boolean,
  stopping: Boolean,
  loading: Boolean,
  modelFailed: Boolean,
  disconnected: Boolean,
})
const emit = defineEmits(['update:draft', 'update:model', 'send', 'stop', 'remove'])
const input = ref()
defineExpose({ focus: () => input.value?.focus() })

function submit() {
  if (!props.busy && !props.disabled && !props.disconnected && props.draft.trim()) emit('send')
}
function onKeydown(event) {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  if (!event.repeat) submit()
}
</script>

<style scoped>
.references {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
  max-height: 92px;
  overflow: auto;
}
.references .el-tag {
  max-width: 100%;
}
.references :deep(.el-tag__content) {
  overflow: hidden;
  text-overflow: ellipsis;
}
.composer {
  border-radius: 18px;
  border: 1px solid var(--color-border-strong);
  padding: 14px 14px 12px;
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}
.composer:focus-within {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}
.composer :deep(.el-textarea__inner) {
  padding: 0 2px;
  box-shadow: none;
  line-height: 1.65;
  color: var(--color-text);
}
.actions {
  margin-top: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.send-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  margin-left: auto;
  gap: 10px;
}
.actions .el-button {
  gap: 4px;
  min-height: 34px;
}
.el-icon,
.square {
  margin-right: 4px;
}
.square {
  width: 10px;
  height: 10px;
  background: currentColor;
  border-radius: 2px;
}
.hint,
.help {
  color: var(--color-text-muted);
  font-size: 12px;
}
.hint {
  margin-top: 9px;
  display: flex;
  justify-content: space-between;
  gap: 4px;
}
@container (max-width: 580px) {
  .help {
    display: none;
  }
}
@container (max-width: 355px) {
  .hint span,
  .help {
    display: none;
  }
  .hint {
    justify-content: center;
  }
  .composer {
    padding: 10px;
  }
}
</style>
