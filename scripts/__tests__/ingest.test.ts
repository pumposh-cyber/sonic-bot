// Mock embeddings so that importing ingest.ts does not require OPENAI_API_KEY
jest.mock('@/lib/embeddings', () => ({
  embed: jest.fn().mockResolvedValue([]),
}))

import { chunkArticle, buildChunks } from '../ingest'
import type { SeedArticle } from '@/lib/types'

const sampleArticle: SeedArticle = {
  title: 'Test Article',
  url: 'https://sonicwall.com/kb/test',
  product: 'TZ Series',
  content: 'A '.repeat(300), // 600 chars — should produce at least 1 chunk
}

describe('chunkArticle', () => {
  it('returns at least one chunk for any non-empty article', () => {
    const chunks = chunkArticle(sampleArticle)
    expect(chunks.length).toBeGreaterThanOrEqual(1)
  })

  it('each chunk preserves title, sourceUrl, product metadata', () => {
    const chunks = chunkArticle(sampleArticle)
    for (const chunk of chunks) {
      expect(chunk.title).toBe(sampleArticle.title)
      expect(chunk.sourceUrl).toBe(sampleArticle.url)
      expect(chunk.product).toBe(sampleArticle.product)
    }
  })

  it('assigns unique ids to each chunk', () => {
    const chunks = chunkArticle(sampleArticle)
    const ids = chunks.map(c => c.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('each chunk text does not exceed ~1600 characters', () => {
    const chunks = chunkArticle(sampleArticle)
    for (const chunk of chunks) {
      expect(chunk.text.length).toBeLessThanOrEqual(1600)
    }
  })
})

describe('buildChunks', () => {
  it('processes multiple articles and returns a flat array', () => {
    const articles = [sampleArticle, { ...sampleArticle, title: 'Article 2', url: 'https://sonicwall.com/kb/2' }]
    const chunks = buildChunks(articles)
    expect(chunks.length).toBeGreaterThanOrEqual(2)
  })
})
