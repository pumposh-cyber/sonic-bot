import type { DocChunk, SearchResult, VectorStoreData } from './types'

let store: DocChunk[] | null = null

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, magA = 0, magB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    magA += a[i] * a[i]
    magB += b[i] * b[i]
  }
  if (magA === 0 || magB === 0) return 0
  return dot / (Math.sqrt(magA) * Math.sqrt(magB))
}

export function resetStore(): void {
  store = null
}

export function loadVectorStore(): DocChunk[] {
  if (!store) {
    const data = require('../data/vector-store.json') as VectorStoreData
    store = data.chunks
  }
  return store
}

export function searchDocs(queryEmbedding: number[], topK = 5): SearchResult[] {
  const chunks = loadVectorStore()
  return chunks
    .map(({ embedding, ...chunk }) => ({
      ...chunk,
      score: cosineSimilarity(queryEmbedding, embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
}
