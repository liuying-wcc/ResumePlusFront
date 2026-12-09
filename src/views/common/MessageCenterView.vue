<template>
  <AppBox class="msg-page">
    <ApplicantNav v-if="isApplicant" />
    <RecruiterNav v-else />

    <AppBox class="msg-body">
      <!-- 会话列表 -->
      <AppBox class="conv-list">
        <AppBox class="list-title">会话</AppBox>
        <AppBox
          v-for="c in conversations"
          :key="c.conversationId"
          class="conv-item"
          :class="{ active: currentCid === c.conversationId }"
          @click="openConv(c)"
        >
          <AppBox class="conv-name">{{ c.otherUserName }}</AppBox>
          <AppBox class="conv-last">{{ c.lastMessage }}</AppBox>
          <el-badge v-if="c.unreadCount" :value="c.unreadCount" :max="99" class="conv-badge" />
        </AppBox>
        <el-empty v-if="!loading && !conversations.length" description="暂无会话" :image-size="60" />
      </AppBox>

      <!-- 消息窗口 -->
      <AppBox class="chat-window">
        <AppBox v-if="currentCid" class="chat-head">{{ currentConv?.otherUserName }}</AppBox>
        <AppBox v-else class="chat-head chat-placeholder">选择一个会话开始聊天</AppBox>

        <AppBox v-loading="msgLoading" ref="msgBox" class="msg-list">
          <AppBox v-for="m in messages" :key="m.id" class="msg-row" :class="{ mine: m.senderId === myId }">
            <AppBox class="msg-bubble">
              <AppBox v-if="m.title" class="msg-title">{{ m.title }}</AppBox>
              <AppBox class="msg-content">{{ m.content }}</AppBox>
              <AppBox class="msg-time">{{ formatTime(m.createTime) }}</AppBox>
            </AppBox>
          </AppBox>
        </AppBox>

        <AppBox v-if="currentCid" class="send-box">
          <el-input v-model="draft" placeholder="输入消息，回车发送" @keyup.enter="handleSend" />
          <el-button type="primary" @click="handleSend">发送</el-button>
        </AppBox>
      </AppBox>
    </AppBox>
  </AppBox>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useAuthStore } from '@/stores/auth'
import ApplicantNav from '@/components/applicant/ApplicantNav.vue'
import RecruiterNav from '@/components/recruiter/RecruiterNav.vue'
import { getConversations, getMessages, markRead, sendMessage } from '@/api/message'
import { connectWS, onWSMessage } from '@/utils/websocket'

const authStore = useAuthStore()
const myId = computed(() => authStore.userInfo?.userId)

const isApplicant = computed(() => authStore.userInfo?.userType === 1)

const loading = ref(false)
const conversations = ref([])
const currentCid = ref(null)
const currentConv = ref(null)
const messages = ref([])
const msgLoading = ref(false)
const draft = ref('')
const msgBox = ref(null)

onMounted(async () => {
  connectWS()
  onWSMessage((data) => {
    if (data.type === 'NEW_MESSAGE' && data.conversationId === currentCid.value) {
      loadMessages()
    }
  })
  loadConversations()
})

async function loadConversations() {
  loading.value = true
  try {
    const res = await getConversations()
    if (res.code === 200) conversations.value = res.data
  } finally {
    loading.value = false
  }
}

async function openConv(c) {
  currentCid.value = c.conversationId
  currentConv.value = c
  draft.value = ''
  loadMessages()
  await markRead(c.conversationId)
  c.unreadCount = 0
}

async function loadMessages() {
  msgLoading.value = true
  try {
    const res = await getMessages(currentCid.value, { page: 1, size: 50 })
    if (res.code === 200) {
      // 后端最新在前，这里反转成旧→新，最新发在底部（微信式）
      messages.value = res.data.records.slice().reverse()
      nextTick(() => {
        if (msgBox.value) msgBox.value.scrollTop = msgBox.value.scrollHeight
      })
    }
  } finally {
    msgLoading.value = false
  }
}

async function handleSend() {
  if (!draft.value.trim()) return
  const res = await sendMessage({ receiverId: currentConv.value.otherUserId, text: draft.value.trim() })
  if (res.code === 200) {
    draft.value = ''
    loadMessages()
  }
}

function formatTime(t) {
  if (!t) return '-'
  return String(t).replace('T', ' ').slice(5, 16)
}
</script>

<style scoped>
.msg-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-background);
}

.msg-body {
  flex: 1;
  display: flex;
  min-height: 0;
  margin: 16px;
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
}

.conv-list {
  width: 280px;
  border-right: 1px solid var(--color-border);
  overflow-y: auto;
  flex-shrink: 0;
}

.list-title {
  padding: 14px 16px;
  font-weight: 600;
  color: var(--color-text);
  border-bottom: 1px solid var(--color-surface-muted);
}

.conv-item {
  position: relative;
  padding: 12px 16px;
  cursor: pointer;
  border-bottom: 1px solid #f7f8fa;
}

.conv-item:hover {
  background: var(--color-background);
}

.conv-item.active {
  background: var(--color-primary-soft);
}

.conv-name {
  font-weight: 600;
  font-size: 14px;
  color: var(--color-text);
  padding-right: 36px;
}

.conv-last {
  font-size: 12px;
  color: var(--color-text-muted);
  margin-top: 2px;
  padding-right: 36px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.conv-badge {
  position: absolute;
  top: 12px;
  right: 12px;
}

.chat-window {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.chat-head {
  padding: 14px 20px;
  font-weight: 600;
  color: var(--color-text);
  border-bottom: 1px solid var(--color-border);
}

.chat-placeholder {
  color: var(--color-text-muted);
  font-weight: 400;
}

.msg-list {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;
}

.msg-row {
  display: flex;
  margin-bottom: 12px;
}

.msg-row.mine {
  justify-content: flex-end;
}

.msg-bubble {
  max-width: 60%;
  padding: 10px 14px;
  border-radius: 8px;
  background: var(--color-surface-muted);
  font-size: 14px;
  color: var(--color-text);
}

.msg-row.mine .msg-bubble {
  background: var(--color-primary-soft);
}

.msg-title {
  font-weight: 600;
  color: var(--color-primary);
  margin-bottom: 4px;
}

.msg-content {
  white-space: pre-wrap;
  word-break: break-all;
}

.msg-time {
  font-size: 11px;
  color: var(--color-text-muted);
  margin-top: 4px;
}

.send-box {
  display: flex;
  gap: 10px;
  padding: 12px 20px;
  border-top: 1px solid var(--color-border);
}
</style>
