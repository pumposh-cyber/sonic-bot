/**
 * @jest-environment node
 */
import { POST } from '../route'

jest.mock('ai', () => ({
  streamText: jest.fn().mockReturnValue({
    toUIMessageStreamResponse: jest.fn().mockReturnValue(
      new Response('data: done\n\n', {
        headers: { 'Content-Type': 'text/event-stream' },
      })
    ),
  }),
  stepCountIs: jest.fn().mockReturnValue({}),
  convertToModelMessages: jest.fn().mockResolvedValue([]),
}))

jest.mock('@ai-sdk/openai', () => ({
  createOpenAI: jest.fn().mockReturnValue({ chat: jest.fn().mockReturnValue('mock-model') }),
}))

jest.mock('@/lib/agent', () => ({
  SYSTEM_PROMPT: 'You are a support agent.',
  tools: {},
}))

describe('POST /api/chat', () => {
  it('returns a streaming response', async () => {
    const req = new Request('http://localhost/api/chat', {
      method: 'POST',
      body: JSON.stringify({ messages: [{ role: 'user', content: 'How do I reset my TZ370?' }] }),
      headers: { 'Content-Type': 'application/json' },
    })

    const res = await POST(req)
    expect(res.headers.get('Content-Type')).toContain('text/event-stream')
  })

  it('calls streamText with the system prompt and tools', async () => {
    const { streamText } = require('ai')
    const req = new Request('http://localhost/api/chat', {
      method: 'POST',
      body: JSON.stringify({ messages: [{ role: 'user', content: 'test' }] }),
      headers: { 'Content-Type': 'application/json' },
    })

    await POST(req)
    expect(streamText).toHaveBeenCalledWith(
      expect.objectContaining({
        system: 'You are a support agent.',
        messages: expect.any(Array),
      })
    )
  })
})
