<template>
  <div class="thread">
    <div
      ref="viewport"
      class="viewport"
      role="region"
      aria-label="会话消息"
      tabindex="0"
      @scroll="track"
    >
      <div ref="list" class="messages">
        <el-button v-if="chat.before" text :loading="chat.paging" @click="more">
          加载更早消息
        </el-button>
        <AIMessageItem
          v-for="item in messages"
          :key="item.localKey || item.id"
          :message="item"
          :stopping="stopping"
        />

        <!-- 左侧对话末尾：待审「修改建议」扁平汇总卡 -->
        <AISuggestionSummary
          v-if="!chat.busy && chat.suggestions?.length"
          :suggestions="chat.suggestions"
          :locked="chat.locked"
          :resolving-id="chat.resolvingId"
          @quote="(source, card, title) => emit('quote', source, card, title)"
          @resolve="(card, apply) => emit('resolve', card, apply)"
          @locate="emit('locate', $event)"
        />

        <!-- 未关联目标岗位时，在最新有效 AI 回复末尾显示单行关联引导 -->
        <AIUnlinkedJobBar
          v-if="showUnlinkedJobBar"
          :disabled="chat.locked"
          @bind-job="emit('bind-job')"
        />
      </div>
    </div>
    <div ref="usageLayer" class="usage-layer"></div>
    <el-button v-if="!follow" class="latest" size="small" :icon="Bottom" @click="jump">
      回到最新
    </el-button>
  </div>
</template>

<script setup>
import { Bottom } from '@element-plus/icons-vue'
import { computed, provide, nextTick, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import AIMessageItem from './AIMessageItem.vue'
import AISuggestionSummary from './AISuggestionSummary.vue'
import AIUnlinkedJobBar from './AIUnlinkedJobBar.vue'

const props = defineProps({
  chat: { type: Object, required: true },
  messages: { type: Array, default: () => [] },
  stopping: Boolean,
  visible: Boolean,
  unlinkedJob: Boolean,
})
const emit = defineEmits(['quote', 'resolve', 'locate', 'bind-job'])

const usageLayer = ref()
provide('usageLayer', usageLayer)
const viewport = ref()
const list = ref()
const follow = ref(true)
let observer

const showUnlinkedJobBar = computed(() => {
  if (!props.unlinkedJob || props.chat.busy) return false
  const lastAssistant = [...props.messages]
    .reverse()
    .find((m) => m.role === 'assistant' && m.status === 'complete' && m.text)
  if (!lastAssistant) return false
  // 越界拒答回复不弹关联岗位引导框
  return !lastAssistant.text.includes('无法处理超出该范围的请求')
})

async function more() {
  const box = viewport.value
  if (!box || props.chat.paging || !props.chat.before) return
  follow.value = false
  const anchor = list.value.querySelector('article')
  const top = anchor?.getBoundingClientRect().top
  await props.chat.older()
  await nextTick()
  if (anchor?.isConnected) box.scrollTop += anchor.getBoundingClientRect().top - top
}
function track() {
  if (viewport.value?.scrollTop === 0 && viewport.value?.clientHeight) void more()
  const box = viewport.value
  if (!props.chat.paging && box?.clientHeight)
    follow.value = box.scrollHeight - box.clientHeight - box.scrollTop < 36
}
function jump() {
  follow.value = true
  if (viewport.value) viewport.value.scrollTop = viewport.value.scrollHeight
}
watch(() => props.messages.at(-1)?.localKey || props.messages.at(-1)?.id, jump, { flush: 'post' })
onMounted(() => {
  observer = new ResizeObserver(() => {
    if (props.visible && follow.value) jump()
  })
  observer.observe(list.value)
  observer.observe(viewport.value)
  jump()
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<style scoped>
.thread {
  flex: 1;
  min-height: 0;
  position: relative;
}
.viewport {
  height: 100%;
  overflow-anchor: none;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.messages {
  display: flex;
  flex-direction: column;
  padding: var(--space-lg) var(--chat-pad);
  gap: var(--space-lg);
}
.usage-layer {
  position: absolute;
  inset: var(--space-xs);
  pointer-events: none;
  z-index: 2;
}
.latest {
  position: absolute;
  bottom: var(--space-sm);
  left: 50%;
  transform: translateX(-50%);
  box-shadow: var(--shadow-raised);
}
</style>
