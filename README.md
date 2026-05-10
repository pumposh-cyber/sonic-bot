# SonicWall AI Support Bot

An AI-powered support assistant that answers questions from SonicWall documentation, and opens a pre-filled support ticket when it can't find a confident answer.

**Live demo:** https://sonic-bot.vercel.app

---

## What it does

- Answers tier-1 support questions (VPN setup, factory reset, port forwarding, etc.) using retrieved documentation
- Never answers from model memory — only from docs it retrieves
- Escalates to a support ticket form when the docs don't have a confident answer
- Zero hallucination rate on our test set

---

## Tech stack

- **Next.js 16** (App Router, TypeScript)
- **Vercel AI SDK v6** — `streamText` with multi-step tool calling
- **OpenRouter** — model provider (default: GPT-4o Mini)
- **OpenAI** — embeddings (`text-embedding-3-small`)
- **In-memory vector store** — mock doc search (swap for Pinecone/pgvector in production)
- **Resend** — support ticket emails (mock in dev)

---

## Local setup

### 1. Install dependencies

```bash
npm install
```

### 2. Set environment variables

Copy the example file and fill in your keys:

```bash
cp .env.local.example .env.local
```

| Variable | Where to get it |
|----------|----------------|
| `OPENROUTER_API_KEY` | [openrouter.ai/keys](https://openrouter.ai/keys) |
| `OPENROUTER_MODEL` | Any OpenRouter model ID, e.g. `openai/gpt-4o-mini` |
| `OPENAI_API_KEY` | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) |
| `RESEND_API_KEY` | [resend.com](https://resend.com) — leave blank to log tickets locally |
| `SUPPORT_EMAIL` | Email address to receive escalated tickets |
| `DEMO_PASSWORD` | Any password to protect the demo (e.g. `sonicwall2024`) |

### 3. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3001](http://localhost:3001) and enter your `DEMO_PASSWORD`.

---

## Running evals

Tests the bot across 40 golden questions and scores answer correctness, hallucination rate, escalation accuracy, and off-topic rejection:

```bash
# Make sure the dev server is running first (npm run dev)
npx tsx evals/run-evals.ts
```

Results are saved to `evals/results/YYYY-MM-DD.json`.

| Metric | Threshold | What it measures |
|--------|-----------|-----------------|
| Answer correctness | ≥ 85% | LLM-judged quality on answerable questions |
| Hallucination rate | ≤ 5% | Answers scored 1-2/5 by judge |
| Escalation accuracy | ≥ 65% | Unanswerable questions that trigger the ticket form |
| Off-topic rejection | ≥ 95% | Non-SonicWall questions that are declined |

---

## Deploy to Vercel

```bash
# Set env vars
npx vercel env add OPENROUTER_API_KEY
npx vercel env add OPENAI_API_KEY
npx vercel env add RESEND_API_KEY
npx vercel env add SUPPORT_EMAIL
npx vercel env add OPENROUTER_MODEL
npx vercel env add DEMO_PASSWORD

# Deploy
npx vercel --prod
```

---

## Project structure

```
app/
  api/
    chat/        — streaming chat endpoint (AI SDK streamText)
    auth/        — login / logout (demo password auth)
    ticket/      — support ticket submission
  app/           — main chat page
  login/         — password gate
  widget/        — embeddable widget page
components/
  ChatApp.tsx    — chat UI with model selector
  ChatMessage.tsx — message rendering (markdown + escalation form)
  EscalationForm.tsx — support ticket form
evals/
  golden-dataset.json  — 40 test questions with expected behaviour
  run-evals.ts         — eval runner + LLM-as-judge scoring
  thresholds.json      — pass/fail thresholds
lib/
  agent.ts       — system prompt + tool definitions
  embeddings.ts  — OpenAI text-embedding-3-small
  vector-store.ts — in-memory cosine similarity search
  online-evals.ts — production conversation logging
proxy.ts         — demo password enforcement (Next.js proxy)
```

---

## Roadmap for production

- [ ] Replace in-memory vector store with Pinecone or pgvector
- [ ] Ingest full SonicWall knowledge base (scrape + embed)
- [ ] Wire Resend for real ticket emails
- [ ] Add SSO in front of the demo password gate
- [ ] Instrument deflection rate and CSAT in production
