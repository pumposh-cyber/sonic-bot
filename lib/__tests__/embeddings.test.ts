import { embed } from '../embeddings'

const mockEmbedding = Array.from({ length: 1536 }, (_, i) => i * 0.001)

jest.mock('openai', () => {
  const embedding = Array.from({ length: 1536 }, (_, i) => i * 0.001)
  return {
    __esModule: true,
    default: jest.fn().mockImplementation(() => ({
      embeddings: {
        create: jest.fn().mockResolvedValue({
          data: [{ embedding }],
        }),
      },
    })),
  }
})

describe('embed', () => {
  it('returns a 1536-dimensional vector for a text input', async () => {
    const result = await embed('How do I reset my TZ370?')
    expect(result).toHaveLength(1536)
    expect(result[0]).toBeCloseTo(0)
    expect(result[1]).toBeCloseTo(0.001)
  })

  it('calls the text-embedding-3-small model', async () => {
    const OpenAI = require('openai').default
    await embed('test')
    // mock.results[0].value is the object returned by new OpenAI()
    const instance = OpenAI.mock.results[0].value
    expect(instance.embeddings.create).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'text-embedding-3-small' })
    )
  })
})
