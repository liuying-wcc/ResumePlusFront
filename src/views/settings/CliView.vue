<template>
  <section>
    <h2>CLI 只读授权</h2>
    <p>允许本机工具读取简历列表、脱敏后的简历模块和模板。凭证有效期 30 天，可随时撤销。</p>
    <el-button type="primary" :loading="busy" @click="issue">生成只读凭证</el-button>
    <aside v-if="secret">
      <p>此凭证只显示一次。请在终端运行 <code>resumeplus auth login</code>，按提示粘贴。请勿发送给模型。</p>
      <el-input type="password" show-password readonly :model-value="secret" aria-label="新凭证">
        <template #append><el-button @click="copy">复制</el-button></template>
      </el-input>
      <el-button text @click="secret=''">关闭</el-button>
    </aside>
    <el-table :data="items" empty-text="暂无生效的凭证">
      <el-table-column label="编号" prop="id" width="80" />
      <el-table-column label="签发时间 (UTC)" prop="created_at" />
      <el-table-column label="到期时间 (UTC)" prop="expires_at" />
      <el-table-column width="90"><template #default="{row}">
        <el-popconfirm title="撤销后立即失效，继续吗？" @confirm="remove(row.id)">
          <template #reference><el-button type="danger" link>撤销</el-button></template>
        </el-popconfirm>
      </template></el-table-column>
    </el-table>
  </section>
</template>
<script setup>
import { onMounted,ref } from 'vue'
import { ElMessage } from 'element-plus'
import { createToken,listTokens,revokeToken } from '@/api/settings'
const items=ref([])
const secret=ref('')
const busy=ref(false)
async function refresh(){
 const res=await listTokens()
 if(res.code===200)items.value=res.data
}
async function issue(){
 if(busy.value)return
 busy.value=true
 try {
   const res=await createToken()
   if(res.code===200){secret.value=res.data;await refresh()}
 } finally {busy.value=false}
}
async function remove(id){
 const res=await revokeToken(id)
 if(res.code===200){secret.value='';await refresh()}
}
async function copy(){
 try {await navigator.clipboard.writeText(secret.value);ElMessage.success('已复制')}
 catch {ElMessage.warning('请手动复制凭证')}
}
onMounted(refresh)
</script>
<style scoped>
section { max-width:920px; margin:auto; padding:24px; background:var(--color-surface); border-radius:10px; }
h2 { margin:0; font-size:20px; }
p { color:var(--color-text-secondary); line-height:1.7; }
.el-table { margin-top:24px; }
</style>
