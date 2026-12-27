/** Client-side image handling: compress to WebP before anything is stored or uploaded. */

export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024

export async function compressImage(file: Blob, maxDim = 1400, quality = 0.8): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose a photograph (JPEG, PNG, WebP or HEIC converted by your phone).')
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('That photo is larger than 12 MB. Try a smaller one.')
  let bmp: ImageBitmap
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('That image could not be read. Try a JPEG or PNG.')
  }
  const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height))
  const w = Math.max(1, Math.round(bmp.width * scale))
  const h = Math.max(1, Math.round(bmp.height * scale))
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  c.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
  bmp.close?.()
  let url = c.toDataURL('image/webp', quality)
  if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/jpeg', quality) // older Safari
  return url
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image()
    i.onload = () => res(i)
    i.onerror = () => rej(new Error('image failed to load'))
    i.src = src
  })
}

export function canvasToBlob(c: HTMLCanvasElement, type = 'image/png', q?: number): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('export failed'))), type, q))
}

export function downloadBlob(blob: Blob, filename: string) {
  const a = document.createElement('a')
  const url = URL.createObjectURL(blob)
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/** Uses the native share sheet with the image when the browser supports it, otherwise downloads. */
export async function shareOrDownload(blob: Blob, filename: string, text: string): Promise<'shared' | 'downloaded'> {
  try {
    const file = new File([blob], filename, { type: blob.type })
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
    if (nav.canShare?.({ files: [file] })) {
      await nav.share({ files: [file], text })
      return 'shared'
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'shared'
  }
  downloadBlob(blob, filename)
  return 'downloaded'
}

export async function dataUrlSize(url: string): Promise<number> {
  return Math.round((url.length * 3) / 4)
}
