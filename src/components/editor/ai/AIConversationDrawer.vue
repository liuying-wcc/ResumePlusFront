<template>
  <nav class="session-actions" aria-label="会话操作">
    <el-button
      text
      size="small"
      class="history-btn"
      :disabled="locked"
      @click="show"
    >
      {{ AI_TERMS.historySessions }}
    </el-button>
    <el-button
      v-if="hasMessages"
      size="small"
      class="new-session-btn"
      :icon="Plus"
      :disabled="locked"
      @click="open(null)"
    >
      {{ AI_TERMS.newSession }}
    </el-button>
  </nav>

  <el-drawer
    v-model="visible"
    :title="AI_TERMS.historySessions"
    append-to-body
    size="min(380px, 100vw)"
  >
    <div class="drawer-top-action">
      <el-button :icon="Plus" type="primary" :disabled="locked" @click="open(null)">
        {{ AI_TERMS.newSession }}
      </el-button>
    </div>

    <div
      v-if="chat.loading || chat.restoring || chat.listState === 'loading'"
      class="drawer-state"
      role="status"
    >
      正在加载历史会话…
    </div>

    <StatePanel
      v-else-if="chat.connectionError || chat.listState === 'failed'"
      variant="error"
      :title="AI_TERMS.historyFailedTitle"
      :description="chat.connectionError || '请稍后重试获取历史记录。'"
      :action-text="chat.connectionError ? AI_TERMS.reconnect : '重试'"
      @action="chat.connectionError ? chat.refresh() : chat.list()"
    />

    <StatePanel
      v-else-if="chat.listState === 'ready' && !chat.sessions.length"
      variant="empty"
      :title="AI_TERMS.emptyHistoryTitle"
      :description="AI_TERMS.emptyHistoryDesc"
    />

    <template v-else-if="chat.listState === 'ready'">
      <template v-for="(item, index) in chat.sessions" :key="item.id">
        <h4
          v-if="!index || day(item) !== day(chat.sessions[index - 1])"
          class="day-group"
        >
          {{ day(item) }}
        </h4>
        <AIConversationItem
          :item="item"
          :selected="item.id === chat.cid"
          :on-change="(title) => chat.change(item.id, title)"
          @open="open(item.id)"
        />
      </template>
      <p v-if="chat.notice" class="drawer-notice" role="status">{{ chat.notice }}</p>
    </template>
  </el-drawer>
</template>

<script setup>
import { Plus } from '@element-plus/icons-vue'
import { computed, toRef } from 'vue'
import { AI_TERMS } from '@/constants/terms'
import StatePanel from '@/components/common/StatePanel.vue'
import AIConversationItem from './AIConversationItem.vue'

const props = defineProps({
  chat: { type: Object, required: true },
  hasMessages: Boolean,
})

const visible = toRef(props.chat, 'drawerOpen')
const locked = computed(
  () =>
    !props.chat.restored ||
    !!props.chat.connectionError ||
    props.chat.preparing ||
    props.chat.resolving ||
    props.chat.waitStart ||
    props.chat.loading ||
    props.chat.restoring,
)

function day(item) {
  const date = new Date(item.lastUsedAt).toLocaleDateString()
  const now = new Date()
  if (date === now.toLocaleDateString()) return '今天'
  now.setDate(now.getDate() - 1)
  return date === now.toLocaleDateString() ? '昨天' : date
}

function show() {
  visible.value = true
  void props.chat.list()
}

function open(id) {
  if (!locked.value) {
    visible.value = false
    void props.chat.select(id)
  }
}
</script>

<style scoped>
.session-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}

.history-btn {
  color: var(--color-primary);
  font-weight: 600;
}

.history-btn:hover {
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
}

.drawer-top-action {
  margin-bottom: var(--space-lg);
}

.drawer-top-action .el-button {
  width: 100%;
}

.drawer-state {
  padding: var(--space-xl) 0;
  text-align: center;
  color: var(--color-text-secondary);
  font-size: var(--font-size-description);
}

.day-group {
  margin: var(--space-md) 0 var(--space-xs);
  font-size: var(--font-size-caption);
  font-weight: 600;
  color: var(--color-text-muted);
}

.drawer-notice {
  margin-top: var(--space-md);
  font-size: var(--font-size-caption);
  color: var(--color-warning);
}
</style>
