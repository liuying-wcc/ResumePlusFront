import { nextTick, onBeforeUnmount, ref } from 'vue'

const DRAG_THRESHOLD_PX = 5
const AUTO_SCROLL_EDGE_PX = 76
const AUTO_SCROLL_STEP_PX = 10
const IGNORE_SELECTOR = 'input, textarea, select, [contenteditable="true"], [data-drag-ignore], .el-button'

/**
 * 纯函数：根据当前指针纵坐标与移动方向，计算拖拽项应当交换到的目标索引。
 * 仅在“指针移动方向与目标中线穿越方向一致”时换位，彻底避免不同高度卡片来回抖动。
 */
export function computeLiveSwapIndex(currentIdx, rects, clientY, moveDeltaY) {
  if (currentIdx < 0 || !Array.isArray(rects) || rects.length < 2) return currentIdx
  if (moveDeltaY > 0) {
    let targetIdx = currentIdx
    for (let i = currentIdx + 1; i < rects.length; i += 1) {
      const mid = rects[i].top + rects[i].height / 2
      if (clientY > mid) {
        targetIdx = i
      } else {
        break
      }
    }
    return targetIdx
  }
  if (moveDeltaY < 0) {
    let targetIdx = currentIdx
    for (let i = currentIdx - 1; i >= 0; i -= 1) {
      const mid = rects[i].top + rects[i].height / 2
      if (clientY < mid) {
        targetIdx = i
      } else {
        break
      }
    }
    return targetIdx
  }
  return currentIdx
}

/**
 * 纯函数：把数组元素从 fromIdx 移动到 toIdx，返回新数组（原数组不变）。
 */
export function reorderArray(list, fromIdx, toIdx) {
  if (!Array.isArray(list)) return []
  if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= list.length || toIdx >= list.length) {
    return [...list]
  }
  const next = [...list]
  const [moved] = next.splice(fromIdx, 1)
  next.splice(toIdx, 0, moved)
  return next
}

/**
 * 判断按下事件目标是否应忽略拖拽（输入框、富文本、操作按钮等交互控件）。
 */
export function shouldIgnoreDragTarget(target) {
  if (!target || typeof target.closest !== 'function') return false
  if (target.closest('[data-drag-handle]')) return false
  return Boolean(target.closest(IGNORE_SELECTOR))
}

/**
 * 全站通用全行 Pointer Events 实时拖拽排序 Composable：
 * - 整条卡片/预览行均可作为抓握热区，自动避让内部按钮/输入框/富文本编辑区；
 * - 超过 5px 位移才激活拖拽，轻点不误触，激活后自动屏蔽松手 click；
 * - 真实卡片随指针流畅跟随（translateY），越过相邻项中线即时重排并由 TransitionGroup FLIP 平滑让位；
 * - 支持 Esc 取消回滚、视口边缘自动微滚动、松手一次性提交。
 */
