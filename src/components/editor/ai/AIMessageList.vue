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
        <el-button v-if="chat.before" text :loading="chat.paging" @click="more"
          >加载更早消息</el-button
        >
        <AIMessageItem
          v-for="item in messages"
          :key="item.localKey || item.id"
          :message="item"
          :stopping="stopping"
        />
      </div>
    </div>
    <div ref="usageLayer" class="usage-layer"></div>
    <el-button v-if="!follow" class="latest" size="small" :icon="Bottom" @click="jump"
      >回到最新</el-button
    >
  </div>
</template>

<script setup>
import { Bottom } from '@element-plus/icons-vue'
import { provide, nextTick, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import AIMessageItem from './AIMessageItem.vue'

const props = defineProps({ chat: Object, messages: Array, stopping: Boolean, visible: Boolean })
const usageLayer = ref()
provide('usageLayer', usageLayer)
const viewport = ref()
const list = ref()
const follow = ref(true)
let observer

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
  inset: 6px;
  pointer-events: none;
  z-index: 2;
}
.latest {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  box-shadow: var(--shadow-raised);
}
</style>
