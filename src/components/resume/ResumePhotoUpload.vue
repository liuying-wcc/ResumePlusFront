<template>
  <div class="resume-photo-upload">
    <el-image
      v-if="modelValue"
      fit="cover"
      :data-image-source="resumePhotoUrl(modelValue)"
      :src="resumePhotoUrl(modelValue)"
      alt="当前简历照片"
      class="photo-preview"
    />
    <div class="photo-controls">
      <div class="photo-buttons">
        <el-upload
          ref="uploader"
          accept="image/jpeg,image/png,image/webp"
          :auto-upload="false"
          :show-file-list="false"
          :disabled="uploading || !resumeId"
          :on-change="uploadPhoto"
        >
          <el-button size="small" :loading="uploading" :disabled="!resumeId">
            {{ modelValue ? '更换照片' : '上传照片' }}
          </el-button>
        </el-upload>
        <el-button
          v-if="modelValue"
          size="small"
          text
          class="subtle-danger-btn"
          :disabled="uploading"
          @click="$emit('update:modelValue', '')"
        >
          移除
        </el-button>
      </div>
      <p class="photo-hint">JPG / PNG / WebP，2MB 以内，独立于账号头像</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onBeforeUnmount } from 'vue'
import { ElMessage } from 'element-plus'
import { uploadResumePhoto } from '@/api/resume'
import { resumePhotoUrl } from '@/utils/resumePhoto'
import { normalizeImageFile } from '@/components/base/imageFiles'

const props = defineProps({ modelValue: { type: String, default: '' }, resumeId: [Number, String] })
const emit = defineEmits(['update:modelValue'])
const uploader = ref(null)
const uploading = ref(false)
let disposed = false

onBeforeUnmount(() => {
  disposed = true
})

async function uploadPhoto(uploadFile) {
  const file = uploadFile.raw
  if (!file || uploading.value || !props.resumeId) return
  const resumeId = props.resumeId
  uploading.value = true
  try {
    const normalized = await normalizeImageFile(file)
    const form = new FormData()
    form.append('file', normalized, 'resume-photo.png')
    const data = await uploadResumePhoto(resumeId, form)
    if (!disposed && props.resumeId === resumeId && data?.url) emit('update:modelValue', data.url)
  } catch (error) {
    if (!disposed && !error?.handled) ElMessage.error(error.message || '上传失败')
  } finally {
    uploading.value = false
    uploader.value?.clearFiles()
  }
}
</script>

<style scoped>
.resume-photo-upload {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  width: 100%;
}
.photo-preview {
  width: 48px;
  height: 62px;
  object-fit: cover;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border);
  flex-shrink: 0;
}
.photo-controls {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  min-width: 0;
}
.photo-buttons {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}
.photo-hint {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-caption);
  line-height: 1.45;
}
</style>