export function useDragReorder() {
  const draggingKey = ref(null)
  const offsetY = ref(0)

  let pending = null
  let active = null
  let suppressClickUntil = 0
  let scrollRafId = 0

  function stopAutoScroll() {
    if (scrollRafId) {
      window.cancelAnimationFrame(scrollRafId)
      scrollRafId = 0
    }
  }

  function cleanupWindowListeners() {
    stopAutoScroll()
    window.removeEventListener('pointermove', onWindowPointerMove)
    window.removeEventListener('pointerup', onWindowPointerUp)
    window.removeEventListener('pointercancel', onWindowPointerCancel)
    window.removeEventListener('keydown', onWindowKeyDown)
    document.body.classList.remove('is-drag-sorting')
  }

  function reset() {
    if (active) {
      const draggedEl = findDraggedElement(active.containerEl, active.key)
      if (draggedEl) draggedEl.style.transform = ''
    }
    cleanupWindowListeners()
    pending = null
    active = null
    draggingKey.value = null
    offsetY.value = 0
  }

  function isDragging(key) {
    return draggingKey.value != null && String(draggingKey.value) === String(key)
  }

  /** 判断刚结束的动作是否为拖拽（用于点击展开/切换事件中防误触） */
  function wasRecentlyDragging() {
    return Date.now() < suppressClickUntil
  }

  function rowClasses(key, enabled = true) {
    const selfDragging = isDragging(key)
    return {
      'is-drag-enabled': Boolean(enabled),
      'is-dragging': selfDragging,
    }
  }

  function rowStyle(key) {
    if (!isDragging(key)) return undefined
    return {
      transform: `translate3d(0, ${Math.round(offsetY.value)}px, 0)`,
    }
  }

  function collectSiblingElements(containerEl) {
    if (!containerEl) return []
    return Array.from(containerEl.children).filter((el) => el.hasAttribute('data-drag-key'))
  }

  function findDraggedElement(containerEl, key) {
    const keyStr = String(key)
    return collectSiblingElements(containerEl).find((el) => el.getAttribute('data-drag-key') === keyStr) || null
  }

  function getElementTranslateY(el) {
    const tf = window.getComputedStyle(el).transform
    if (!tf || tf === 'none') return 0
    const match = tf.match(/matrix\([^,]+,[^,]+,[^,]+,[^,]+,[^,]+,\s*([^)]+)\)/)
    if (match) return Number.parseFloat(match[1]) || 0
    const match3d = tf.match(/matrix3d\((?:[^,]+,){13}\s*([^,]+),/)
    if (match3d) return Number.parseFloat(match3d[1]) || 0
    return 0
  }

  function updateOffsetForClientY(clientY) {
    if (!active) return
    const draggedEl = findDraggedElement(active.containerEl, active.key)
    if (!draggedEl) return
    const currentRect = draggedEl.getBoundingClientRect()
    const layoutTop = currentRect.top - getElementTranslateY(draggedEl)
    const desiredVisualTop = clientY - active.pointerOffsetInItem
    const nextOffset = desiredVisualTop - layoutTop
    offsetY.value = nextOffset
    draggedEl.style.transform = `translate3d(0, ${Math.round(nextOffset)}px, 0)`
  }

  function maybeSwapAt(clientY, moveDeltaY) {
    if (!active || active.swapping) return
    const items = active.getItems()
    const keyStr = String(active.key)
    const currentIdx = items.findIndex((item, idx) => String(active.getKey(item, idx)) === keyStr)
    if (currentIdx < 0) return

    const siblingEls = collectSiblingElements(active.containerEl)
    if (siblingEls.length !== items.length) return
    const rects = siblingEls.map((el) => el.getBoundingClientRect())

    const nextIdx = computeLiveSwapIndex(currentIdx, rects, clientY, moveDeltaY)
    if (nextIdx === currentIdx) return

    const nextOrder = reorderArray(items, currentIdx, nextIdx)
    active.swapping = true
    active.moved = true
    active.onPreviewOrder(nextOrder, currentIdx, nextIdx)

    nextTick(() => {
      if (!active) return
      active.swapping = false
      updateOffsetForClientY(active.lastClientY)
    })
  }

  function scheduleAutoScroll() {
    if (!active || scrollRafId) return
    const step = () => {
      scrollRafId = 0
      if (!active) return
      const y = active.lastClientY
      let delta = 0
      if (y < AUTO_SCROLL_EDGE_PX) {
        delta = -AUTO_SCROLL_STEP_PX
      } else if (y > window.innerHeight - AUTO_SCROLL_EDGE_PX) {
        delta = AUTO_SCROLL_STEP_PX
      }
      if (delta !== 0) {
        window.scrollBy(0, delta)
        updateOffsetForClientY(active.lastClientY)
        maybeSwapAt(active.lastClientY, delta)
        scrollRafId = window.requestAnimationFrame(step)
      }
    }
    scrollRafId = window.requestAnimationFrame(step)
  }

  function activateDrag(event) {
    if (!pending) return
    const rowEl = pending.rowEl
    const containerEl = rowEl.parentElement
    if (!containerEl) {
      reset()
      return
    }
    const rect = rowEl.getBoundingClientRect()
    const initialItems = [...pending.getItems()]
    active = {
      key: pending.key,
      containerEl,
      pointerOffsetInItem: pending.startY - rect.top,
      lastClientY: event.clientY,
      initialOrder: initialItems,
      initialKeyOrder: initialItems.map((item, idx) => String(pending.getKey(item, idx))),
      moved: false,
      swapping: false,
      getItems: pending.getItems,
      getKey: pending.getKey,
      onPreviewOrder: pending.onPreviewOrder,
      onCommit: pending.onCommit,
      onCancel: pending.onCancel,
    }
    pending = null
    draggingKey.value = active.key
    offsetY.value = event.clientY - (rect.top + active.pointerOffsetInItem)
    document.body.classList.add('is-drag-sorting')
  }

  function onWindowPointerMove(event) {
    if (pending) {
      const dx = event.clientX - pending.startX
      const dy = event.clientY - pending.startY
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return
      activateDrag(event)
    }
    if (!active) return
    event.preventDefault()
    const moveDeltaY = event.clientY - active.lastClientY
    active.lastClientY = event.clientY
    updateOffsetForClientY(event.clientY)
    maybeSwapAt(event.clientY, moveDeltaY)
    scheduleAutoScroll()
  }

  function finishDrag(cancelled) {
    if (!active) {
      reset()
      return
    }
    const session = active
    suppressClickUntil = Date.now() + 260
    reset()

    if (cancelled) {
      if (session.moved) {
        if (session.onCancel) {
          session.onCancel(session.initialOrder)
        } else {
          session.onPreviewOrder(session.initialOrder, -1, -1)
        }
      }
      return
    }

    const finalItems = [...session.getItems()]
    const finalKeys = finalItems.map((item, idx) => String(session.getKey(item, idx)))
    const changed =
      finalKeys.length === session.initialKeyOrder.length &&
      finalKeys.some((key, idx) => key !== session.initialKeyOrder[idx])

    if (changed && session.onCommit) {
      session.onCommit(finalItems, session.initialOrder)
    }
  }

  function onWindowPointerUp() {
    finishDrag(false)
  }

  function onWindowPointerCancel() {
    finishDrag(true)
  }

  function onWindowKeyDown(event) {
    if (event.key === 'Escape' && (active || pending)) {
      event.preventDefault()
      finishDrag(true)
    }
  }

  /**
   * 绑定在每条可拖拽元素的 @pointerdown 上。
   * @param {PointerEvent} event
   * @param {string|number} key 当前条目唯一 key
   * @param {object} config
   * @param {boolean} [config.enabled=true] 是否允许拖拽
   * @param {() => Array} config.getItems 获取当前列表数组
   * @param {(item: any, idx: number) => string|number} [config.getKey] 获取唯一 key
   * @param {(nextItems: Array, fromIdx: number, toIdx: number) => void} config.onPreviewOrder 拖拽中实时更新顺序
   * @param {(finalItems: Array, initialItems: Array) => void} [config.onCommit] 松手后持久化回调
   * @param {(initialItems: Array) => void} [config.onCancel] 按 Esc 取消时还原回调
   */
  function onPointerDown(event, key, config) {
    if (!config?.enabled) return
    if (event.button !== 0) return
    if (shouldIgnoreDragTarget(event.target)) return

    const rowEl = event.currentTarget?.closest?.('[data-drag-key]') || event.currentTarget
    if (!rowEl) return

    pending = {
      key,
      rowEl,
      startX: event.clientX,
      startY: event.clientY,
      getItems: config.getItems,
      getKey: config.getKey || ((item) => item.id),
      onPreviewOrder: config.onPreviewOrder,
      onCommit: config.onCommit,
      onCancel: config.onCancel,
    }

    window.addEventListener('pointermove', onWindowPointerMove, { passive: false })
    window.addEventListener('pointerup', onWindowPointerUp)
    window.addEventListener('pointercancel', onWindowPointerCancel)
    window.addEventListener('keydown', onWindowKeyDown)
  }

  onBeforeUnmount(() => {
    reset()
  })

  return {
    draggingKey,
    offsetY,
    isDragging,
    wasRecentlyDragging,
    rowClasses,
    rowStyle,
    onPointerDown,
    reset,
  }
}
