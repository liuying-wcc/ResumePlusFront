<template>
  <AppBox as="header" class="resume-header reference-header" data-resume-block="header" :class="[`reference-${variant}`, { 'with-photo': photo && !failed }]" :style="{ '--gradient-end': options.gradientEnd || '#BB7A95' }">
    <AppBox class="header-art" aria-hidden="true"></AppBox>
    <el-image fit="cover" :data-image-source="photo" v-if="photo && !failed" :src="photo" class="reference-photo" :class="{ round: variant === 'wave-portrait' }" alt="简历照片" @error="failed = true" />
    <AppBox class="reference-identity"><AppHeading as="h1" class="resume-name">{{ basic.name || (en ? 'Your name' : '你的姓名') }}</AppHeading><el-text tag="p" v-if="basic.intent?.position" class="component-text reference-position">{{ basic.intent.position }}</el-text>
      <el-text tag="address" class="component-text reference-contacts"><el-text class="component-text" v-for="item in contacts" :key="item">{{ item }}</el-text></el-text>
    </AppBox>
  </AppBox>
</template>
<script setup>
import { computed, ref, watch } from 'vue'
import { resumePhotoUrl } from '@/utils/resumePhoto'
const props = defineProps({ basic: { type: Object, default: () => ({}) }, options: { type: Object, default: () => ({}) }, language: String, variant: String })
const en = computed(() => props.language === 'en')
const photo = computed(() => props.variant === 'compact-centered' ? '' : resumePhotoUrl(props.basic.photoUrl))
const failed = ref(false)
watch(photo, () => { failed.value = false })
const contacts = computed(() => [props.basic.phone, props.basic.email, props.basic.location].filter(Boolean))
</script>
