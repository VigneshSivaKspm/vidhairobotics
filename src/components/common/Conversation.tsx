import { useState, type FormEvent } from 'react'
import { Send } from 'lucide-react'
import { supportService } from '@/services/supportService'
import type { SupportTicket, TicketMessage } from '@/types'
import { fmtDateTime } from '@/utils/format'
import { notifyResult } from '@/utils/toast'

/** Message thread shared by the customer account and the admin panel. */
export function Conversation({ ticket, as, name }: { ticket: SupportTicket; as: TicketMessage['author']; name: string }) {
  const [text, setText] = useState('')
  async function send(e: FormEvent) {
    e.preventDefault()
    const result = await notifyResult(supportService.reply(ticket.id, as, name, text), 'Message sent')
    if (result.ok) setText('')
  }
  return (
    <div>
      <ul className="space-y-3" aria-live="polite">
        {ticket.messages.map((m) => (
          <li key={m.at + m.text} className={`flex ${m.author === as ? 'justify-end' : ''}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${m.author === as ? 'rounded-br-md bg-mint' : 'rounded-bl-md bg-slate-100'}`}>
              <p className="text-xs font-bold">{m.author === 'admin' ? `${m.authorName} · Support` : m.authorName}</p>
              <p className="mt-0.5 break-words whitespace-pre-wrap">{m.text}</p>
              <p className="mt-1 text-[10px] text-muted">{fmtDateTime(m.at)}</p>
            </div>
          </li>
        ))}
      </ul>
      {ticket.status === 'Closed' ? (
        <p className="mt-4 rounded-xl bg-mist p-3 text-center text-sm text-muted">This ticket is closed.</p>
      ) : (
        <form onSubmit={send} className="mt-4 flex items-end gap-2">
          <textarea className="input" rows={2} placeholder="Write a reply…" aria-label="Reply" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} />
          <button className="btn btn-primary" disabled={!text.trim()} aria-label="Send reply">
            <Send size={16} />
          </button>
        </form>
      )}
    </div>
  )
}
