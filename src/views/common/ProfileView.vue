<template>
  <div class="profile-page">
    <section class="settings-card" :aria-label="SETTINGS_TERMS.profile">
      <header class="card-header">
        <h2>{{ SETTINGS_TERMS.profile }}</h2>
      </header>
      <ProfileForm />
    </section>

    <section id="password" ref="passwordSectionRef" class="settings-card is-fill" :aria-label="SETTINGS_TERMS.changePassword">
      <header class="card-header">
        <h2>{{ SETTINGS_TERMS.changePassword }}</h2>
      </header>

      <FeedbackBanner
        v-if="submitError"
        tone="error"
        :title="submitError"
        class="password-banner"
      />

      <div class="password-split">
        <div class="password-aside">
          <h3>安全要求</h3>
          <p>新密码需至少 8 位，建议包含字母与数字组合。</p>
          <p>密码更新成功后，当前登录会话会自动退出并要求重新登录。</p>
        </div>

        <el-form
          class="password-form"
          label-width="104px"
          label-position="left"
          @submit.prevent="save"
        >
          <el-form-item
            v-for="item in fields"
            :key="item.field"
            :label="item.label"
          >
            <el-input
              :ref="(el) => setFieldInputRef(item.field, el)"
              v-model="passwords[item.field]"
              type="password"
              show-password
              :placeholder="item.placeholder"
              :autocomplete="item.autocomplete"
            />
          </el-form-item>
        </el-form>
      </div>

      <div class="password-divider" />

      <div class="password-actions">
        <el-button
          type="primary"
          :loading="submitting"
          :disabled="!canSubmitPassword"
          @click="save"
        >
          {{ SETTINGS_TERMS.updateAndRelogin }}
        </el-button>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { changePassword } from '@/api/auth'
import { SETTINGS_TERMS } from '@/constants/terms'
import { useFormSubmit } from '@/composables/useFormSubmit'
import ProfileForm from '@/components/common/ProfileForm.vue'
import FeedbackBanner from '@/components/common/FeedbackBanner.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const { submitting, submitError, submit } = useFormSubmit()
const passwordSectionRef = ref(null)
const oldPasswordInputRef = ref(null)

function setFieldInputRef(field, el) {
  if (field === 'oldPassword') {
    oldPasswordInputRef.value = el || null
  }
}

async function focusPasswordSection() {
  if (route.hash !== '#password') return
  await nextTick()
  passwordSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  oldPasswordInputRef.value?.focus?.()
}

onMounted(() => {
  focusPasswordSection()
})

watch(
  () => route.hash,
  () => {
    focusPasswordSection()
  },
)

const fields = [
  {
    field: 'oldPassword',
    label: SETTINGS_TERMS.currentPassword,
    placeholder: '输入当前密码',
    autocomplete: 'current-password',
  },
  {
    field: 'newPassword',
    label: SETTINGS_TERMS.newPassword,
    placeholder: '至少 8 位',
    autocomplete: 'new-password',
  },
  {
    field: 'confirmPassword',
    label: SETTINGS_TERMS.confirmPassword,
    placeholder: '再次输入新密码',
    autocomplete: 'new-password',
  },
]

const passwords = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const canSubmitPassword = computed(
  () =>
    !submitting.value &&
    Boolean(passwords.oldPassword && passwords.newPassword && passwords.confirmPassword),
)

async function save() {
  if (
    !passwords.oldPassword ||
    passwords.newPassword.length < 8 ||
    passwords.newPassword !== passwords.confirmPassword
  ) {
    ElMessage.warning('请填写当前密码，并两次输入一致的新密码（至少 8 位）')
    return
  }
  await submit(async () => {
    await changePassword({ ...passwords }, { errorMode: 'inline' })
    ElMessage.success('密码已更新，请重新登录')
    auth.logout()
    await router.replace('/auth/login')
  })
}
</script>

<style scoped>
.profile-page {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.settings-card {
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: var(--card-radius);
  padding: var(--space-xl);
  box-shadow: var(--shadow-card);
}

.settings-card.is-fill {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.card-header {
  padding-bottom: var(--space-md);
  margin-bottom: var(--space-lg);
  border-bottom: 1px solid var(--color-border);
}

.card-header h2 {
  margin: 0;
  font-size: var(--font-size-section);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.password-banner {
  margin-bottom: var(--space-md);
}

.password-split {
  display: grid;
  grid-template-columns: minmax(200px, 260px) minmax(0, 1fr);
  gap: var(--space-2xl);
  align-items: start;
}

.password-aside {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.password-aside h3 {
  margin: 0;
  font-size: var(--font-size-body);
  font-weight: 600;
  color: var(--color-text);
}

.password-aside p {
  margin: 0;
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
  line-height: var(--line-height-body);
}

.password-form {
  width: 100%;
  max-width: 560px;
  justify-self: end;
}

.password-form :deep(.el-form-item:last-child) {
  margin-bottom: 0;
}

.password-divider {
  height: 1px;
  background: var(--color-border);
  margin: var(--space-xl) 0 var(--space-lg);
}

.password-actions {
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 960px) {
  .password-split {
    grid-template-columns: 1fr;
    gap: var(--space-lg);
  }

  .password-form {
    max-width: none;
    justify-self: stretch;
  }
}
</style>
