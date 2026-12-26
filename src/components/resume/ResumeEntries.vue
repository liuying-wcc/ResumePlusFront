<template>
  <AppBox>
    <AppBox as="article" v-for="(item, index) in items" :key="index" class="resume-entry" data-resume-block="entry" :class="[{ 'has-date': dateRange(item.startDate, item.endDate, language) }, `entry-${kind}`]">
      <AppBox class="entry-content">
        <AppBox v-if="entryTitle(item) || dateRange(item.startDate, item.endDate, language)" class="entry-heading">
          <AppHeading as="h3" v-if="entryTitle(item)" class="entry-name">{{ entryTitle(item) }}</AppHeading>
          <el-text tag="p" v-if="dateRange(item.startDate, item.endDate, language)" class="component-text entry-date">{{ dateRange(item.startDate, item.endDate, language) }}</el-text>
        </AppBox>
        <el-text tag="p" v-if="entrySubtitle(item)" class="component-text entry-sub">{{ entrySubtitle(item) }}</el-text>
        <el-text tag="p" v-if="supportsExtras && item.url" class="component-text entry-url">{{ item.url }}</el-text>
        <div v-if="supportsExtras && hasRichText(item.description)" class="entry-desc rich-content" v-html="sanitizeHtml(item.description, true)"></div>
        <AppList v-if="supportsExtras && item.highlights?.length" class="entry-highlights"><AppListItem v-for="(highlight, i) in item.highlights" :key="i">{{ highlight }}</AppListItem></AppList>
      </AppBox>
    </AppBox>
  </AppBox>
</template>
<script setup>
import { computed } from 'vue'
import { sanitizeHtml, hasRichText } from '@/utils/sanitize'
import { dateRange } from '@/templates/model'
const props = defineProps({ items: { type: Array, default: () => [] }, kind: String, language: String })
const supportsExtras = computed(() => props.kind !== 'edu')
const entryTitle = item => props.kind === 'work' ? item.company : props.kind === 'edu' ? item.school : item.name
const entrySubtitle = item => props.kind === 'work' ? item.position : props.kind === 'edu' ? [item.major, item.degree, item.studyType].filter(Boolean).join(' · ') : item.role
</script>
