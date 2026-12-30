<template>
  <div class="two-column-workspace">
    <aside class="two-column-sidebar" :aria-label="sidebarLabel">
      <div class="two-column-sticky">
        <slot name="sidebar" />
      </div>
    </aside>

    <div class="two-column-main">
      <slot />
    </div>
  </div>
</template>

<script setup>
defineProps({
  sidebarLabel: { type: String, default: '侧边导航' },
})
</script>

<style scoped>
.two-column-workspace {
  flex: 1;
  min-height: var(--workspace-viewport-height);
  display: grid;
  grid-template-columns: clamp(220px, 18vw, 260px) minmax(0, 1fr);
  gap: var(--space-lg);
  align-items: stretch;
}

/* 外层负责 stretch 等高对齐（底部与右栏平齐不悬空），严禁与 position: sticky 混写在同一元素。 */
.two-column-sidebar {
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: var(--card-radius);
  padding: var(--space-xl);
  box-shadow: var(--shadow-card);
}

/* 内层独立容器自然高度，滚动时始终吸顶停留在视口内。 */
.two-column-sticky {
  position: sticky;
  top: calc(var(--nav-height) + var(--workspace-padding) + var(--space-xl));
}

.two-column-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

@media (max-width: 960px) {
  .two-column-workspace {
    grid-template-columns: 1fr;
    min-height: auto;
  }

  .two-column-sticky {
    position: static;
  }
}
</style>
