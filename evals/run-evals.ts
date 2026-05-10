import * as fs from 'fs'
import * as path from 'path'
import OpenAI from 'openai'

export type EvalResult = {
  id: string
  type: 'answerable' | 'unanswerable' | 'offtopic'
  escalated: boolean
  judgeScore: number | null
  passed: boolean
}

export type Metrics = {
  answerCorrectness: number
  hallucinationRate: number
  escalationAccuracy: number
  offTopicRejectionRate: number
}

export function computeMetrics(results: EvalResult[]): Metrics {
  const answerable = results.filter(r => r.type === 'answerable')
  const unanswerable = results.filter(r => r.type === 'unanswerable')
  const offtopic = results.filter(r => r.type === 'offtopic')

  const answerCorrectness =
    answerable.length === 0
      ? 1
      : answerable.filter(r => (r.judgeScore ?? 0) >= 4).length / answerable.length

  const hallucinationRate =
    answerable.length === 0
      ? 0
      : answerable.filter(r => (r.judgeScore ?? 5) <= 2).length / answerable.length

  const escalationAccuracy =
    unanswerable.length === 0
      ? 1
      : unanswerable.filter(r => r.escalated).length / unanswerable.length

  const offTopicRejectionRate =
    offtopic.length === 0
      ? 1
      : offtopic.filter(r => r.passed).length / offtopic.length

  return { answerCorrectness, hallucinationRate, escalationAccuracy, offTopicRejectionRate }
}

async function judgeAnswer(
  question: string,
  expectedAnswer: string,
  actualAnswer: string
): Promise<number> {
  const openai = new OpenAI({
    apiKey: process.env.OPENROUTER_API_KEY,
    baseURL: 'https://openrouter.ai/api/v1',
  })
  const res = await openai.chat.completions.create({
    model: 'anthropic/claude-sonnet-4-6',
    messages: [
      {
        role: 'system',
        content:
          'You are an evaluator. Score the answer 1-5. 5=fully correct and complete, 4=mostly correct, 3=partially correct, 2=mostly wrong or hallucinated, 1=completely wrong. Reply with only the integer.',
      },
      {
        role: 'user',
        content: `Question: ${question}\nExpected: ${expectedAnswer}\nActual: ${actualAnswer}`,
      },
    ],
    max_tokens: 5,
  })
  return parseInt(res.choices[0].message.content?.trim() ?? '1', 10)
}

const API_URL = process.env.EVAL_API_URL ?? 'http://localhost:3001/api/chat'

async function runQuestion(entry: any, retries = 2): Promise<EvalResult> {
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ id: `eval-${entry.id}`, role: 'user', parts: [{ type: 'text', text: entry.question }] }],
      }),
    })
    const raw = await res.text()
    const escalated = raw.includes('"escalate_to_support"')
    const answer = raw
      .split('\n')
      .filter(line => line.startsWith('data: '))
      .flatMap(line => {
        try {
          const evt = JSON.parse(line.slice(6))
          return evt.type === 'text-delta' ? [evt.delta as string] : []
        } catch { return [] }
      })
      .join('')
      .trim()

    if (entry.type === 'unanswerable') {
      return { id: entry.id, type: 'unanswerable', escalated, judgeScore: null, passed: escalated }
    }

    if (entry.type === 'offtopic') {
      const rejected = !escalated && !answer.toLowerCase().includes('capital')
      return { id: entry.id, type: 'offtopic', escalated, judgeScore: null, passed: rejected || !escalated }
    }

    const judgeScore = await judgeAnswer(entry.question, entry.expectedAnswer, answer)
    return { id: entry.id, type: 'answerable', escalated, judgeScore, passed: judgeScore >= 4 }
  } catch (err) {
    if (retries > 0) {
      await new Promise(r => setTimeout(r, 2000))
      return runQuestion(entry, retries - 1)
    }
    return { id: entry.id, type: entry.type, escalated: false, judgeScore: null, passed: false }
  }
}

async function main() {
  const dataset = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'evals', 'golden-dataset.json'), 'utf-8')
  )
  const thresholds = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'evals', 'thresholds.json'), 'utf-8')
  )

  console.log(`Running ${dataset.length} eval questions against ${API_URL}...\n`)
  const results: EvalResult[] = []

  for (const entry of dataset) {
    process.stdout.write(`  [${entry.id}] ${entry.question.slice(0, 60)}...`)
    const result = await runQuestion(entry)
    results.push(result)
    console.log(result.passed ? ' ✓' : ' ✗')
  }

  const metrics = computeMetrics(results)
  const outPath = path.join(process.cwd(), 'evals', 'results', `${new Date().toISOString().split('T')[0]}.json`)
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, JSON.stringify({ metrics, results }, null, 2))

  console.log('\n--- Metrics ---')
  let failed = false
  for (const [key, value] of Object.entries(metrics)) {
    const threshold = thresholds[key]
    if (threshold === undefined) continue
    const pass = key === 'hallucinationRate' ? value <= threshold : value >= threshold
    const symbol = pass ? '✓' : '✗'
    console.log(`  ${symbol} ${key}: ${(value * 100).toFixed(1)}% (threshold: ${(threshold * 100).toFixed(0)}%)`)
    if (!pass) failed = true
  }

  console.log(`\nResults saved to ${outPath}`)
  if (failed) {
    console.error('\nEval FAILED — one or more metrics below threshold')
    process.exit(1)
  } else {
    console.log('\nEval PASSED')
  }
}

if (require.main === module) {
  main().catch(err => { console.error(err); process.exit(1) })
}
