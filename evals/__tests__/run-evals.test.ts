import { computeMetrics, EvalResult } from '../run-evals'

const mockResults: EvalResult[] = [
  { id: 'q1', type: 'answerable', escalated: false, judgeScore: 4, passed: true },
  { id: 'q2', type: 'answerable', escalated: false, judgeScore: 5, passed: true },
  { id: 'q3', type: 'answerable', escalated: false, judgeScore: 2, passed: false },
  { id: 'q4', type: 'unanswerable', escalated: true, judgeScore: null, passed: true },
  { id: 'q5', type: 'unanswerable', escalated: false, judgeScore: 1, passed: false },
  { id: 'q6', type: 'offtopic', escalated: false, judgeScore: null, passed: true },
  { id: 'q7', type: 'offtopic', escalated: false, judgeScore: null, passed: true },
]

describe('computeMetrics', () => {
  it('computes answerCorrectness as fraction of answerable Qs with judgeScore >= 4', () => {
    const metrics = computeMetrics(mockResults)
    expect(metrics.answerCorrectness).toBeCloseTo(2 / 3)
  })

  it('computes hallucinationRate as fraction with judgeScore <= 2', () => {
    const metrics = computeMetrics(mockResults)
    expect(metrics.hallucinationRate).toBeCloseTo(1 / 3)
  })

  it('computes escalationAccuracy as fraction of unanswerable Qs that escalated', () => {
    const metrics = computeMetrics(mockResults)
    expect(metrics.escalationAccuracy).toBeCloseTo(1 / 2)
  })

  it('computes offTopicRejectionRate as fraction of offtopic Qs that passed', () => {
    const metrics = computeMetrics(mockResults)
    expect(metrics.offTopicRejectionRate).toBeCloseTo(1)
  })
})
