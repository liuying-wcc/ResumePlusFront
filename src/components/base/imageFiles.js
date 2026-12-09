// Browser image decoding and canvas are kept inside the foundational media layer.
export async function normalizeImageFile(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) throw new Error('请选择 2MB 以内的 JPG、PNG 或 WebP 图片')
  const bitmap = await createImageBitmap(file)
  try {
    if (bitmap.width * bitmap.height > 16000000) throw new Error('图片尺寸过大')
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const result = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
    if (!result || result.size > 2 * 1024 * 1024) throw new Error('图片转换后过大，请选择较小图片')
    return result
  } finally { bitmap.close() }
}

export async function waitForImages(root) {
  const sources = [...root.querySelectorAll('[data-image-source]')].map(node => node.dataset.imageSource).filter(Boolean)
  await Promise.all([...new Set(sources)].map(async src => {
    const image = new Image()
    image.src = src
    await image.decode().catch(() => {})
  }))
  await Promise.all([...root.querySelectorAll('img')].map(image => image.decode().catch(() => {})))
}
