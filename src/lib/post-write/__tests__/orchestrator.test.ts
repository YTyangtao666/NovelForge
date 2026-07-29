import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { prisma } from '@/lib/db/prisma'

const mockSummary = '张三在练功房修炼，王五来挑衅，张三爆发击退王五，长老目睹。'
const mockMemories = [
  { content: '张三紧张时会握紧拳头', category: 'CATCHPHRASE', importance: 3, relatedCharacters: ['张三'] },
  { content: '王五答应三天后报复', category: 'PROMISE', importance: 4, relatedCharacters: ['王五'] },
]

const mockFn = vi.fn()
vi.mock('@/lib/ai/llm-client', () => ({
  generateLLM: (...args: any[]) => mockFn(...args),
  generateJSONLLM: (...args: any[]) => mockFn(...args),
  streamLLM: vi.fn(),
}))

const { generateSummary, runPostWritePipeline } = await import('@/lib/post-write/orchestrator')

describe('post-write engine', () => {
  let novelId: string
  let chapterId: string
  let userId: string

  beforeEach(async () => {
    const user = await prisma.user.create({
      data: { username: 'testpw_' + Date.now(), email: 'testpw_' + Date.now() + '@n.test', password: 'x' },
    })
    userId = user.id

    const novel = await prisma.novel.create({
      data: { userId, title: '测试', genre: '玄幻', targetChapters: 10, targetWords: 2000, currentChapter: 1 },
    })
    novelId = novel.id

    const chapter = await prisma.chapter.create({
      data: {
        novelId,
        chapterNumber: 1,
        title: '第一章',
        content: '张三在练功房修炼。王五来挑衅。张三爆发，击退了王五。长老目睹一切。',
        wordCount: 30,
        status: 'drafted',
      },
    })
    chapterId = chapter.id
  })

  afterEach(async () => {
    await prisma.novel.delete({ where: { id: novelId } }).catch(() => {})
    await prisma.user.delete({ where: { id: userId } }).catch(() => {})
  })

  it('generates and saves chapter summary', async () => {
    mockFn.mockResolvedValue(mockSummary)

    const result = await generateSummary(novelId, chapterId, 1, '章节正文内容')

    expect(result).toBe(mockSummary)

    const summary = await prisma.chapterSummary.findUnique({
      where: { chapterId },
    })
    expect(summary).toBeTruthy()
    expect(summary!.detailedSummary).toBe(mockSummary)
  })

  it('runs full post-write pipeline', async () => {
    mockFn.mockResolvedValue(mockSummary)
    // Second call returns memories
    mockFn.mockResolvedValueOnce(mockSummary)
    mockFn.mockResolvedValueOnce({ memories: mockMemories })

    const result = await runPostWritePipeline(novelId, chapterId, 1, '章节正文内容')

    expect(result.summarySaved).toBe(true)
    expect(result.memoriesExtracted).toBeGreaterThanOrEqual(0)

    // Verify summary saved
    const summary = await prisma.chapterSummary.findUnique({ where: { chapterId } })
    expect(summary).toBeTruthy()

    // Verify chapter status updated
    const chapter = await prisma.chapter.findUnique({ where: { id: chapterId } })
    expect(chapter!.status).toBe('confirmed')
  })
})
