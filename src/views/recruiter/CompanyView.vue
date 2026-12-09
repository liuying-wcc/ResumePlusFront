<template>
  <AppBox class="company-page">
    <RecruiterNav />

    <AppBox class="page-body">
      <AppBox class="page-header">
        <AppHeading class="page-title">企业信息</AppHeading>
        <el-tag :type="statusTagType" size="large" effect="dark">{{ statusText }}</el-tag>
      </AppBox>

      <!-- 驳回提示 -->
      <el-alert
        v-if="company && company.authStatus === 3"
        type="error"
        :closable="false"
        show-icon
        title="企业认证被驳回"
        :description="`原因：${company.rejectReason || '未填写'}`"
        class="reject-alert"
      />

      <el-form
        ref="formRef"
        :model="form"
        label-width="110px"
        :disabled="formDisabled"
        class="company-form"
      >
        <el-form-item label="企业名称" required>
          <el-input v-model="form.companyName" placeholder="企业全称" maxlength="100" />
        </el-form-item>

        <AppBox class="form-row">
          <el-form-item label="所属行业" required>
            <el-select v-model="form.industry" placeholder="选择行业" filterable style="width: 100%">
              <el-option v-for="d in dictOptions('industry')" :key="d.code" :label="d.label" :value="d.code" />
            </el-select>
          </el-form-item>
          <el-form-item label="公司规模">
            <el-select v-model="form.companyScale" placeholder="选择规模" style="width: 100%">
              <el-option v-for="d in dictOptions('company_scale')" :key="d.code" :label="d.label" :value="d.code" />
            </el-select>
          </el-form-item>
        </AppBox>

        <el-form-item label="企业性质">
          <el-select v-model="form.companyType" placeholder="选择企业性质" style="width: 100%">
            <el-option v-for="d in dictOptions('company_type')" :key="d.code" :label="d.label" :value="d.code" />
          </el-select>
        </el-form-item>

        <el-form-item label="营业执照" required>
          <el-input v-model="form.licenseImg" placeholder="营业执照图片 URL（图片上传待后续版本）" />
        </el-form-item>

        <el-form-item label="企业 Logo">
          <el-input v-model="form.logo" placeholder="Logo URL（可选）" />
        </el-form-item>

        <el-form-item label="公司介绍">
          <el-input v-model="form.intro" type="textarea" :rows="4" placeholder="一句话介绍公司" />
        </el-form-item>

        <el-divider content-position="left">联系人信息</el-divider>

        <el-form-item label="您的职位">
          <el-input v-model="form.position" placeholder="例如：HR / 技术负责人" />
        </el-form-item>
        <el-form-item label="联系电话">
          <el-input v-model="form.contactPhone" placeholder="工作联系电话" />
        </el-form-item>
      </el-form>

      <AppBox class="form-actions">
        <template v-if="canEdit">
          <el-button :loading="saving" @click="saveDraft">保存草稿</el-button>
          <el-button type="primary" :loading="submitting" @click="handleSubmit">
            {{ company?.authStatus === 3 ? '重新提交认证' : '提交认证' }}
          </el-button>
        </template>
        <el-button v-else-if="company?.authStatus === 2" type="success" disabled>
          已认证企业可正常发布职位
        </el-button>
      </AppBox>
    </AppBox>
  </AppBox>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import RecruiterNav from '@/components/recruiter/RecruiterNav.vue'
import { getMyCompany, saveCompanyDraft, submitCompany } from '@/api/company'
import { useDictStore } from '@/stores/dict'

const dictStore = useDictStore()
const dictOptions = (type) => dictStore.dictOptions(type)

const company = ref(null)
const saving = ref(false)
const submitting = ref(false)

const form = reactive({
  companyName: '',
  logo: '',
  licenseImg: '',
  industry: '',
  companyScale: '',
  companyType: '',
  intro: '',
  position: '',
  contactPhone: '',
})

const statusText = computed(() => {
  const s = company.value?.authStatus
  if (s === 1) return '认证中'
  if (s === 2) return '已认证'
  if (s === 3) return '已驳回'
  return company.value ? '未认证' : '待完善'
})

const statusTagType = computed(() => {
  const s = company.value?.authStatus
  if (s === 2) return 'success'
  if (s === 1) return 'warning'
  if (s === 3) return 'danger'
  return 'info'
})

// 认证中(1)/已认证(2) 表单只读
const formDisabled = computed(() => {
  const s = company.value?.authStatus
  return s === 1 || s === 2
})

// 草稿(0)/驳回(3)/未创建 可编辑
const canEdit = computed(() => !formDisabled.value)

onMounted(() => {
  dictStore.ensureLoaded()
  load()
})

async function load() {
  const res = await getMyCompany()
  if (res.code === 200 && res.data) {
    company.value = res.data
    Object.assign(form, {
      companyName: res.data.companyName || '',
      logo: res.data.logo || '',
      licenseImg: res.data.licenseImg || '',
      industry: res.data.industry || '',
      companyScale: res.data.companyScale || '',
      companyType: res.data.companyType || '',
      intro: res.data.intro || '',
      position: res.data.position || '',
      contactPhone: res.data.contactPhone || '',
    })
  } else {
    company.value = null
  }
}

async function saveDraft() {
  saving.value = true
  try {
    const res = await saveCompanyDraft({ ...form })
    if (res.code === 200) {
      ElMessage.success('草稿已保存')
      load()
    }
  } catch {
    /* 拦截器已提示 */
  } finally {
    saving.value = false
  }
}

async function handleSubmit() {
  // 提交认证必填校验（与后端一致）
  if (!form.companyName.trim()) return ElMessage.warning('请填写企业名称')
  if (!form.industry.trim()) return ElMessage.warning('请填写所属行业')
  if (!form.licenseImg.trim()) return ElMessage.warning('请上传营业执照')

  submitting.value = true
  try {
    const res = await submitCompany({ ...form })
    if (res.code === 200) {
      ElMessage.success('已提交认证，等待审核')
      load()
    }
  } catch {
    /* 拦截器已提示 */
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.company-page {
  min-height: 100vh;
  background: var(--color-background);
}

.page-body {
  max-width: 760px;
  margin: 0 auto;
  padding: 28px 24px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-title {
  margin: 0;
  font-size: 22px;
  color: var(--color-text);
}

.reject-alert {
  margin-bottom: 16px;
}

.company-form {
  background: #fff;
  border-radius: 8px;
  padding: 24px 28px 8px;
}

.form-row {
  display: flex;
  gap: 16px;
}

.form-row .el-form-item {
  flex: 1;
}

.form-actions {
  margin-top: 20px;
  display: flex;
  gap: 12px;
}
</style>
