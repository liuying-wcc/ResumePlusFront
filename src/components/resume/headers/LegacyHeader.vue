<template>
  <AppBox as="header" class="resume-header" :class="[`header-${headerStyle}`, `photo-${options.photoPosition || 'none'}`]" :style="{ '--resume-gradient-end': options.gradientEnd }">
    <el-image fit="cover" :data-image-source="photo" v-if="photo && !photoFailed && options.photoPosition && options.photoPosition !== 'none'" :src="photo" alt="简历照片" class="resume-photo" :class="{ circular: options.photoShape === 'circle' }" @error="photoFailed = true" />
    <AppBox class="resume-identity">
      <AppHeading as="h1" class="resume-name">{{ basic.name || (en ? 'Your name' : '你的姓名') }}</AppHeading>
      <el-text tag="p" v-if="intent.position" class="component-text resume-position">{{ intent.position }}</el-text>
      <el-text tag="p" v-if="intentDetails" class="component-text resume-intent">{{ intentDetails }}</el-text>
    </AppBox>
    <el-text tag="address" v-if="contacts.length" class="component-text resume-contact">
      <el-text v-for="contact in contacts" :key="contact.label" class="component-text resume-contact-item"><el-text class="component-text contact-label">{{ contact.label }}</el-text>{{ contact.value }}</el-text>
    </el-text>
  </AppBox>
</template>
<script setup>
import { computed, ref, watch } from 'vue'
import { resumePhotoUrl } from '@/utils/resumePhoto'
const props = defineProps({ basic: { type: Object, default: () => ({}) }, headerStyle: { type: String, default: 'split' }, options: { type: Object, default: () => ({}) }, language: String })
const photo = computed(() => resumePhotoUrl(props.basic.photoUrl))
const photoFailed = ref(false)
watch(photo, () => { photoFailed.value = false })
const en = computed(() => props.language === 'en')
const intent = computed(() => props.basic.intent || {})
const intentDetails = computed(() => [intent.value.city, intent.value.salary, intent.value.status].filter(Boolean).join(' · '))
const contacts = computed(() => [{ label: en.value ? 'Phone' : '电话', value: props.basic.phone }, { label: en.value ? 'Email' : '邮箱', value: props.basic.email }, { label: en.value ? 'Location' : '城市', value: props.basic.location }].filter(x => x.value))
</script>
