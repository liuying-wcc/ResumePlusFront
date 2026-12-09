<template>
  <AppBox class="resume-photo-upload">
    <el-upload ref="uploader" accept="image/jpeg,image/png,image/webp" :auto-upload="false" :show-file-list="false" :disabled="uploading || !resumeId" :on-change="uploadPhoto">
      <el-button :loading="uploading" :disabled="!resumeId">{{ modelValue ? '更换照片' : '上传照片' }}</el-button>
    </el-upload>
    <el-button v-if="modelValue" :disabled="uploading" @click="$emit('update:modelValue', '')">移除照片</el-button>
    <el-image fit="cover" :data-image-source="resumePhotoUrl(modelValue)" v-if="modelValue" :src="resumePhotoUrl(modelValue)" alt="当前简历照片" class="photo-preview" />
    <el-text class="component-text" tag="p">JPG、PNG、WebP，最大 2MB；独立于账号头像保存。</el-text>
  </AppBox>
</template>
<script setup>
import { ref, onBeforeUnmount } from 'vue'
import { ElMessage } from 'element-plus'
import request from '@/api/request'
import { resumePhotoUrl } from '@/utils/resumePhoto'
import { normalizeImageFile } from '@/components/base/imageFiles'
const props = defineProps({ modelValue: { type: String, default: '' }, resumeId: [Number, String] })
const emit = defineEmits(['update:modelValue'])
const uploader = ref(null)
const uploading = ref(false)
let disposed = false
onBeforeUnmount(() => { disposed = true })
async function uploadPhoto(uploadFile) {
  const file = uploadFile.raw
  if (!file || uploading.value || !props.resumeId) return
  const resumeId = props.resumeId
  uploading.value = true
  try {
    const normalized = await normalizeImageFile(file)
    const form = new FormData(); form.append('file', normalized, 'resume-photo.png')
    const result = await request.post(`/applicant/resumes/${resumeId}/photo`, form)
    if (result.code !== 200) throw new Error(result.message || '上传失败')
    if (!disposed && props.resumeId === resumeId) emit('update:modelValue', result.data.url)
  } catch (error) { if (!disposed) ElMessage.error(error.message || '上传失败') }
  finally { uploading.value = false; uploader.value?.clearFiles() }
}
</script>
<style scoped>
.resume-photo-upload { display:flex; flex-wrap:wrap; align-items:center; gap:12px; }
.resume-photo-upload p { width:100%; margin:0; color:var(--color-text-secondary); font-size:12px; }
.photo-preview { width:64px; height:80px; object-fit:cover; border-radius:4px; }
</style>
