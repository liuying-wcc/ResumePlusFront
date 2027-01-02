<template>
  <div class="rich-list-form">
    <ModuleFormHeader
      :title="title"
      :pick-category="pickCategory"
      @pick-material="emit('pick-material', $event)"
    >
      <template #actions>
        <span v-if="items.length > 1" class="list-drag-hint">可拖动排序</span>
        <el-button size="small" :icon="Plus" @click="addItem">{{ addLabel }}</el-button>
      </template>
    </ModuleFormHeader>

    <BulletRichList
      v-if="items.length"
      ref="listRef"
      :model-value="items"
      :title="title"
      :placeholder="placeholder"
      :plain="plain"
      hide-header
      @update:model-value="updateItems"
    />

    <div v-else class="empty-module-box">
      <p class="empty-module-text">暂无{{ title }}（空白模块不会显示在预览或导出的 PDF 中）</p>
      <div class="empty-module-actions">
        <el-button size="small" :icon="Plus" @click="addItem">{{ addLabel }}</el-button>
        <el-button
          v-if="pickCategory"
          size="small"
          type="primary"
          plain
          @click="emit('pick-material', pickCategory)"
        >
          从基础简历选取
        </el-button>
      </div>
    </div>

    <p v-if="hint" class="form-hint">{{ hint }}</p>
  </div>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { useEditorStore } from '@/stores/editor'
import { createRichItem } from '@/models/resume'
import BulletRichList from '@/components/profile/BulletRichList.vue'
import ModuleFormHeader from './ModuleFormHeader.vue'

const props = defineProps({
  moduleType: { type: Number, required: true },
  title: { type: String, required: true },
  addLabel: { type: String, default: '添加条目' },
  pickCategory: { type: String, default: '' },
  placeholder: { type: String, default: '输入正文内容…' },
  hint: { type: String, default: '' },
  plain: { type: Boolean, default: false },
})

const emit = defineEmits(['pick-material'])

const store = useEditorStore()
const listRef = ref(null)

const items = computed(() => store.modules[props.moduleType]?.items || [])

function updateItems(next) {
  const mod = store.modules[props.moduleType]
  if (!mod) return
  mod.items = (next || []).map((entry) => {
    // 保留无 id 已有对象引用以维持 BulletRichList WeakMap 稳定拖拽键
    if (entry && typeof entry === 'object' && !('id' in entry)) {
      return entry
    }
    return createRichItem(entry?.content || '')
  })
}

async function addItem() {
  if (items.value.length && listRef.value) {
    listRef.value.addItem()
    return
  }
  const mod = store.modules[props.moduleType]
  if (!mod) return
  if (!Array.isArray(mod.items)) mod.items = []
  mod.items.push(createRichItem(''))
  await nextTick()
}
</script>

<style scoped>
.rich-list-form {
  display: flex;
  flex-direction: column;
}
.empty-module-box {
  padding: var(--space-2xl) var(--space-lg);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--card-radius);
  background: var(--color-background);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-md);
  text-align: center;
}
.empty-module-text {
  margin: 0;
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
}
.empty-module-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-sm);
}
.form-hint {
  margin: var(--space-md) 0 0;
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
  line-height: 1.6;
}
</style>
