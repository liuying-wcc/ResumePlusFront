<template>
  <RouterView />
</template>

<script setup>
import { onMounted } from 'vue'
import { connectWS } from '@/utils/websocket'

// 登录态建立 WebSocket（消息实时推送）
onMounted(() => {
  if (localStorage.getItem('token')) {
    connectWS()
  }
})
</script>
