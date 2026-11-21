<template>
  <el-form label-position="top" class="module-form">
    <div class="form-grid">
      <el-form-item label="姓名">
        <el-input v-model="m.name" autocomplete="name" placeholder="姓名" />
      </el-form-item>
      <el-form-item label="电话">
        <el-input v-model="m.phone" type="tel" autocomplete="tel" placeholder="电话" />
      </el-form-item>
      <el-form-item label="邮箱">
        <el-input v-model="m.email" type="email" autocomplete="email" placeholder="邮箱" />
      </el-form-item>
      <el-form-item label="现居城市">
        <el-input v-model="m.location" placeholder="现居城市" />
      </el-form-item>
    </div>

    <el-divider content-position="center">求职意向</el-divider>

    <div class="form-grid">
      <el-form-item label="当前状态">
        <el-popover v-model:visible="statusVisible" trigger="click" placement="bottom-start" :width="360" :popper-style="{ maxWidth: 'calc(100vw - 24px)' }">
          <template #reference>
            <button
              type="button"
              class="status-trigger"
              :class="{ selected: intent.status }"
              :aria-expanded="statusVisible"
              aria-haspopup="dialog"
              aria-label="当前状态"
            >
              <span>{{ intent.status || '选择当前状态' }}</span>
              <el-icon><ArrowDown /></el-icon>
            </button>
          </template>
          <div class="status-options" role="group" aria-label="当前状态">
            <button
              v-for="status in statusOptions"
              :key="status"
              type="button"
              class="status-chip"
              :class="{ active: intent.status === status }"
              :aria-pressed="intent.status === status"
              @click="selectStatus(status)"
            >
              {{ status }}
              <el-icon v-if="intent.status === status"><Check /></el-icon>
            </button>
          </div>
        </el-popover>
      </el-form-item>
      <el-form-item label="意向城市">
        <el-input v-model="intent.city" placeholder="意向城市" />
      </el-form-item>
      <el-form-item label="期望岗位">
        <el-input v-model="intent.position" placeholder="期望岗位" />
      </el-form-item>
      <el-form-item label="期望薪资">
        <el-input v-model="intent.salary" placeholder="15k-25k / 面议" />
      </el-form-item>
    </div>
  </el-form>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ArrowDown, Check } from '@element-plus/icons-vue'
import { useEditorStore } from '@/stores/editor'

const store = useEditorStore()

const statusVisible = ref(false)
const m = computed(() => store.modules['1'] || {})
const intent = computed(() => m.value.intent || {})
const statusOptions = [
  '在职', '离职', '应届生', '在职，正在找工作', '待业', '在读',
  '应届毕业生', '离职，随时到岗', '在校生', '随时到岗',
  '正在找工作', '求职中', '实习中', '在职，考虑机会', '在职，月内到岗',
]

function selectStatus(status) {
  intent.value.status = status
  statusVisible.value = false
}
</script>

<style scoped>
.module-form {
  padding-top: 4px;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 16px;
}
.form-grid :deep(.el-form-item) {
  min-width: 0;
  margin-bottom: 18px;
}
.form-grid :deep(.el-input) {
  width: 100%;
}
.status-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: 40px;
  padding: 8px 12px;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text-muted);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.status-trigger span {
  min-width: 0;
  overflow-wrap: anywhere;
}
.status-trigger.selected {
  color: var(--color-text);
}
.status-trigger:hover {
  border-color: var(--color-primary);
}
.status-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.status-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 32px;
  padding: 5px 10px;
  border: 1px solid var(--color-border-strong);
  border-radius: 20px;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: 13px;
  white-space: nowrap;
  cursor: pointer;
}
.status-chip:hover,
.status-chip.active {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  color: var(--color-primary);
}
.status-trigger:focus-visible,
.status-chip:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
@container resume-form (max-width: 440px) {
  .form-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
