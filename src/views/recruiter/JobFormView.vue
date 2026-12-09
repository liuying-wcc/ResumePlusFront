<template>
  <AppBox class="job-form-page">
    <RecruiterNav />

    <AppBox class="page-body">
      <AppBox class="page-header">
        <AppHeading class="page-title">{{ isEdit ? '编辑职位' : '发布职位' }}</AppHeading>
        <el-button :icon="Back" @click="$router.push('/recruiter/jobs')">返回</el-button>
      </AppBox>

      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" class="job-form">
        <el-form-item label="职位名称" prop="title">
          <el-input v-model="form.title" placeholder="例如：Java 开发工程师" maxlength="100" />
        </el-form-item>

        <AppBox class="form-row">
          <el-form-item label="职能分类" prop="category">
            <el-input v-model="form.category" placeholder="后端开发 / 产品经理..." />
          </el-form-item>
          <el-form-item label="招聘类型" prop="jobType">
            <el-select v-model="form.jobType" placeholder="选择">
              <el-option :value="1" label="校招" />
              <el-option :value="2" label="社招" />
              <el-option :value="3" label="实习" />
              <el-option :value="4" label="兼职" />
              <el-option :value="5" label="海外" />
            </el-select>
          </el-form-item>
        </AppBox>

        <AppBox class="form-row">
          <el-form-item label="薪资范围">
            <el-input v-model="form.salaryRange" placeholder="15k-25k" />
          </el-form-item>
          <el-form-item label="工作城市">
            <el-input v-model="form.city" placeholder="北京 / 上海 / 远程..." />
          </el-form-item>
        </AppBox>

        <AppBox class="form-row">
          <el-form-item label="经验要求">
            <el-input v-model="form.experienceYear" placeholder="1-3年 / 3-5年 / 不限" />
          </el-form-item>
          <el-form-item label="学历要求">
            <el-select v-model="form.educationLevel" placeholder="选择">
              <el-option v-for="d in degreeOptions" :key="d.code" :label="d.label" :value="d.label" />
            </el-select>
          </el-form-item>
        </AppBox>

        <el-form-item label="职位描述">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="5"
            placeholder="岗位职责（JD 原文）"
          />
        </el-form-item>

        <el-form-item label="任职要求">
          <el-input
            v-model="form.requirement"
            type="textarea"
            :rows="5"
            placeholder="任职资格要求"
          />
        </el-form-item>
      </el-form>

      <AppBox class="form-actions">
        <el-button @click="$router.push('/recruiter/jobs')">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">
          {{ isEdit ? '保存修改' : '发布职位' }}
        </el-button>
      </AppBox>
    </AppBox>
  </AppBox>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Back } from '@element-plus/icons-vue'
import RecruiterNav from '@/components/recruiter/RecruiterNav.vue'
import { createJob, updateJob, getJob } from '@/api/job'
import { getMyCompany } from '@/api/company'
import { useDictStore } from '@/stores/dict'

const dictStore = useDictStore()
const degreeOptions = computed(() => dictStore.dictOptions('job_degree'))

const route = useRoute()
const router = useRouter()

// /recruiter/jobs/new → 新建；/recruiter/jobs/:id/edit → 编辑
const isEdit = computed(() => !route.path.endsWith('/new') && !!route.params.id)

const formRef = ref(null)
const saving = ref(false)

const form = reactive({
  title: '',
  category: '',
  jobType: null,
  salaryRange: '',
  city: '',
  experienceYear: '',
  educationLevel: '',
  description: '',
  requirement: '',
})

const rules = {
  title: [{ required: true, message: '请输入职位名称', trigger: 'blur' }],
  jobType: [{ required: true, message: '请选择招聘类型', trigger: 'change' }],
}

onMounted(async () => {
  dictStore.ensureLoaded()
  // 企业必须已认证才能发布/编辑职位
  const companyRes = await getMyCompany()
  const authStatus = companyRes.code === 200 && companyRes.data ? companyRes.data.authStatus : 0
  if (authStatus !== 2) {
    ElMessage.warning('请先完善企业信息并通过认证，才能发布职位')
    router.push('/recruiter/company')
    return
  }
  if (isEdit.value) {
    const res = await getJob(route.params.id)
    if (res.code === 200) {
      Object.assign(form, {
        title: res.data.title || '',
        category: res.data.category || '',
        jobType: res.data.jobType,
        salaryRange: res.data.salaryRange || '',
        city: res.data.city || '',
        experienceYear: res.data.experienceYear || '',
        educationLevel: res.data.educationLevel || '',
        description: res.data.description || '',
        requirement: res.data.requirement || '',
      })
    }
  }
})

async function handleSave() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  try {
    const res = isEdit.value
      ? await updateJob(route.params.id, { ...form })
      : await createJob({ ...form })
    if (res.code === 200) {
      ElMessage.success(isEdit.value ? '保存成功' : '发布成功')
      router.push('/recruiter/jobs')
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch {
    /* 拦截器已提示 */
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.job-form-page {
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

.job-form {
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
  justify-content: flex-end;
  gap: 12px;
}
</style>
