import test from 'node:test'
import assert from 'node:assert/strict'
import { skillsToHtml } from '../src/utils/skills.js'

test('legacy skills retain category, full descriptions and order without levels', () => {
  assert.equal(skillsToHtml([{ category: '后端', skills: [{ name: 'Spring Boot 服务', level: 3 }, { name: 'MySQL' }] }]),
    '<p><strong>后端</strong></p><p>Spring Boot 服务</p><p>MySQL</p>')
})
test('legacy plain text is escaped and never interpreted as HTML', () => {
  assert.equal(skillsToHtml([{ category: '<img>', skills: [{ name: '<script> & Java' }] }]),
    '<p><strong>&lt;img&gt;</strong></p><p>&lt;script&gt; &amp; Java</p>')
})
test('rich text including explicit clearing takes precedence over legacy fields', () => {
  const legacy = { category: '旧分类', skills: [{ name: '旧技能' }] }
  assert.equal(skillsToHtml([{ ...legacy, content: '' }]), '')
  assert.equal(skillsToHtml([{ content: '<ul><li><b>Java</b></li></ul>' }]), '<ul><li><b>Java</b></li></ul>')
})
test('empty and malformed records do not produce phantom headings', () => {
  for (const items of [null, {}, [], [null, { category: '空分类', skills: [null, { name: ' ' }] }]]) {
    assert.equal(skillsToHtml(items), '')
  }
})
