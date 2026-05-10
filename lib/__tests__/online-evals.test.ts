import { shouldSample, buildConversationLog } from '../online-evals'

describe('shouldSample', () => {
  it('returns true roughly 1-in-N times (statistical test)', () => {
    const N = 10
    const trials = 1000
    let hits = 0
    for (let i = 0; i < trials; i++) {
      if (shouldSample(N)) hits++
    }
    expect(hits).toBeGreaterThan(50)
    expect(hits).toBeLessThan(200)
  })
})

describe('buildConversationLog', () => {
  it('serializes messages into a readable transcript', () => {
    const messages = [
      { role: 'user' as const, content: 'How do I reset?' },
      { role: 'assistant' as const, content: 'Hold the button.' },
    ]
    const log = buildConversationLog(messages, false, 1200)
    expect(log.transcript).toContain('User: How do I reset?')
    expect(log.transcript).toContain('Bot: Hold the button.')
    expect(log.escalated).toBe(false)
    expect(log.ttftMs).toBe(1200)
    expect(log.timestamp).toBeDefined()
  })
})
