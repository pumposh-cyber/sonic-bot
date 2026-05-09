import { searchDocs, loadVectorStore, resetStore } from '../vector-store'
import type { DocChunk } from '../types'

// Helper: build a unit vector in direction of index i
function unitVector(dim: number, hotIndex: number): number[] {
  return Array.from({ length: dim }, (_, i) => (i === hotIndex ? 1 : 0))
}

const mockChunks: DocChunk[] = [
  {
    id: 'chunk-1',
    text: 'To factory reset a TZ370, hold the reset button for 10 seconds.',
    sourceUrl: 'https://www.sonicwall.com/support/knowledge-base/factory-reset/kA1',
    title: 'Factory Reset TZ Series',
    product: 'TZ Series',
    embedding: unitVector(1536, 0),
  },
  {
    id: 'chunk-2',
    text: 'To configure SSL VPN, navigate to VPN > SSL VPN > Server Settings.',
    sourceUrl: 'https://www.sonicwall.com/support/knowledge-base/ssl-vpn/kA2',
    title: 'Configure SSL VPN',
    product: 'SonicOS',
    embedding: unitVector(1536, 1),
  },
  {
    id: 'chunk-3',
    text: 'Update firmware via System > Firmware & Backups > Upload Firmware.',
    sourceUrl: 'https://www.sonicwall.com/support/knowledge-base/firmware/kA3',
    title: 'Update SonicOS Firmware',
    product: 'SonicOS',
    embedding: unitVector(1536, 2),
  },
]

jest.mock('../../data/vector-store.json', () => ({ chunks: mockChunks }), { virtual: true })

describe('loadVectorStore', () => {
  beforeEach(() => resetStore())

  it('loads chunks from the JSON file', () => {
    const chunks = loadVectorStore()
    expect(chunks).toHaveLength(3)
    expect(chunks[0].id).toBe('chunk-1')
  })
})

describe('searchDocs', () => {
  beforeEach(() => resetStore())

  it('returns top-k results sorted by cosine similarity', () => {
    const queryEmbedding = unitVector(1536, 1) // matches chunk-2 exactly
    const results = searchDocs(queryEmbedding, 2)
    expect(results).toHaveLength(2)
    expect(results[0].id).toBe('chunk-2')
    expect(results[0].score).toBeCloseTo(1)
  })

  it('omits the embedding field from results', () => {
    const results = searchDocs(unitVector(1536, 0), 1)
    expect(results[0]).not.toHaveProperty('embedding')
  })

  it('respects the topK limit', () => {
    const results = searchDocs(unitVector(1536, 0), 1)
    expect(results).toHaveLength(1)
  })
})
