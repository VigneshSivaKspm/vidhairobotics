/** Customer enquiries and support tickets. */
import { fail, findOrFail, mutate } from '@/repositories'
import type { Enquiry, ID, TicketMessage, TicketPriority, TicketStatus } from '@/types'
import { logActivity, nextCode, notify } from './shared'

export const supportService = {
  submitEnquiry: (input: Pick<Enquiry, 'name' | 'email' | 'phone' | 'subject' | 'message'>) =>
    mutate((tx) => {
      const list = tx.get('enquiries')
      const id = nextCode('ENQ', list.map((e) => e.id), 4001)
      list.unshift({ ...input, id, status: 'New', remarks: '', createdAt: new Date().toISOString() })
      notify(tx, 'enquiry', 'New enquiry', `${input.name}: ${input.subject}`, '/admin/enquiries')
      return id
    }),

  updateEnquiry: (id: ID, status: Enquiry['status'], remarks: string, actor: string) =>
    mutate((tx) => {
      Object.assign(findOrFail(tx.get('enquiries'), id, 'Enquiry'), { status, remarks })
      logActivity(tx, actor, `Updated enquiry ${id}`)
    }),

  createTicket: (input: { customerId: ID; customerName: string; orderId: ID | null; category: string; priority: TicketPriority; subject: string; description: string }) =>
    mutate((tx) => {
      const list = tx.get('tickets')
      const id = nextCode('TKT', list.map((t) => t.id), 3001)
      const at = new Date().toISOString()
      const { description, ...rest } = input
      list.unshift({ ...rest, id, status: 'Open', createdAt: at, updatedAt: at, messages: [{ author: 'customer', authorName: input.customerName, text: description, at }] })
      notify(tx, 'ticket', 'New support ticket', `${id}: ${input.subject}`, `/admin/support?ticket=${id}`)
      return id
    }),

  reply: (ticketId: ID, author: TicketMessage['author'], authorName: string, text: string) =>
    mutate((tx) => {
      const ticket = findOrFail(tx.get('tickets'), ticketId, 'Ticket')
      if (!text.trim()) fail('Write a message first.')
      if (ticket.status === 'Closed') fail('This ticket is closed.')
      const at = new Date().toISOString()
      ticket.messages.push({ author, authorName, text: text.trim(), at })
      ticket.updatedAt = at
      // A reply from either side moves the ticket back into the right queue.
      if (author === 'admin' && ticket.status === 'Open') ticket.status = 'In Progress'
      if (author === 'customer' && ticket.status === 'Resolved') ticket.status = 'Open'
      if (author === 'customer') notify(tx, 'ticket', 'Customer replied', `${ticketId}: ${ticket.subject}`, `/admin/support?ticket=${ticketId}`)
    }),

  updateTicket: (ticketId: ID, patch: { status?: TicketStatus; priority?: TicketPriority }, actor: string) =>
    mutate((tx) => {
      const ticket = findOrFail(tx.get('tickets'), ticketId, 'Ticket')
      Object.assign(ticket, patch, { updatedAt: new Date().toISOString() })
      logActivity(tx, actor, `Updated ticket ${ticketId}`)
    }),
}
