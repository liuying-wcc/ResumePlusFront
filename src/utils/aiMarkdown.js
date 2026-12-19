import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'

const markdown = new MarkdownIt({ html: false, breaks: true, linkify: false })
// 不加载消息中的远程图片，避免自动向外站发送请求。
markdown.disable('image')

export function renderAIAnswer(content) {
  return DOMPurify.sanitize(markdown.render(content), {
    ALLOWED_TAGS: [
      'p',
      'br',
      'em',
      'strong',
      's',
      'a',
      'blockquote',
      'code',
      'pre',
      'hr',
      'ol',
      'ul',
      'li',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
    ],
    ALLOWED_ATTR: ['href', 'title', 'start'],
    ALLOWED_URI_REGEXP: /^https?:\/\//i,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  })
}
