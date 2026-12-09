import { sanitizeHtml } from './sanitize'

const BLOCKS = 'p,div,ul,ol,li,blockquote'
const blank = node => !node.textContent.replace(/[\s\u200B-\u200D\uFEFF]/g, '')

function removeEdgeWhitespace(fragment) {
  for (const edge of ['firstChild', 'lastChild']) {
    while (fragment[edge] && blank(fragment[edge])) fragment[edge].remove()
  }
}

// Clipboard HTML often contains a page/container around a single selection,
// plus empty paragraphs and source-formatting newlines. These are not input
// from the user pressing Enter in the editor.
export function prepareRichTextPaste(html = '', text = '') {
  const plain = text.replace(/\r\n?/g, '\n').replace(/^\n+|\n+$/g, '')
  if (!html) return { command: 'insertText', value: plain }

  const template = document.createElement('template')
  template.innerHTML = sanitizeHtml(html)
  const fragment = template.content
  const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_COMMENT)
  const nodes = []
  while (walker.nextNode()) nodes.push(walker.currentNode)
  for (const node of nodes) {
    if (node.nodeType === Node.COMMENT_NODE) { node.remove(); continue }
    if (!node.textContent.trim() && /[\r\n]/.test(node.textContent)) {
      const adjacentBlock = [node.previousSibling, node.nextSibling].some(sibling => sibling?.nodeType === Node.ELEMENT_NODE && sibling.matches(BLOCKS))
      if (adjacentBlock || !node.previousSibling || !node.nextSibling) node.remove()
      else node.textContent = ' '
    }
    if (node.parentElement?.matches(BLOCKS) && node.parentElement.tagName !== 'LI') {
      if (!node.previousSibling && /^\s*\n/.test(node.textContent)) node.textContent = node.textContent.trimStart()
      if (!node.nextSibling && /\n\s*$/.test(node.textContent)) node.textContent = node.textContent.trimEnd()
    }
  }

  // Unwrap neutral outer containers, retaining actual paragraphs/list items.
  ;[...fragment.querySelectorAll('div,blockquote,ul,ol')].reverse().forEach(removeEdgeWhitespace)
  removeEdgeWhitespace(fragment)
  while (fragment.childNodes.length === 1 && fragment.firstChild.nodeType === Node.ELEMENT_NODE && fragment.firstChild.matches('div') && !fragment.firstChild.attributes.length && fragment.firstChild.querySelector(BLOCKS)) {
    fragment.firstChild.replaceWith(...fragment.firstChild.childNodes)
    removeEdgeWhitespace(fragment)
  }
  removeEdgeWhitespace(fragment)

  const leafBlocks = [...fragment.querySelectorAll(BLOCKS)].filter(node => !blank(node) && !node.querySelector(BLOCKS))
  const inlineSelection = plain ? !plain.includes('\n') : leafBlocks.length <= 1 && !fragment.querySelector('br') && !fragment.textContent.includes('\n')
  if (inlineSelection) {
    // A one-line selection is inline content, even when Word/a webpage wraps
    // it in <p>, <div> or <li>. Preserve safe bold/italic/link formatting.
    fragment.querySelectorAll('br').forEach(node => node.remove())
    fragment.querySelectorAll(BLOCKS).forEach(node => node.replaceWith(...node.childNodes))
    const texts = document.createTreeWalker(fragment, NodeFilter.SHOW_TEXT)
    const inlineNodes = []
    while (texts.nextNode()) inlineNodes.push(texts.currentNode)
    if (inlineNodes.length) {
      inlineNodes[0].textContent = inlineNodes[0].textContent.trimStart()
      inlineNodes.at(-1).textContent = inlineNodes.at(-1).textContent.trimEnd()
    }
    if (plain && fragment.textContent !== plain.trim()) return { command: 'insertText', value: plain }
    return { command: 'insertHTML', value: template.innerHTML }
  }

  if (blank(fragment)) return { command: 'insertText', value: plain }
  return { command: 'insertHTML', value: template.innerHTML }
}
