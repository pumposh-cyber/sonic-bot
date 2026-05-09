# SonicWall Support Agent — Design Spec

**Date:** 2026-05-09  
**Status:** Approved  
**Stack:** Next.js (App Router) · TypeScript · Vercel AI SDK · OpenRouter · Resend

---

## Overview

An LLM-powered support agent for [sonicwall.com/support](https://www.sonicwall.com/support) that answers questions exclusively from SonicWall's official documentation. When confidence is insufficient, it collects user details and sends a support email. The agent is built in two phases: a validated mock first, then production.

**Users:** End customers, internal support staff, and partners/resellers — all via a public-facing interface.

---

## Architecture

### Components

| # | Component | Tech | Notes |
|---|-----------|------|-------|
| ① | Widget | Next.js + embeddable `<script>` | Floating chat bubble on sonicwall.com/support |
| ② | Standalone App | Next.js `/app` route | Full-page chat with session history |
| ③ | `/api/chat` | Vercel AI SDK `streamText` | Agent core — tool definitions injected here |
| ④ | Vector Store | In-memory JSON (mock) → Supabase pgvector (prod) | Stores chunked + embedded doc articles |
| ⑤ | Ingestion Script | `npm run ingest` | Chunks, embeds, and stores docs |
| ⑥ | Email | Resend API | Sends support email with conversation transcript |
| ⑦ | LLM Gateway | OpenRouter | Single API key, model swappable via env var |

### LLM Model

- **Default (dev/mock):** `meta-llama/llama-3.3-70b-instruct` via OpenRouter
- **Production:** `anthropic/claude-sonnet-4-6` via OpenRouter
- **Swap:** Set `OPENROUTER_MODEL` env var — zero code changes required
- **Integration:** `createOpenAI({ baseURL: 'https://openrouter.ai/api/v1' })` from `@ai-sdk/openai`

---

## Agent Design

### Tools

**`search_docs(query: string)`**
- Embeds the query using OpenAI `text-embedding-3-small` (separate from OpenRouter — embeddings need OpenAI directly)
- Runs cosine similarity search against the vector store
- Returns top-5 chunks: `{ id, text, sourceUrl, title, product }`
- The model must call this before answering any question

**`escalate_to_support(summary: string)`**
- Called when the model cannot find a confident answer from retrieved docs
- Returns a structured payload that triggers the email capture form in the UI
- `summary` is pre-filled into the ticket form as the issue description

### System Prompt (key constraints)

```
You are a SonicWall support assistant. You ONLY answer questions based on 
retrieved documentation — never from general knowledge. Always call 
search_docs before answering. If the retrieved chunks do not contain a 
confident answer, call escalate_to_support instead of guessing. Scope 
responses to SonicWall products only — politely decline off-topic queries. 
Always cite the source article URL in your answer.
```

---

## Conversation Turn Flow

1. User sends message → `POST /api/chat` with `{ messages, sessionId }`
2. System prompt applied with tool definitions
3. Model calls `search_docs(query)` → receives top-5 chunks
4. **Happy path:** Model streams answer grounded in chunks + cites source URL(s)
5. **Escalation path:** Model calls `escalate_to_support(summary)` → UI renders inline email form → on submit, Resend sends email to support inbox with full conversation transcript

---

## Doc Ingestion Pipeline

### Mock Mode (for validation)

1. **Seed articles** — manually curate 15–20 high-value KB articles (SSL VPN, IPSec VPN, factory reset, SonicOS update, firewall rules, content filtering) → save to `data/seed-articles.json`
2. **Chunk** — split into ~400-token chunks, preserving title, URL, product, section heading
3. **Embed** — OpenAI `text-embedding-3-small`, each chunk → 1536-dim vector
4. **Store** — write to `data/vector-store.json`, loaded into memory at server start

Run: `npm run ingest` — one-time setup, ~2 min for 20 articles.

### Production Mode (post-validation)

1. **Crawl** — Firecrawl handles Imperva/JS rendering, crawls full KB + TechDocs (~5,000 articles)
2. **Filter** — remove nav/footer boilerplate, deduplicate by URL
3. **Chunk + Embed** — same logic as mock, batch with rate limiting
4. **Store** — Supabase pgvector `documents` table: `(id, content, embedding, metadata)`
5. **Refresh** — Vercel Cron job: weekly re-crawl with diff-only updates

---

## UI

### Widget (Surface ①)

- Floating `💬` FAB in bottom-right corner, embedded via `<script>` tag
- Expands to a 320px chat panel — no page navigation, no login required
- SonicWall brand colours (`#0a2e6e` navy header)
- Embeddable on any page via: `<script src="https://<domain>/widget.js"></script>`

### Standalone App (Surface ②)

- Full-page chat at `/app`
- Left sidebar: session history (stored in `localStorage`)
- Main area: streaming chat with markdown rendering and citation cards
- No login required for Q&A; email captured only at ticket submission

### Escalation Form (both surfaces)

- Renders **inline in the chat thread** — no modal, no page change
- Fields: Name, Email, Product (pre-filled from context), Issue description (pre-filled from `summary`)
- On submit → `POST /api/ticket` → Resend API → email to support inbox with full transcript
- Confirmation message: "Ticket submitted — you'll hear back within 24 hours"

---

## File Structure

```
sonic-bot/
├── app/
│   ├── page.tsx                 # Widget embed demo / landing
│   ├── app/
│   │   └── page.tsx             # Standalone full-page chat
│   └── api/
│       ├── chat/route.ts        # Agent core — streamText + tools
│       └── ticket/route.ts      # Email submission via Resend
├── components/
│   ├── ChatWidget.tsx           # Embeddable floating widget
│   ├── ChatApp.tsx              # Full-page standalone chat
│   ├── ChatMessage.tsx          # Message bubble + citation card
│   └── EscalationForm.tsx      # Inline ticket form
├── lib/
│   ├── agent.ts                 # Tool definitions + system prompt
│   ├── vector-store.ts          # In-memory search (mock)
│   └── embeddings.ts            # text-embedding-3-small wrapper
├── scripts/
│   └── ingest.ts                # Doc ingestion pipeline
├── data/
│   ├── seed-articles.json       # 15–20 curated SonicWall KB articles
│   └── vector-store.json        # Generated by ingest script
├── public/
│   └── widget.js                # Embeddable widget bundle
└── .env.local
    # OPENROUTER_API_KEY
    # OPENROUTER_MODEL=meta-llama/llama-3.3-70b-instruct
    # RESEND_API_KEY
    # SUPPORT_EMAIL=support@sonicwall.com
```

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENROUTER_API_KEY` | Yes | OpenRouter API key (LLM completions) |
| `OPENROUTER_MODEL` | No | Model string — defaults to `meta-llama/llama-3.3-70b-instruct` |
| `OPENAI_API_KEY` | Yes | OpenAI API key (embeddings only — `text-embedding-3-small`) |
| `RESEND_API_KEY` | Yes | Resend API key for email |
| `SUPPORT_EMAIL` | Yes | Destination inbox for escalated tickets |

---

## Mock Build Plan

The mock uses the full production architecture with two simplifications:
1. Doc source is `data/seed-articles.json` (manual) instead of a live Firecrawl crawl
2. Vector store is an in-memory JSON file instead of Supabase pgvector

**Validation criteria for the mock:**
- [ ] Agent answers correctly from seeded articles
- [ ] Agent refuses to answer off-topic questions
- [ ] Agent escalates when query has no good doc match
- [ ] Escalation form pre-fills correctly and sends email
- [ ] Widget embeds and works on a test HTML page
- [ ] Switching `OPENROUTER_MODEL` changes the model with no code change

---

## Out of Scope (for now)

- MySonicWall API integration for authenticated ticket creation
- User authentication / session persistence server-side
- Community forum (community.sonicwall.com) as a doc source
- Multi-language support
- Analytics / feedback loop on answer quality
