import { ref, onMounted, onBeforeUnmount } from 'vue'
import { getUnreadCount } from '@/api/message'
import { connectWS, onWSMessage } from '@/utils/websocket'

/**
 * 导航未读徽标：拉取未读数 + 订阅 WebSocket 实时更新
 */
export function useMessageBadge() {
  const unread = ref(0)
  let off = null

  onMounted(async () => {
    connectWS()
    const res = await getUnreadCount()
    if (res.code === 200) unread.value = res.data
    off = onWSMessage((data) => {
      if (data.type === 'NEW_MESSAGE' && typeof data.unreadCount === 'number') {
        unread.value = data.unreadCount
      }
    })
  })

  onBeforeUnmount(() => {
    if (off) off()
  })

  return { unread }
}
