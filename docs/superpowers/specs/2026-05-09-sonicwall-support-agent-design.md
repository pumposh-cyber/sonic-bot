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

### System Architecture Diagram

```mermaid
graph TD
  subgraph Frontend
    W[① Widget<br/>Floating chat bubble]
    SA[② Standalone App<br/>/app route]
  end

  subgraph Agent Core ["Agent Core (Next.js API)"]
    CHAT[③ /api/chat<br/>streamText + tools]
    TICKET[/api/ticket<br/>Email submission]
  end

  subgraph Tools
    SD[search_docs<br/>query → top-5 chunks]
    ESC[escalate_to_support<br/>summary → email form]
  end

  subgraph Data
    VS[④ Vector Store<br/>mock: JSON · prod: Supabase pgvector]
    INGEST[⑤ Ingestion Script<br/>npm run ingest]
    SEED[data/seed-articles.json<br/>15-20 KB articles]
  end

  subgraph External
    OR[⑦ OpenRouter<br/>llama-3.3-70b default]
    OAI[OpenAI Embeddings<br/>text-embedding-3-small]
    RESEND[⑥ Resend<br/>Support email]
  end

  W -->|POST /api/chat| CHAT
  SA -->|POST /api/chat| CHAT
  SA -->|POST /api/ticket| TICKET
  CHAT --> SD
  CHAT --> ESC
  SD --> VS
  SD --> OAI
  CHAT --> OR
  TICKET --> RESEND
  INGEST --> SEED
  INGEST --> OAI
  INGEST --> VS
```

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

```mermaid
sequenceDiagram
  actor User
  participant UI as Widget / App
  participant API as /api/chat
  participant LLM as OpenRouter (LLM)
  participant VS as Vector Store
  participant Email as Resend

  User->>UI: Sends message
  UI->>API: POST /api/chat {messages, sessionId}
  API->>LLM: streamText with system prompt + tools
  LLM->>API: tool_call: search_docs(query)
  API->>VS: cosine similarity search
  VS-->>API: top-5 chunks + source URLs
  API-->>LLM: tool result

  alt Confident answer found
    LLM-->>UI: Stream answer + citation links
  else Docs insufficient
    LLM->>API: tool_call: escalate_to_support(summary)
    API-->>UI: Render inline escalation form
    User->>UI: Fills Name, Email, submits
    UI->>API: POST /api/ticket
    API->>Email: Send email with transcript
    Email-->>User: Confirmation
  end
```

---

## Doc Ingestion Pipeline

```mermaid
flowchart LR
  subgraph Mock
    A1[Manually curate\n15-20 KB articles] --> B1[data/seed-articles.json]
    B1 --> C[Chunk\n~400 tokens each]
  end

  subgraph Prod
    A2[Firecrawl\nsonicwall.com/support/knowledge-base] --> B2[~5000 articles\nclean markdown]
    B2 --> C
  end

  C --> D[Embed\nOpenAI text-embedding-3-small\n1536-dim vectors]
  D --> E{Store}
  E -->|Mock| F[data/vector-store.json\nin-memory at runtime]
  E -->|Prod| G[Supabase pgvector\ndocuments table]
  G --> H[Vercel Cron\nweekly re-crawl]
```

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

## Evaluation Strategy

Response quality is validated in two layers: offline (pre-deploy) and online (post-deploy).

### Offline Evals

Run via `npm run eval` in CI on every PR and before any production deploy.

**Golden dataset** — `evals/golden-dataset.json`: 30–50 hand-crafted Q&A pairs covering:
- Answerable questions (correct retrieval + answer expected)
- Unanswerable questions (escalation expected, not a hallucinated answer)
- Off-topic questions (polite decline expected)
- Edge cases (ambiguous product versions, partial info in docs)

**Metrics per run:**

| Metric | Definition | Target |
|--------|-----------|--------|
| Retrieval precision | Fraction of returned chunks that are relevant to the query | ≥ 0.80 |
| Answer correctness | LLM-as-judge: does the answer match the golden answer? | ≥ 0.85 |
| Hallucination rate | Answers containing claims not in retrieved chunks | ≤ 0.05 |
| Escalation accuracy | Correct escalation on unanswerable Qs | ≥ 0.90 |
| Off-topic rejection rate | Correct refusal on out-of-scope queries | ≥ 0.95 |

