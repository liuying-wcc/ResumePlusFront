<template>
  <AppBox class="profile-page">
    <ApplicantNav v-if="isApplicant" />
    <RecruiterNav v-else />

    <AppBox class="profile-body">
      <AppBox class="profile-card">
        <AppHeading as="h3" class="card-title">个人中心</AppHeading>
        <ProfileForm />
      </AppBox>
    </AppBox>
  </AppBox>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import ApplicantNav from '@/components/applicant/ApplicantNav.vue'
import RecruiterNav from '@/components/recruiter/RecruiterNav.vue'
import ProfileForm from '@/components/common/ProfileForm.vue'

const authStore = useAuthStore()
const isApplicant = computed(() => authStore.userInfo?.userType === 1)
</script>

<style scoped>
.profile-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-background);
}

.profile-body {
  flex: 1;
  min-height: 0;
  margin: 16px;
  overflow-y: auto;
}

.profile-card {
  max-width: 560px;
  margin: 0 auto;
  padding: 28px 32px;
  background: #fff;
  border-radius: 8px;
}

.card-title {
  margin: 0 0 20px;
  font-size: 18px;
  color: var(--color-text);
}
</style>
