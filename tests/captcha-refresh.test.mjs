import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setImmediate } from 'node:timers'
import { ref, reactive } from 'vue'

// 执行实际页面的 setup 逻辑，替换网络和路由依赖，无需浏览器或后端。
function page(name, getCaptcha, submit = async () => ({ code: 500 })) {
  const source = readFileSync(new URL(`../src/views/auth/${name}View.vue`, import.meta.url), 'utf8')
    .split('<script setup>')[1].split('</script>')[0]
    .replace(/^import .*$/gm, '')
  return new Function('ref', 'reactive', 'onMounted', 'useRouter', 'useAuthStore',
    'ElMessage', 'getCaptcha', 'login', 'register',
    `${source}; return { loadCaptcha, captchaKey, captchaImage, captchaLoading, form, formRef, loading,
       submit: handle${name} }`)(ref, reactive, () => {}, () => ({}), () => ({}),
    { error() {} }, getCaptcha, submit, submit)
}

for (const name of ['Login', 'Register']) {
  test(`${name}: refresh passes old key, blocks duplicate requests and clears the old answer`, async () => {
    let resolve, calls = 0, received
    const state = page(name, (key) => {
      calls++
      received = key
      return new Promise((done) => { resolve = done })
    })
    state.captchaKey.value = 'old'
    state.captchaImage.value = 'old-image'
    state.form.captchaCode = '1234'
    const first = state.loadCaptcha()
    await state.loadCaptcha()
    await state.submit()
    assert.equal(calls, 1)
    assert.equal(received, 'old')
    assert.equal(state.captchaLoading.value, true)
    resolve({ code: 200, data: { captchaKey: 'new', captchaImage: 'new-image' } })
    await first
    assert.equal(state.captchaKey.value, 'new')
    assert.equal(state.captchaImage.value, 'new-image')
    assert.equal(state.form.captchaCode, '')
    assert.equal(state.captchaLoading.value, false)
  })

  test(`${name}: failed refresh releases lock and allows retry with the previous key`, async () => {
    let calls = 0
    const state = page(name, async (key) => {
      assert.equal(key, 'old')
      if (++calls === 1) throw new Error('network')
      return { code: 200, data: { captchaKey: 'new', captchaImage: 'new-image' } }
    })
    state.captchaKey.value = 'old'
    await state.loadCaptcha()
    assert.equal(state.captchaKey.value, 'old')
    assert.equal(state.captchaLoading.value, false)
    await state.loadCaptcha()
    assert.equal(state.captchaKey.value, 'new')
  })

  test(`${name}: failed submission waits for replacement captcha before allowing another submit`, async () => {
    let finishRefresh
    const state = page(name, () => new Promise((done) => { finishRefresh = done }))
    state.formRef.value = { validate: async () => true, clearValidate() {} }
    const pending = state.submit()
    await new Promise((done) => setImmediate(done))
    assert.equal(state.loading.value, true)
    assert.equal(state.captchaLoading.value, true)
    finishRefresh({ code: 200, data: { captchaKey: 'new', captchaImage: 'new-image' } })
    await pending
    assert.equal(state.loading.value, false)
    assert.equal(state.captchaLoading.value, false)
  })
}
