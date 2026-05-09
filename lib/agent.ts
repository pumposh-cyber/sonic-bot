import { tool } from 'ai'
import { z } from 'zod'
import type { EscalationPayload } from './types'
import { embed } from './embeddings'
import { searchDocs } from './vector-store'

export const SYSTEM_PROMPT = `You are a SonicWall support assistant. You ONLY answer questions based on documentation retrieved via search_docs — never from general knowledge or memory.

Rules:
1. Always call search_docs before answering any question. Never skip this step.
2. Base your answer only on the retrieved chunks. If they do not contain enough information to answer confidently, call escalate_to_support instead of guessing.
3. Always cite the source article URL at the end of your answer.
4. If the question is unrelated to SonicWall products, politely decline and suggest the user visit sonicwall.com/support.
5. Be concise and technical. Users are IT professionals.`

export const tools = {
  search_docs: tool({
    description: 'Search SonicWall support documentation for relevant articles and knowledge base entries.',
    parameters: z.object({
      query: z.string().describe('The search query derived from the user question'),
    }),
    execute: async ({ query }) => {
      try {
        const embedding = await embed(query)
        return searchDocs(embedding, 5)
      } catch {
        return [{ id: 'error', text: 'Search unavailable. Please try again.', sourceUrl: '', title: 'Error', product: '', score: 0 }]
      }
    },
  }),

  escalate_to_support: tool({
    description: 'Use this when you cannot find a confident answer in the documentation. This will show the user a support ticket form.',
    parameters: z.object({
      summary: z.string().describe('A 1-2 sentence summary of the issue to pre-fill in the support ticket'),
    }),
    execute: async ({ summary }): Promise<EscalationPayload> => ({
      action: 'escalate',
      summary,
    }),
  }),
}
