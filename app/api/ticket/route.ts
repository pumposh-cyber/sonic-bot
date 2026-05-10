import * as fs from 'fs'
import * as path from 'path'
import type { TicketRequest } from '@/lib/types'

const TICKETS_PATH = path.join(process.cwd(), 'data', 'tickets.json')

function loadTickets(): TicketRequest[] {
  if (!fs.existsSync(TICKETS_PATH)) return []
  try {
    return JSON.parse(fs.readFileSync(TICKETS_PATH, 'utf-8')) as TicketRequest[]
  } catch {
    return []
  }
}

export async function POST(req: Request) {
  const body = (await req.json()) as Partial<TicketRequest>
  const { name, email, product, description, transcript } = body

  if (!name || !email || !product || !description) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const ticket: TicketRequest = { name, email, product, description, transcript: transcript ?? '' }
  const tickets = loadTickets()
  tickets.push(ticket)

  fs.mkdirSync(path.dirname(TICKETS_PATH), { recursive: true })
  fs.writeFileSync(TICKETS_PATH, JSON.stringify(tickets, null, 2))

  return Response.json({ success: true })
}
