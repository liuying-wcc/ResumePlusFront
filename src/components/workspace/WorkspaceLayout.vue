<template>
  <div class="workspace-shell-page">
    <WorkspaceNav />
    <main class="workspace-body">
      <slot>
        <RouterView v-slot="{ Component, route }">
          <Transition name="panel-fade" mode="out-in">
            <component :is="Component" :key="workspaceRouteKey(route)" />
          </Transition>
        </RouterView>
      </slot>
    </main>
    <footer class="workspace-page-footer">
      <span class="footer-brand">ResumePlus</span>
      <span class="footer-subtitle">{{ footerNote }}</span>
    </footer>
  </div>
</template>

<script setup>
import WorkspaceNav from './WorkspaceNav.vue'

defineProps({
  footerNote: { type: String, default: '个人求职工作台' },
})

function workspaceRouteKey(route) {
  if (route.path.startsWith('/settings')) return 'settings'
  if (route.path.startsWith('/jobs')) return 'jobs'
  return route.path
}
</script>

<style scoped>
.workspace-shell-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--workspace-background);
  color: var(--color-text);
}

.workspace-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: var(--workspace-padding) var(--workspace-inline-padding);
}

.workspace-page-footer {
  height: var(--footer-height);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--workspace-inline-padding);
  background: var(--color-surface);
  border-top: 1px solid var(--color-border);
  font-size: var(--font-size-description);
}

.footer-brand {
  font-weight: 700;
  color: var(--color-primary-hover);
}

.footer-subtitle {
  color: var(--color-text-muted);
}
</style>
