<template>
  <el-dialog
    v-model="visible"
    title="欢迎加入 ResumePlus"
    width="min(480px, 92vw)"
    append-to-body
    :close-on-click-modal="false"
  >
    <el-text tag="p" class="component-text guide-desc">
      完善个人资料，让招聘方更了解你。也可以稍后在右上角头像处随时补全。
    </el-text>
    <ProfileForm v-if="visible" @saved="handleDone" />
    <template #footer>
      <el-button @click="handleDone">暂不完善</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import ProfileForm from './ProfileForm.vue'

const GUIDE_FLAG = 'profileGuidePending'

const visible = ref(false)

onMounted(() => {
  // 注册后首次进入落地页时自动弹出（注册成功时设置该标记）
  if (localStorage.getItem(GUIDE_FLAG) === '1') {
    visible.value = true
  }
})

function handleDone() {
  localStorage.removeItem(GUIDE_FLAG)
  visible.value = false
}
</script>

<style scoped>
.guide-desc {
  margin: 0 0 16px;
  font-size: 13px;
  color: var(--color-text-muted);
}
</style>
