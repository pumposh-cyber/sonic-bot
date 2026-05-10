import { tools, SYSTEM_PROMPT } from '../agent'

const mockEmbedding = new Array(1536).fill(0.1)
const mockResults = [
  {
    id: 'c1',
    text: 'Hold reset button for 10 seconds.',
    sourceUrl: 'https://sonicwall.com/kb/reset',
    title: 'Factory Reset',
    product: 'TZ Series',
    score: 0.95,
  },
]

jest.mock('../embeddings', () => ({ embed: jest.fn().mockResolvedValue(new Array(1536).fill(0.1)) }))
jest.mock('../vector-store', () => ({
  searchDocs: jest.fn().mockReturnValue([
    {
      id: 'c1',
      text: 'Hold reset button for 10 seconds.',
      sourceUrl: 'https://sonicwall.com/kb/reset',
      title: 'Factory Reset',
      product: 'TZ Series',
      score: 0.95,
    },
  ]),
}))

describe('SYSTEM_PROMPT', () => {
  it('instructs the model to call search_docs before answering', () => {
    expect(SYSTEM_PROMPT).toMatch(/search_docs/)
  })

  it('instructs the model to escalate when not confident', () => {
    expect(SYSTEM_PROMPT).toMatch(/escalate_to_support/)
  })

  it('instructs the model to cite source URLs', () => {
    expect(SYSTEM_PROMPT).toMatch(/source URL/i)
  })
})

describe('tools.search_docs', () => {
  it('is defined with a description and inputSchema', () => {
    expect(tools.search_docs.description).toBeTruthy()
    expect(tools.search_docs.inputSchema).toBeDefined()
  })

  it('execute() returns search results with sourceUrl and text', async () => {
    const result = await tools.search_docs.execute!({ query: 'reset TZ370' }, {} as any) as Array<{ sourceUrl: string; text: string }>
    expect(Array.isArray(result)).toBe(true)
    expect(result[0]).toHaveProperty('sourceUrl')
    expect(result[0]).toHaveProperty('text')
    const { embed } = require('../embeddings')
    expect(embed).toHaveBeenCalledWith('reset TZ370')
  })
})

describe('tools.escalate_to_support', () => {
  it('is defined with a description and inputSchema', () => {
    expect(tools.escalate_to_support.description).toBeTruthy()
    expect(tools.escalate_to_support.inputSchema).toBeDefined()
  })

  it('execute() returns an escalate action payload', async () => {
    const result = await tools.escalate_to_support.execute!(
      { summary: 'User cannot connect after firmware update' },
      {} as any
    ) as { action: string; summary: string }
    expect(result.action).toBe('escalate')
    expect(result.summary).toBe('User cannot connect after firmware update')
  })
})
