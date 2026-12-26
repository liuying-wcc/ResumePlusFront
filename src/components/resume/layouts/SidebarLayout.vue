<template>
  <AppBox as="aside" class="resume-sidebar">
    <ResumeHeader :basic="data.basic" :header-style="config.headerStyle" :options="config.options" :language="config.options.labelLanguage" />
    <ResumeSuggestionBlock
      v-if="basicSuggestion"
      :card="basicSuggestion.card"
      :original="basicSuggestion.original"
      :title="basicSuggestion.title"
      :config="config"
      :locked="suggestionLocked"
    />
  </AppBox>
  <AppBox class="resume-main"
    ><ResumeSections
      :data="data"
      :config="config"
      :types="config.sectionOrder"
      :suggestions="suggestions"
      :suggestion-locked="suggestionLocked"
  /></AppBox>
</template>
<script setup>
import { computed } from 'vue'
import { reviewGroups } from '@/templates/content'
import ResumeHeader from '../ResumeHeader.vue'
import ResumeSections from '@/components/share/ResumeSections.vue'
import ResumeSuggestionBlock from '@/components/share/ResumeSuggestionBlock.vue'

const props = defineProps({
  data: Object,
  config: Object,
  suggestions: { type: Array, default: () => [] },
  suggestionLocked: Boolean,
})

const basicSuggestion = computed(() => {
  if (!props.suggestions.length || !Array.isArray(props.data?.content)) return null
  return (
    reviewGroups(props.data.content, props.suggestions).find(
      (group) => group.card && !group.stale && (group.original?.moduleType === 1 || group.card.moduleType === 1),
    ) || null
  )
})
</script>
