<template>
  <nav aria-label="会话操作">
    <el-button round class="history" :icon="Clock" :disabled="locked" @click="show"
      >历史会话</el-button
    >
    <el-button round type="primary" :icon="ChatRound" :disabled="locked" @click="open(null)"
      >新对话</el-button
    >
  </nav>
  <el-drawer v-model="visible" title="历史会话" append-to-body size="min(380px,100vw)">
    <el-button round :icon="ChatRound" type="primary" :disabled="locked" @click="open(null)"
      >新对话</el-button
    >
    <div
      v-if="chat.loading || chat.restoring || chat.listState === 'loading'"
      class="state"
      role="status"
    >
      正在加载历史会话…
    </div>
    <div
      v-else-if="chat.connectionError || chat.listState === 'failed'"
      class="state"
      role="status"
    >
      <p>{{ chat.connectionError || '历史会话加载失败' }}</p>
      <el-button
        v-if="chat.connectionError"
        :disabled="chat.busy"
        :icon="Refresh"
        round
        @click="chat.refresh"
        >重新连接</el-button
      >
      <el-button v-else :icon="Refresh" round @click="chat.list">重试</el-button>
    </div>
    <el-empty
      v-else-if="chat.listState === 'ready' && !chat.sessions.length"
      description="暂无历史会话"
    />
    <template v-else-if="chat.listState === 'ready'">
      <template v-for="(item, index) in chat.sessions" :key="item.id">
        <h4 v-if="!index || day(item) !== day(chat.sessions[index - 1])">{{ day(item) }}</h4>
        <AIConversationItem
          :item="item"
          :selected="item.id === chat.cid"
          @open="open(item.id)"
          @change="chat.change(item.id, $event)"
        />
      </template>
      <p v-if="chat.notice" role="status">{{ chat.notice }}</p>
    </template>
  </el-drawer>
</template>
<script setup>
import { Clock, ChatRound, Refresh } from '@element-plus/icons-vue'
import { computed, toRef } from 'vue'
import AIConversationItem from './AIConversationItem.vue'
const props = defineProps({ chat: Object })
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
.state {
  padding: 24px 0;
  text-align: center;
  color: var(--color-text-secondary);
}
.state p {
  margin-bottom: 12px;
}
nav {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
nav .el-button {
  margin: 0;
  padding: 8px 13px;
  min-height: 36px;
}
.history {
  --el-button-bg-color: var(--color-primary-soft);
  --el-button-text-color: var(--color-primary);
  --el-button-hover-border-color: var(--color-primary);
}
@container (max-width: 390px) {
  nav {
    width: 100%;
  }
  nav .el-button {
    flex: 1;
  }
}
</style>
