import { useUi } from '@/stores/ui'
import { Modal } from './Modal'

export function ConfirmHost() {
  const request = useUi((s) => s.confirmation)
  const answer = useUi((s) => s.answer)
  return (
    <Modal
      open={!!request}
      onClose={() => answer(false)}
      title={request?.title ?? 'Confirm'}
      size="sm"
      footer={
        <>
          <button className="btn btn-outline" onClick={() => answer(false)}>
            Keep as is
          </button>
          <button className={`btn ${request?.danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => answer(true)}>
            {request?.confirmText ?? 'Confirm'}
          </button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-muted">{request?.message}</p>
    </Modal>
  )
}
