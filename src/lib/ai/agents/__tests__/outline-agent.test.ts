import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { prisma } from '@/lib/db/prisma'

// Use separate mocks per test with mockImplementation
const mockOutlineResult = {
  title: '剑破苍穹',
  core_prompt: '玄幻爽文风格',
  story_synopsis: '废柴少年张三偶得神秘黑剑',
  chapters: [
    { num: 1, title: '初入修仙', outline: '张三从凡人进入修仙界' },
    { num: 2, title: '黑剑苏醒', outline: '黑剑力量觉醒' },
    { num: 3, title: '暗流涌动', outline: '长老注意到张三' },
  ],
}

const mockCardsResult = [
  { title: '主线推进', scenes: [{ sequence: 1, type: 'setup', location: '练功房', characters: ['张三'], event: '修炼', mood: '平静', targetWords: 500 }], chapter_goal: '展示隐忍', end_hook: '长老出现', target_word_count: 2000 },
  { title: '意外转折', scenes: [{ sequence: 1, type: 'setup', location: '练功房', characters: ['张三'], event: '暗杀', mood: '紧张', targetWords: 500 }], chapter_goal: '展示应变', end_hook: '黑剑异变', target_word_count: 2000 },
  { title: '情感深挖', scenes: [{ sequence: 1, type: 'setup', location: '梦境', characters: ['张三'], event: '回忆', mood: '忧伤', targetWords: 500 }], chapter_goal: '展示内心', end_hook: '含泪选择', target_word_count: 2000 },
]

const mockFn = vi.fn()

vi.mock('@/lib/ai/llm-client', () => ({
  generateJSONLLM: (...args: any[]) => mockFn(...args),
  generateLLM: vi.fn().mockResolvedValue('正文内容'),
  streamLLM: vi.fn(),
}))

// Import after mock
const { generateOutline, generateChapterBriefCards } = await import('@/lib/ai/agents/outline-agent')

describe('outline agent', () => {
  let novelId: string
  let userId: string

  beforeEach(async () => {
    mockFn.mockReset()
    const user = await prisma.user.create({
      data: { username: 'testout_' + Date.now(), email: 'testout_' + Date.now() + '@n.test', password: 'x' },
    })
    userId = user.id
    const novel = await prisma.novel.create({
      data: { userId, title: '剑破苍穹', genre: '玄幻', targetChapters: 3, targetWords: 2000 },
    })
    novelId = novel.id
  })

  afterEach(async () => {
    await prisma.novel.delete({ where: { id: novelId } }).catch(() => {})
    await prisma.user.delete({ where: { id: userId } }).catch(() => {})
  })

  it('generates outline and saves chapters to DB', async () => {
    mockFn.mockResolvedValue(mockOutlineResult)

    const result = await generateOutline(novelId, {
      storyType: '玄幻',
      chapterCount: 3,
      targetWords: 2000,
      writingStyle: '爽文',
      writingPOV: '第三人称限知',
      storySynopsis: '废柴少年偶得黑剑',
    })

    expect(result.setting?.title || "").toBe('剑破苍穹')
    expect(result.chapters).toHaveLength(3)

    const chapters = await prisma.chapter.findMany({
      where: { novelId },
      orderBy: { chapterNumber: 'asc' },
    })
    expect(chapters).toHaveLength(3)
    expect(chapters[0].title || "").toBe('初入修仙')
    expect(chapters[0].status).toBe('pending')
  })

  it('generates 3 chapter brief cards', async () => {
    mockFn.mockResolvedValue(mockCardsResult)

    await prisma.chapter.create({
      data: { novelId, chapterNumber: 1, title: '初入修仙', status: 'pending' },
    })

    const cards = await generateChapterBriefCards(novelId, 1)
    expect(cards).toHaveLength(3)
    expect(cards[0]).toHaveProperty('title')
    expect(cards[0]).toHaveProperty('scenes')
    expect(cards[0]).toHaveProperty('chapter_goal')
  })
})
