import { MAX_IMAGE_UPLOAD_BYTES } from '@/constants'

/** Validates an upload and shrinks it so that demo storage is not exhausted. */
export async function fileToDataUrl(file: File, maxSide = 720): Promise<string> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Choose a JPG, PNG or WebP image.')
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) throw new Error('Images must be 2 MB or smaller.')
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode().catch(() => {
      throw new Error('That file could not be read as an image.')
    })
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/webp', 0.78)
  } finally {
    URL.revokeObjectURL(url)
  }
}
