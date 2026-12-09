<template>
  <AppBox class="page-body">
    <AppBox class="page-header">
      <AppBox>
        <AppHeading as="h1" class="page-title">个人信息</AppHeading>
        <el-text tag="p" class="component-text page-description">维护你的头像、联系方式与基本资料。</el-text>
      </AppBox>
    </AppBox>
    <AppBox as="section" class="admin-profile-card" aria-label="个人资料"><ProfileForm /></AppBox>
  </AppBox>
</template>
<script setup>
import ProfileForm from '@/components/common/ProfileForm.vue'
</script>
<style scoped>
.admin-profile-card {
  max-width: 720px;
  padding: 32px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
.admin-profile-card :deep(.el-form-item__content) {
  min-width: 0;
}
.admin-profile-card :deep(.el-input),
.admin-profile-card :deep(.el-date-editor) {
  max-width: 100%;
}
.admin-profile-card :deep(.birth-row) {
  min-width: 0;
  flex-wrap: wrap;
}
@media (max-width: 760px) {
  .admin-profile-card {
    padding: 20px 12px;
  }
}
</style>
