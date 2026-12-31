<template>
  <EntryCardList
    title="项目经历"
    add-label="添加项目经历"
    empty-item-title="未填写项目"
    pick-category="project"
    :items="items"
    :summary-title="summaryTitle"
    :summary-sub="summarySub"
    @add="addItem"
    @remove="removeItem"
    @reorder="reorderItems"
    @pick-material="emit('pick-material', $event)"
  >
    <template #default="{ item, index }">
      <ProjectFields :item="item" @patch="patchItem(index, $event)" />
    </template>
  </EntryCardList>
</template>

<script setup>
import { computed } from 'vue'
import { useEditorStore } from '@/stores/editor'
import { MODULE_TYPE, createProjectItem } from '@/models/resume'
import { formatProfilePeriod } from '@/models/profileItem'
import ProjectFields from '@/components/resume-fields/ProjectFields.vue'
import EntryCardList from './EntryCardList.vue'

const emit = defineEmits(['pick-material'])
const store = useEditorStore()
const items = computed(() => store.modules[MODULE_TYPE.PROJECT]?.items || [])

const summaryTitle = (item) => [item.name, item.role].filter(Boolean).join(' · ')
const summarySub = (item) => formatProfilePeriod(item)

function patchItem(idx, patch) {
  const target = store.modules[MODULE_TYPE.PROJECT]?.items?.[idx]
  if (target) Object.assign(target, patch)
}

function addItem() {
  const mod = store.modules[MODULE_TYPE.PROJECT]
  if (!mod) return
  if (!Array.isArray(mod.items)) mod.items = []
  mod.items.push(createProjectItem())
}

function removeItem(idx) {
  store.modules[MODULE_TYPE.PROJECT]?.items?.splice(idx, 1)
}

function reorderItems(nextItems) {
  const mod = store.modules[MODULE_TYPE.PROJECT]
  if (mod) mod.items = nextItems
}
</script>
