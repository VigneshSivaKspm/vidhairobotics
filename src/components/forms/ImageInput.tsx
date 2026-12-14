import { useId, useState } from 'react'
import { ImagePlus, Trash2, Upload, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/Modal'
import { SmartImage } from '@/components/ui'
import { useData } from '@/hooks/useData'
import { fileToDataUrl } from '@/utils/image'

interface Props {
  label: string
  value: string[]
  onChange: (images: string[]) => void
  max?: number
}

/** Image picker: bundled sample images, or a size-limited upload that is compressed in the browser. */
export function ImageInput({ label, value, onChange, max = 1 }: Props) {
  const id = useId()
  const [library, setLibrary] = useState(false)
  const products = useData('products')
  const banners = useData('banners')

  const samples = [
    ...new Set([
      ...banners.map((b) => b.image),
      '/images/banners/water.svg',
      '/images/photos/fields-hero.jpg',
      '/images/photos/paddy-grid.jpg',
      '/images/photos/drip-emitter.jpg',
      '/images/photos/drip-line.jpg',
      '/images/photos/farmer-ploughing.jpg',
      ...products.flatMap((p) => p.images),
    ]),
  ].filter((s) => !s.startsWith('data:'))

  const add = (images: string[]) => onChange(max === 1 ? images.slice(-1) : [...value, ...images].slice(0, max))

  async function upload(files: FileList | null) {
    for (const file of [...(files ?? [])].slice(0, max)) {
      try {
        add([await fileToDataUrl(file)])
      } catch (error) {
        toast.error((error as Error).message)
      }
    }
  }

  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex flex-wrap gap-3">
        {value.map((src, i) => (
          <div key={`${src.slice(-40)}-${i}`} className="relative w-24">
            <SmartImage src={src} alt={`${label} ${i + 1}`} className="size-24 rounded-xl border border-line object-cover" />
            <div className="mt-1 flex justify-center gap-1">
              {max > 1 && i > 0 && (
                <button type="button" className="icon-btn size-7" aria-label={`Move image ${i + 1} earlier`} onClick={() => onChange(value.map((v, k) => (k === i - 1 ? value[i]! : k === i ? value[i - 1]! : v)))}>
                  <ArrowLeft size={14} />
                </button>
              )}
              <button type="button" className="icon-btn size-7 text-red-600" aria-label={`Remove image ${i + 1}`} onClick={() => onChange(value.filter((_, k) => k !== i))}>
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
        <div className="flex flex-col gap-2">
          <label htmlFor={id} className="btn btn-outline btn-sm cursor-pointer">
            <Upload size={14} /> Upload
          </label>
          <input id={id} type="file" accept="image/png,image/jpeg,image/webp" multiple={max > 1} className="sr-only" onChange={(e) => void upload(e.target.files).then(() => (e.target.value = ''))} />
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setLibrary(true)}>
            <ImagePlus size={14} /> Samples
          </button>
        </div>
      </div>
      <p className="mt-1 text-xs text-muted">JPG, PNG or WebP up to 2 MB{max > 1 ? `, ${max} images maximum` : ''}.</p>
      <Modal open={library} onClose={() => setLibrary(false)} title="Sample images" size="lg">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {samples.map((src) => (
            <button
              type="button"
              key={src}
              className="overflow-hidden rounded-xl border border-line hover:border-brand"
              aria-label={`Use ${src.split('/').pop()}`}
              onClick={() => {
                add([src])
                setLibrary(false)
              }}
            >
              <SmartImage src={src} alt="" className="aspect-square w-full object-cover" />
            </button>
          ))}
        </div>
      </Modal>
    </div>
  )
}
