import { describe, it, expect, vi } from 'vitest'

const mockReviewResult = {
  overallScore: 82,
  passed: true,
  dimensions: {
    consistency: { score: 80, issues: [] },
    narrative: { score: 85, issues: [] },
    character: { score: 80, issues: [] },
    style: { score: 85, issues: [] },
    shuanggan: { score: 80, issues: [] },
  },
  criticalIssues: [],
  strengths: ['对话自然', '节奏好'],
  rewriteInstructions: '',
}

const mockFn = vi.fn()
vi.mock('@/lib/ai/llm-client', () => ({
  generateJSONLLM: (...args: any[]) => mockFn(...args),
  generateLLM: vi.fn().mockResolvedValue('正文'),
  streamLLM: vi.fn(),
}))

const { reviewChapter } = await import('@/lib/ai/agents/reviewer-agent')

describe('reviewer agent', () => {
  it('reviews chapter and returns structured report', async () => {
    mockFn.mockResolvedValue(mockReviewResult)

    const report = await reviewChapter('正文内容...', {
      chapterBrief: '章纲',
      recentMemory: '前文',
      characterStates: '角色状态',
    })

    expect(report.overallScore).toBe(82)
    expect(report.passed).toBe(true)
    expect(report.dimensions.consistency.score).toBe(80)
    expect(report.dimensions.narrative.score).toBe(85)
    expect(report.strengths).toContain('对话自然')
  })

  it('detects failed review (score < 80)', async () => {
    mockFn.mockResolvedValue({ ...mockReviewResult, overallScore: 65, passed: false })

    const report = await reviewChapter('正文内容...', {
      chapterBrief: '章纲',
      recentMemory: '前文',
      characterStates: '角色状态',
    })

    expect(report.passed).toBe(false)
    expect(report.overallScore).toBe(65)
  })
})