**LLM-as-judge:** A stronger judge model (e.g. `anthropic/claude-sonnet-4-6`) scores each answer against the golden answer and retrieved context on a 1–5 rubric. Results saved to `evals/results/YYYY-MM-DD.json` for trend tracking.

**CI gate:** PR fails if any metric drops below target. Threshold values stored in `evals/thresholds.json` so they can be tightened over time.

```mermaid
flowchart LR
  PR[PR opened] --> RUN[npm run eval]
  RUN --> RETRIEVE[Run each golden Q\nthrough search_docs]
  RETRIEVE --> ANSWER[Get agent answer]
  ANSWER --> JUDGE[LLM-as-judge\nscores answer 1-5]
  JUDGE --> METRICS[Compute metrics]
  METRICS --> CHECK{All metrics\npass thresholds?}
  CHECK -->|Yes| PASS[✓ CI passes]
  CHECK -->|No| FAIL[✗ CI fails\nshow regression report]
```

### Online Evals

Continuous monitoring of live traffic in production.

**Signals collected per conversation** (logged to `evals/online-log` or PostHog):

| Signal | How collected |
|--------|---------------|
| Escalation rate | % of sessions that trigger `escalate_to_support` |
| Tool call count per turn | Avg number of `search_docs` calls per message |
| User thumbs up / down | Optional in-chat feedback buttons |
| Session abandonment | User stops responding after an answer |
| Time-to-first-token | Streaming latency p50/p95 |

**LLM-as-judge sampling:** Every 6 hours, randomly sample 20 live conversations → run the same judge model used in offline evals → flag any conversation scoring ≤ 2/5 for human review.

**Alerting thresholds (trigger Slack / email alert):**

| Metric | Alert if... |
|--------|------------|
| Escalation rate | > 40% over a 1-hour window (retrieval may be broken) |
| Hallucination flag | Judge scores ≤ 2 on > 10% of sampled conversations |
| p95 latency | > 8 seconds |

```mermaid
flowchart TD
  LIVE[Live conversation] --> LOG[Log metadata + transcript]
  LOG --> SAMPLE{Sampled?\n1-in-N}
  SAMPLE -->|Yes| JUDGE[LLM-as-judge\nasync scoring]
  SAMPLE -->|No| METRICS2[Aggregate metrics\nescalation rate, latency]
  JUDGE --> FLAG{Score ≤ 2?}
  FLAG -->|Yes| REVIEW[Flag for human review]
  FLAG -->|No| METRICS2
  METRICS2 --> DASH[Dashboard / PostHog]
  METRICS2 --> ALERT{Threshold\nbreached?}
  ALERT -->|Yes| NOTIFY[Slack / email alert]
```

### Continuous Validation

- **Weekly doc freshness check:** Diff the live KB against the indexed vector store. New articles trigger an incremental ingest; deleted articles are tombstoned. Alerts if > 50 new articles are found (signals a major doc update).
- **Prompt regression suite:** Anytime the system prompt is edited, the full golden dataset re-runs automatically before the change can be merged.
- **Model upgrade path:** When switching `OPENROUTER_MODEL`, offline evals run against both old and new model side-by-side. New model must match or exceed all metric thresholds before the env var is updated in production.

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
├── evals/
│   ├── golden-dataset.json      # 30-50 Q&A pairs for offline evals
│   ├── thresholds.json          # CI pass/fail thresholds per metric
│   ├── run-evals.ts             # Eval runner script
│   └── results/                 # Per-run JSON results (trend tracking)
├── data/
│   ├── seed-articles.json       # 15–20 curated SonicWall KB articles
│   └── vector-store.json        # Generated by ingest script
├── public/
│   └── widget.js                # Embeddable widget bundle
└── .env.local
    # OPENROUTER_API_KEY
    # OPENROUTER_MODEL=meta-llama/llama-3.3-70b-instruct
    # OPENAI_API_KEY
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
- [ ] `npm run eval` passes all offline eval thresholds against seed articles

---

## Out of Scope (for now)

- MySonicWall API integration for authenticated ticket creation
- User authentication / session persistence server-side
- Community forum (community.sonicwall.com) as a doc source
- Multi-language support
