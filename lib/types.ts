export type DocChunk = {
  id: string
  text: string
  sourceUrl: string
  title: string
  product: string
  embedding: number[]
}

export type SearchResult = Omit<DocChunk, 'embedding'> & {
  score: number
}

export type SeedArticle = {
  title: string
  url: string
  product: string
  content: string
}

export type VectorStoreData = {
  chunks: DocChunk[]
}

export type EscalationPayload = {
  action: 'escalate'
  summary: string
}

export type TicketRequest = {
  name: string
  email: string
  product: string
  description: string
  transcript: string
}
