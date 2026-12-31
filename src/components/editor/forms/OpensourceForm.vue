<template>
  <EntryCardList
    title="开源贡献"
    add-label="添加开源贡献"
    empty-item-title="未填写开源项目"
    pick-category="opensource"
    :items="items"
    :summary-title="summaryTitle"
    :summary-sub="summarySub"
    @add="addItem"
    @remove="removeItem"
    @reorder="reorderItems"
    @pick-material="emit('pick-material', $event)"
  >
    <template #default="{ item, index }">
      <OpensourceFields :item="item" @patch="patchItem(index, $event)" />
    </template>
  </EntryCardList>
</template>

<script setup>
import { computed } from 'vue'
import { useEditorStore } from '@/stores/editor'
import { MODULE_TYPE, createOpensourceItem } from '@/models/resume'
import OpensourceFields from '@/components/resume-fields/OpensourceFields.vue'
import EntryCardList from './EntryCardList.vue'

const emit = defineEmits(['pick-material'])
const store = useEditorStore()
const items = computed(() => store.modules[MODULE_TYPE.OPENSOURCE]?.items || [])

const summaryTitle = (item) => item.projectName || ''
const summarySub = (item) => item.date || ''

function patchItem(idx, patch) {
  const target = store.modules[MODULE_TYPE.OPENSOURCE]?.items?.[idx]
  if (target) Object.assign(target, patch)
}

function addItem() {
  const mod = store.modules[MODULE_TYPE.OPENSOURCE]
  if (!mod) return
  if (!Array.isArray(mod.items)) mod.items = []
  mod.items.push(createOpensourceItem())
}

function removeItem(idx) {
  store.modules[MODULE_TYPE.OPENSOURCE]?.items?.splice(idx, 1)
}

function reorderItems(nextItems) {
  const mod = store.modules[MODULE_TYPE.OPENSOURCE]
  if (mod) mod.items = nextItems
}
</script>
