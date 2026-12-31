<template>
  <EntryCardList
    title="工作经历"
    add-label="添加工作经历"
    empty-item-title="未填写公司"
    pick-category="work"
    :items="items"
    :summary-title="summaryTitle"
    :summary-sub="summarySub"
    @add="addItem"
    @remove="removeItem"
    @reorder="reorderItems"
    @pick-material="emit('pick-material', $event)"
  >
    <template #default="{ item, index }">
      <ExperienceFields :item="item" @patch="patchItem(index, $event)" />
    </template>
  </EntryCardList>
</template>

<script setup>
import { computed } from 'vue'
import { useEditorStore } from '@/stores/editor'
import { MODULE_TYPE, createWorkItem } from '@/models/resume'
import { formatProfilePeriod } from '@/models/profileItem'
import ExperienceFields from '@/components/resume-fields/ExperienceFields.vue'
import EntryCardList from './EntryCardList.vue'

const emit = defineEmits(['pick-material'])
const store = useEditorStore()
const items = computed(() => store.modules[MODULE_TYPE.WORK]?.items || [])

const summaryTitle = (item) => [item.company, item.role].filter(Boolean).join(' · ')
const summarySub = (item) =>
  [item.department, formatProfilePeriod(item)].filter(Boolean).join(' · ')

function patchItem(idx, patch) {
  const target = store.modules[MODULE_TYPE.WORK]?.items?.[idx]
  if (target) Object.assign(target, patch)
}

function addItem() {
  const mod = store.modules[MODULE_TYPE.WORK]
  if (!mod) return
  if (!Array.isArray(mod.items)) mod.items = []
  mod.items.push(createWorkItem())
}

function removeItem(idx) {
  store.modules[MODULE_TYPE.WORK]?.items?.splice(idx, 1)
}

function reorderItems(nextItems) {
  const mod = store.modules[MODULE_TYPE.WORK]
  if (mod) mod.items = nextItems
}
</script>
