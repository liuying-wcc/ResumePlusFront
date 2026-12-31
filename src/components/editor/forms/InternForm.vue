<template>
  <EntryCardList
    title="实习经历"
    add-label="添加实习经历"
    empty-item-title="未填写实习公司"
    pick-category="intern"
    :items="items"
    :summary-title="summaryTitle"
    :summary-sub="summarySub"
    @add="addItem"
    @remove="removeItem"
    @reorder="reorderItems"
    @pick-material="emit('pick-material', $event)"
  >
    <template #default="{ item, index }">
      <ExperienceFields :item="item" is-intern @patch="patchItem(index, $event)" />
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
const items = computed(() => store.modules[MODULE_TYPE.INTERN]?.items || [])

const summaryTitle = (item) => [item.company, item.role].filter(Boolean).join(' · ')
const summarySub = (item) =>
  [item.department, formatProfilePeriod(item)].filter(Boolean).join(' · ')

function patchItem(idx, patch) {
  const target = store.modules[MODULE_TYPE.INTERN]?.items?.[idx]
  if (target) Object.assign(target, patch)
}

function addItem() {
  const mod = store.modules[MODULE_TYPE.INTERN]
  if (!mod) return
  if (!Array.isArray(mod.items)) mod.items = []
  mod.items.push(createWorkItem())
}

function removeItem(idx) {
  store.modules[MODULE_TYPE.INTERN]?.items?.splice(idx, 1)
}

function reorderItems(nextItems) {
  const mod = store.modules[MODULE_TYPE.INTERN]
  if (mod) mod.items = nextItems
}
</script>
