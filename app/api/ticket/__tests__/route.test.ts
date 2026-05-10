/**
 * @jest-environment node
 */
import { POST } from '../route'

jest.mock('fs', () => ({
  existsSync: jest.fn().mockReturnValue(false),
  readFileSync: jest.fn().mockReturnValue('[]'),
  writeFileSync: jest.fn(),
  mkdirSync: jest.fn(),
}))

const ticketBody = {
  name: 'John Smith',
  email: 'john@example.com',
  product: 'TZ Series',
  description: 'Cannot connect to internet after firmware update',
  transcript: 'User: My TZ370 lost internet...\nBot: I could not find...',
}

describe('POST /api/ticket', () => {
  beforeEach(() => jest.clearAllMocks())

  it('returns 200 with success on valid submission', async () => {
    const req = new Request('http://localhost/api/ticket', {
      method: 'POST',
      body: JSON.stringify(ticketBody),
      headers: { 'Content-Type': 'application/json' },
    })

    const res = await POST(req)
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
  })

  it('returns 400 when required fields are missing', async () => {
    const req = new Request('http://localhost/api/ticket', {
      method: 'POST',
      body: JSON.stringify({ name: 'Only Name' }),
      headers: { 'Content-Type': 'application/json' },
    })

    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it('calls fs.writeFileSync to persist the ticket', async () => {
    const fs = require('fs')
    const req = new Request('http://localhost/api/ticket', {
      method: 'POST',
      body: JSON.stringify(ticketBody),
      headers: { 'Content-Type': 'application/json' },
    })

    await POST(req)
    expect(fs.writeFileSync).toHaveBeenCalled()
  })
})
