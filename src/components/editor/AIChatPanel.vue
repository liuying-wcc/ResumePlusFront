<template>
  <section class="ai-chat" aria-label="AI 简历助手">
    <header>
      <h2>AI 简历助手</h2>
      <AIConversationDrawer :chat="chat" />
    </header>
    <div v-if="!chat.restored" class="connection" role="status" aria-live="polite">
      <template v-if="chat.connectionError">
        <el-icon :size="34" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
          >
            <path
              d="M3 3l18 18M2 8q1-1 3-2m4-1q7-2 13 3M5 12q2-2 5-2m5 0q2 0 4 2M8 16q4-3 8 0M12 20h.01"
            />
          </svg>
        </el-icon>
        <h3>{{ chat.connectionError }}</h3>
        <p>请检查服务状态或稍后重试。</p>
        <el-button type="primary" round :icon="Refresh" @click="chat.refresh">重新连接</el-button>
      </template>
      <p v-else>正在连接 AI 助手…</p>
    </div>
    <div v-else class="conversation" :class="{ empty: !chat.messages.length }">
      <AIWelcome v-if="!chat.messages.length" :has-draft="!!draft.trim()" @choose="choose" />
      <AIMessageList
        v-else
        :key="chat.cid || 'empty'"
        :chat="chat"
        :messages="chat.messages"
        :stopping="chat.stopping"
        :visible="visible"
      />
      <div class="write">
        <div v-if="hint" class="notice" role="status">
          <span>{{ hint }}</span>
          <el-button
            v-if="
              chat.disabledReason &&
              !chat.busy &&
              !chat.loading &&
              !chat.restoring &&
              !chat.counting
            "
            text
            size="small"
            :icon="Refresh"
            @click="chat.refresh"
          >
            {{ chat.connectionError || !chat.model ? '重新连接' : '刷新' }}
          </el-button>
        </div>
        <AIChatInput
          ref="composer"
          :references="chat.references"
          :has-suggestions="!!chat.suggestions?.length"
          @remove="chat.removeReference"
          v-model:draft="draft"
          :model="chat.model"
          :usage="chat.usage"
          @update:model="chat.selectModel"
          :models="chat.models"
          :busy="chat.busy && (!chat.activeCid || chat.activeCid === chat.cid)"
          :stopping="chat.stopping"
          :loading="chat.loading"
          :model-failed="chat.modelFailed"
          :disconnected="!!chat.connectionError"
          :disabled="!!chat.disabledReason"
          @send="chat.send"
          @stop="chat.stop"
        />
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, nextTick, ref, toRef } from 'vue'
import { Refresh } from '@element-plus/icons-vue'
import AIConversationDrawer from './ai/AIConversationDrawer.vue'
import AIWelcome from './ai/AIWelcome.vue'
import AIMessageList from './ai/AIMessageList.vue'
import AIChatInput from './ai/AIChatInput.vue'

const props = defineProps({ chat: { type: Object, required: true }, visible: Boolean })
const composer = ref()
defineExpose({ focus: () => composer.value?.focus() })
const draft = toRef(props.chat, 'draft')
const hint = computed(() => {
  if (props.chat.drawerOpen) return ''
  if (props.chat.loading) return '正在连接 AI 助手…'
  if (props.chat.connectionError) return props.chat.connectionError
  return props.chat.disabledReason || props.chat.notice
})

async function choose(text) {
  draft.value = text
  await nextTick()
  composer.value?.focus()
}
</script>

<style scoped>
.ai-chat {
  --chat-pad: clamp(14px, 2vw, 26px);
  container-type: inline-size;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--color-surface);
  color: var(--color-text);
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
  padding: 16px var(--chat-pad);
  border-bottom: 1px solid var(--color-border);
}
h2 {
  margin-right: auto;
  font-size: 16px;
  font-weight: 600;
}
.connection {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: var(--chat-pad);
  text-align: center;
  overflow: auto;
  color: var(--color-text-secondary);
}
.connection h3 {
  font-size: 16px;
  color: var(--color-text);
}
.connection .el-icon {
  color: var(--color-warning);
}
.connection .el-button {
  margin-top: 6px;
}
.conversation {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.empty {
  overflow-y: auto;
  padding: 20px var(--chat-pad);
  gap: 22px;
}
.empty > :first-child {
  margin-top: auto;
}
.empty .write {
  margin-bottom: auto;
}
.write {
  padding: 10px var(--chat-pad) 14px;
}
.empty .write {
  padding: 0;
}
.notice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  color: var(--color-warning);
  font-size: 13px;
  margin-bottom: 10px;
}
@container (max-width: 355px) {
  header {
    padding-block: 10px;
  }
  .empty {
    gap: 12px;
  }
}
</style>
