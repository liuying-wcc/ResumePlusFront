<template>
  <section>
    <div><h2>个人资料</h2><ProfileForm /></div>
    <div>
      <h2>修改密码</h2>
      <el-form label-position="top" @submit.prevent="save">
        <el-form-item v-for="[field,label] in fields" :label="label" :key="field">
          <el-input type="password" show-password v-model="passwords[field]" :autocomplete="field === 'oldPassword' ? 'current-password' : 'new-password'" />
        </el-form-item>
        <el-button type="primary" native-type="submit" :loading="busy">更新并重新登录</el-button>
      </el-form>
    </div>
  </section>
</template>
<script setup>
import { ref,reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { changePassword } from '@/api/auth'
import ProfileForm from '@/components/common/ProfileForm.vue'
const router=useRouter()
const auth=useAuthStore()
const busy=ref(false)
const fields=[['oldPassword','当前密码'],['newPassword','新密码'],['confirmPassword','再次输入新密码']]
const passwords=reactive({oldPassword:'',newPassword:'',confirmPassword:''})
async function save(){
  if(busy.value)return
  if(!passwords.oldPassword || passwords.newPassword.length<8 || passwords.newPassword!==passwords.confirmPassword){
    ElMessage.warning('请填写当前密码，并两次输入一致的新密码（至少 8 位）')
    return
  }
  busy.value=true
  try {
    const res=await changePassword({...passwords})
    if(res.code!==200) return
    auth.logout()
    await router.replace('/auth/login')
  } finally { busy.value=false }
}
</script>
<style scoped>
section {max-width:1100px; margin:auto; display:grid; gap:24px; grid-template-columns: repeat(auto-fit,minmax(min(360px,100%),1fr)); align-items:start;}
section > div {padding:24px; border-radius:10px; background:var(--color-surface); }
h2 {font-size:18px; margin:0 0 20px;}
</style>
