<template>
  <form class="composer" @submit.prevent="submit">
    <div class="context-bar">
      <div class="context-jd">
        <el-tooltip
          v-if="jobLabel"
          :content="AI_TERMS.jdExcludeNotesTip"
          placement="top"
        >
          <span class="jd-pill">
            <strong>{{ AI_TERMS.jdPrefix }}</strong>
            <span class="jd-dot" aria-hidden="true">·</span>
            <span class="jd-name">{{ jobLabel }}</span>
          </span>
        </el-tooltip>
        <el-button
          v-else
          size="small"
          class="import-jd-btn"
          native-type="button"
          @click="emit('import-jd')"
        >
          {{ AI_TERMS.importJd }}
        </el-button>
      </div>

      <label class="profile-toggle">
        <span>{{ AI_TERMS.allowReadProfile }}</span>
        <el-switch
          :model-value="allowReadProfile"
          size="small"
          :disabled="disabled || disconnected"
          @update:model-value="emit('update:allowReadProfile', $event)"
        />
      </label>
    </div>

    <div class="collapse-panel" :class="{ 'is-open': Boolean(references?.length) }">
      <div class="collapse-panel-inner">
        <div v-if="references?.length" class="references" aria-label="本次引用">
          <el-tag
            v-for="(item, i) in references"
            :key="item.source + item.id"
            closable
            size="small"
            :title="item.label"
            @close="emit('remove', i)"
          >
            {{ item.label }}
          </el-tag>
        </div>
      </div>
    </div>

    <el-input
      ref="input"
      type="textarea"
      :model-value="draft"
      :autosize="{ minRows: centered ? 3 : 2, maxRows: 6 }"
      resize="none"
      aria-label="向 AI 助手提问"
      :placeholder="placeholderText"
      @update:model-value="emit('update:draft', $event)"
      @keydown="onKeydown"
    />

    <div class="actions">
      <div class="actions-left">
        <AIModelSelect
          :models="models"
          :model-value="model"
          :loading="loading"
          :failed="modelFailed"
          :disconnected="disconnected"
          @update:model-value="emit('update:model', $event)"
        />
      </div>

      <div class="send-group">
        <AIUsageInfo
          :usage="usage"
          :model="model"
          :name="models.find((m) => m.modelCode === model)?.modelName"
        />
        <el-button
          v-if="busy"
          type="primary"
          size="small"
          native-type="button"
          :loading="stopping"
          @click="emit('stop')"
        >
          <span v-if="!stopping" class="square" aria-hidden="true" />
          {{ stopping ? AI_TERMS.stopping : AI_TERMS.stop }}
        </el-button>
        <el-button
          v-else
          native-type="submit"
          type="primary"
          size="small"
          :disabled="disabled || disconnected || !draft.trim()"
        >
          {{ AI_TERMS.send }}
        </el-button>
      </div>
    </div>
  </form>

  <p v-if="!centered" class="hint">
    <span>{{ AI_TERMS.keyHint }}</span>
    <span>{{ hasSuggestions ? AI_TERMS.suggestionReplaceWarning : AI_TERMS.disclaimer }}</span>
  </p>
</template>

<script setup>
import { computed, ref } from 'vue'
import { AI_TERMS } from '@/constants/terms'
import AIUsageInfo from './AIUsageInfo.vue'
import AIModelSelect from './AIModelSelect.vue'

const props = defineProps({
  draft: { type: String, default: '' },
  references: { type: Array, default: () => [] },
  hasSuggestions: Boolean,
  models: { type: Array, default: () => [] },
  usage: { type: Object, default: null },
  model: { type: String, default: '' },
  disabled: Boolean,
  busy: Boolean,
  stopping: Boolean,
  loading: Boolean,
  modelFailed: Boolean,
  disconnected: Boolean,
  centered: Boolean,
  jobLabel: { type: String, default: '' },
  allowReadProfile: Boolean,
})

const emit = defineEmits([
  'update:draft',
  'update:model',
  'update:allowReadProfile',
  'send',
  'stop',
  'remove',
  'import-jd',
])

const input = ref()
defineExpose({ focus: () => input.value?.focus() })

const placeholderText = computed(() => {
  if (props.busy) return AI_TERMS.inputPlaceholderBusy
  return props.centered ? AI_TERMS.inputPlaceholderNew : AI_TERMS.inputPlaceholderChat
})

function submit() {
  if (!props.busy && !props.disabled && !props.disconnected && props.draft.trim()) {
    emit('send')
  }
}

function onKeydown(event) {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  if (!event.repeat) submit()
}
</script>

<style scoped>
.composer {
  border-radius: var(--card-radius);
  border: 1px solid var(--color-border-strong);
  padding: var(--space-md) var(--space-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  transition:
    border-color var(--duration-fast),
    box-shadow var(--duration-fast);
}

.composer:focus-within {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}

.context-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

.context-jd {
  min-width: 0;
  max-width: 100%;
}

.jd-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  max-width: 100%;
  padding: var(--space-xs) var(--space-md);
  border-radius: var(--button-radius);
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-size: var(--font-size-caption);
  line-height: 1.4;
}

.jd-pill strong {
  font-weight: 700;
  flex-shrink: 0;
}

.jd-dot {
  opacity: 0.6;
}

.jd-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.import-jd-btn {
  border-style: dashed;
}

.profile-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
  cursor: pointer;
  user-select: none;
}

.references {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
  padding-bottom: var(--space-xs);
  max-height: 88px;
  overflow-y: auto;
}

.references .el-tag {
  max-width: 100%;
}

.references :deep(.el-tag__content) {
  overflow: hidden;
  text-overflow: ellipsis;
}

.composer :deep(.el-textarea__inner) {
  padding: var(--space-xs) 2px;
  box-shadow: none;
  font-size: var(--font-size-body);
  line-height: var(--line-height-body);
  color: var(--color-text);
  background: transparent;
}

.actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: nowrap;
  padding-top: var(--space-sm);
  border-top: 1px solid var(--color-border);
}

.actions-left {
  display: inline-flex;
  align-items: center;
  gap: var(--space-md);
  flex-wrap: nowrap;
  min-width: 0;
  flex: 1;
}

.send-group {
  display: inline-flex;
  align-items: center;
  gap: var(--space-md);
  flex-shrink: 0;
}

.square {
  width: 9px;
  height: 9px;
  margin-right: var(--space-xs);
  background: currentColor;
  border-radius: 2px;
}

.hint {
  margin-top: var(--space-xs);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-xs) var(--space-md);
  font-size: var(--font-size-micro);
  color: var(--color-text-muted);
}
</style>
