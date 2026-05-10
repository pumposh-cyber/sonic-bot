# SonicWall AI Support Bot

An AI-powered support assistant that answers questions from SonicWall documentation, and opens a pre-filled support ticket when it can't find a confident answer.

**Live demo:** https://sonic-bot.vercel.app — password: `sonicwall2024`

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

### 2. Get your API keys

#### OpenRouter (required — runs the AI model)

1. Go to [openrouter.ai](https://openrouter.ai) and create a free account
2. Click your avatar → **API Keys** → **Create Key**
3. Copy the key — it starts with `sk-or-v1-...`
4. Add $5 credit under **Credits** (GPT-4o Mini costs ~$0.002 per conversation)

#### OpenAI (required — powers doc search embeddings)

1. Go to [platform.openai.com](https://platform.openai.com) and sign in
2. Click **API Keys** in the left sidebar → **Create new secret key**
3. Copy the key — it starts with `sk-proj-...`
4. Make sure your account has billing enabled (embeddings cost fractions of a cent)

#### Resend (optional — sends ticket emails)

1. Go to [resend.com](https://resend.com) and create a free account
2. Click **API Keys** → **Create API Key**
3. Copy the key — it starts with `re_...`
4. If you skip this, escalated tickets are logged to the terminal instead

### 3. Set environment variables

```bash
cp .env.local.example .env.local
```

Open `.env.local` and fill in your keys:

```bash
OPENROUTER_API_KEY=sk-or-v1-your-key-here
OPENROUTER_MODEL=openai/gpt-4o-mini
OPENAI_API_KEY=sk-proj-your-key-here
RESEND_API_KEY=re_your-key-here          # optional
SUPPORT_EMAIL=you@yourcompany.com        # optional
DEMO_PASSWORD=sonicwall2024
```

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENROUTER_API_KEY` | Yes | Runs the chat model via OpenRouter |
| `OPENROUTER_MODEL` | Yes | Model ID — leave as `openai/gpt-4o-mini` |
| `OPENAI_API_KEY` | Yes | Powers the vector search embeddings |
| `RESEND_API_KEY` | No | Sends ticket emails — omit to log locally |
| `SUPPORT_EMAIL` | No | Where escalated tickets are emailed |
| `DEMO_PASSWORD` | Yes | Password for the demo login page |

### 4. Run the dev server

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

**Live deployment:** https://sonic-bot.vercel.app

To deploy your own copy:

### 1. Install the Vercel CLI

```bash
npm i -g vercel
```

### 2. Link the project

```bash
vercel login
vercel link
```

### 3. Add environment variables

Run each command and paste the value when prompted:

```bash
vercel env add OPENROUTER_API_KEY   # sk-or-v1-...
vercel env add OPENAI_API_KEY       # sk-proj-...
vercel env add OPENROUTER_MODEL     # openai/gpt-4o-mini
vercel env add DEMO_PASSWORD        # sonicwall2024
vercel env add RESEND_API_KEY       # re_... (optional)
vercel env add SUPPORT_EMAIL        # you@yourcompany.com (optional)
```

Select **Production**, **Preview**, and **Development** for each key when asked.

### 4. Deploy

```bash
vercel --prod
```

Vercel will print the live URL when done.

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
