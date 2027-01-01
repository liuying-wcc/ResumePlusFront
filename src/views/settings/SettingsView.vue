<template>
  <TwoColumnWorkspaceLayout :sidebar-label="SETTINGS_TERMS.title">
    <template #sidebar>
      <div class="sidebar-header">
        <h1 class="sidebar-title">{{ SETTINGS_TERMS.title }}</h1>
      </div>
      <nav class="sidebar-nav" :aria-label="SETTINGS_TERMS.title">
        <RouterLink
          v-for="item in navItems"
          :key="item.path"
          :to="item.path"
          class="sidebar-link"
        >
          <span>{{ item.label }}</span>
          <el-icon class="link-arrow" aria-hidden="true"><ArrowRight /></el-icon>
        </RouterLink>
      </nav>
    </template>

    <section class="settings-main" aria-label="设置内容">
      <RouterView v-slot="{ Component, route }">
        <Transition name="panel-fade" mode="out-in">
          <component :is="Component" :key="route.path" />
        </Transition>
      </RouterView>
    </section>
  </TwoColumnWorkspaceLayout>
</template>

<script setup>
import { ArrowRight } from '@element-plus/icons-vue'
import TwoColumnWorkspaceLayout from '@/components/workspace/TwoColumnWorkspaceLayout.vue'
import { SETTINGS_TERMS } from '@/constants/terms'

const navItems = [
  { path: '/settings/profile', label: SETTINGS_TERMS.profile },
  { path: '/settings/templates', label: SETTINGS_TERMS.templates },
  { path: '/settings/models', label: SETTINGS_TERMS.aiModels },
  { path: '/settings/usage', label: SETTINGS_TERMS.aiUsage },
]
</script>

<style scoped>
.sidebar-header {
  padding-bottom: var(--space-lg);
  margin-bottom: var(--space-md);
  border-bottom: 1px solid var(--color-border);
}

.sidebar-title {
  margin: 0;
  font-size: var(--font-size-section);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.sidebar-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--control-height);
  padding: 0 var(--space-md);
  border-radius: var(--button-radius);
  text-decoration: none;
  color: var(--color-text-secondary);
  font-size: var(--font-size-body);
  font-weight: 500;
  transition:
    background-color var(--duration-fast),
    color var(--duration-fast);
}

.sidebar-link:hover {
  background: var(--color-row-hover);
  color: var(--color-text);
}

.link-arrow {
  opacity: 0;
  font-size: var(--font-size-caption);
  transition: opacity var(--duration-fast);
}

.sidebar-link.router-link-active {
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-weight: 600;
}

.sidebar-link.router-link-active .link-arrow {
  opacity: 1;
}

.settings-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

@media (max-width: 960px) {
  .sidebar-nav {
    flex-direction: row;
    flex-wrap: wrap;
  }

  .link-arrow {
    display: none;
  }
}
</style>
