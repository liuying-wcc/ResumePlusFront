<template>
  <EntryCardList
    title="教育经历"
    add-label="添加教育经历"
    empty-item-title="未填写学校"
    pick-category="education"
    :items="items"
    :summary-title="summaryTitle"
    :summary-sub="summarySub"
    @add="addItem"
    @remove="removeItem"
    @reorder="reorderItems"
    @pick-material="emit('pick-material', $event)"
  >
    <template #default="{ item, index }">
      <EducationFields
        :item="item"
        :degree-options="degreeOptions"
        :study-type-options="studyTypeOptions"
        @patch="patchItem(index, $event)"
      />
    </template>
  </EntryCardList>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useEditorStore } from '@/stores/editor'
import { useEnumsStore } from '@/stores/enums'
import { MODULE_TYPE, createEducationItem } from '@/models/resume'
import { formatProfilePeriod } from '@/models/profileItem'
import EducationFields from '@/components/resume-fields/EducationFields.vue'
import EntryCardList from './EntryCardList.vue'

const emit = defineEmits(['pick-material'])
const store = useEditorStore()
const enumsStore = useEnumsStore()

const items = computed(() => store.modules[MODULE_TYPE.EDUCATION]?.items || [])
const degreeOptions = computed(() => enumsStore.optionsOf('degrees'))
const studyTypeOptions = computed(() => enumsStore.optionsOf('study-types'))

onMounted(() => {
  void enumsStore.ensureMany(['degrees', 'study-types'])
})

const summaryTitle = (item) => [item.school, item.major].filter(Boolean).join(' · ')
const summarySub = (item) =>
  [item.degree, item.studyType, formatProfilePeriod(item)].filter(Boolean).join(' · ')

function patchItem(idx, patch) {
  const target = store.modules[MODULE_TYPE.EDUCATION]?.items?.[idx]
  if (target) Object.assign(target, patch)
}

function addItem() {
  const mod = store.modules[MODULE_TYPE.EDUCATION]
  if (!mod) return
  if (!Array.isArray(mod.items)) mod.items = []
  mod.items.push(createEducationItem())
}

function removeItem(idx) {
  store.modules[MODULE_TYPE.EDUCATION]?.items?.splice(idx, 1)
}

function reorderItems(nextItems) {
  const mod = store.modules[MODULE_TYPE.EDUCATION]
  if (mod) mod.items = nextItems
}
</script>
