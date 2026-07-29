import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { prisma } from '@/lib/db/prisma'
import { assembleContext } from '@/lib/ai/memory/context-assembler'

describe('context assembler', () => {
  let novelId: string
  let userId: string

  beforeEach(async () => {
    const user = await prisma.user.create({
      data: {
        username: 'testctx_' + Date.now(),
        email: 'testctx_' + Date.now() + '@novelforge.test',
        password: 'hashed',
      },
    })
    userId = user.id

    const novel = await prisma.novel.create({
      data: {
        userId,
        title: '测试小说',
        genre: '玄幻',
        worldSetting: { era: '天元历9527年', power_system: { name: '灵气修炼', levels: ['练气', '筑基'] } },
        mainPlot: { premise: '废柴少年逆天修炼', core_conflict: '主角 vs 宗门' },
        targetChapters: 10,
        targetWords: 2000,
        writingPov: '第三人称限知',
        currentChapter: 5,
      },
    })
    novelId = novel.id

    // Create chapters 1-4 with content
    for (let i = 1; i <= 4; i++) {
      const ch = await prisma.chapter.create({
        data: {
          novelId,
          chapterNumber: i,
          title: `第${i}章`,
          content: `这是第${i}章的完整正文内容。张三在练功房修炼。`.repeat(20),
          wordCount: 500,
          status: 'confirmed',
        },
      })
      await prisma.chapterSummary.create({
        data: {
          novelId,
          chapterId: ch.id,
          chapterNumber: i,
          detailedSummary: `第${i}章详细摘要：张三在练功房修炼，感受到灵气流动。`,
          coreEvent: `张三修炼`,
          characterChanges: [],
          keyDialogues: [],
          foreshadowingActions: [],
          unresolvedSuspense: [],
        },
      })
    }

    // Chapter 5 (current)
    await prisma.chapter.create({
      data: {
        novelId,
        chapterNumber: 5,
        title: '暗流涌动',
        outline: {
          scenes: [
            { sequence: 1, type: 'setup', location: '练功房', characters: ['张三'], event: '修炼', mood: '平静', targetWords: 500 },
            { sequence: 2, type: 'conflict', location: '练功房外', characters: ['张三', '王五'], event: '挑衅', mood: '压抑', targetWords: 800 },
          ],
          chapterGoal: '展示主角隐忍性格',
          foreshadowing: { plant: [], callback: [] },
          endHook: '长老目睹一切',
          targetWordCount: 2000,
        },
        status: 'outlined',
      },
    })

    await prisma.character.create({
      data: {
        novelId,
        cardData: {
          name: '张三',
          role: 'protagonist',
          baseProfile: { personality: '隐忍', speechPattern: '话少', background: '孤儿' },
          currentState: { snapshotChapter: 4, location: '练功房', emotionalState: '平静', currentGoal: '通过考核' },
          writingConstraints: { mustNotDo: ['公开场合大笑'], mustDo: [] },
        },
      },
    })

    await prisma.foreshadowing.create({
      data: {
        novelId,
        title: '黑剑异动',
        description: '黑剑中封印着远古魂体',
        plantedChapter: 3,
        plantedDetail: '张三触碰黑剑时，剑身闪过红光',
        expectedCallback: 'ch10',
        status: 'planted',
        priority: 'high',
      },
    })
  })

  afterEach(async () => {
    await prisma.novel.delete({ where: { id: novelId } }).catch(() => {})
    await prisma.user.delete({ where: { id: userId } }).catch(() => {})
  })

  it('assembles context with all required sections', async () => {
    const ctx = await assembleContext(novelId, 5)

    expect(ctx).toBeDefined()
    expect(ctx.systemPrompt).toContain('网文')
    expect(ctx.systemPrompt).toContain('玄幻')
    expect(ctx.globalMemory).toContain('天元历')
    expect(ctx.globalMemory).toContain('灵气修炼')
    expect(ctx.globalMemory).toContain('废柴少年')
    expect(ctx.chapterBrief).toContain('暗流涌动')
    expect(ctx.chapterBrief).toContain('练功房')
    expect(ctx.recentMemory).toContain('第4章')
    expect(ctx.characterStates).toContain('张三')
    expect(ctx.characterStates).toContain('隐忍')
    expect(ctx.foreshadowingReminders).toContain('黑剑')
  })

  it('includes novel DNA in system prompt', async () => {
    const ctx = await assembleContext(novelId, 5)
    expect(ctx.systemPrompt).toContain('第三人称限知')
  })

  it('includes previous chapter full text for N-1', async () => {
    const ctx = await assembleContext(novelId, 5)
    expect(ctx.recentMemory).toContain('这是第4章的完整正文内容')
  })

  it('includes N-2 full text and N-3+ summaries', async () => {
    const ctx = await assembleContext(novelId, 5)
    // N-2=3 should have full text
    expect(ctx.recentMemory).toContain('这是第3章的完整正文内容')
    // N-3=2 and N-4=1 should have summaries (no full text since they're summaries)
    expect(ctx.recentMemory).toContain('第2章')
    expect(ctx.recentMemory).toContain('第1章')
  })

  it('includes active foreshadowing when in range', async () => {
    const ctx = await assembleContext(novelId, 5)
    expect(ctx.foreshadowingReminders).toContain('黑剑异动')
    expect(ctx.foreshadowingReminders).toContain('红光')
  })

  it('includes character writing constraints', async () => {
    const ctx = await assembleContext(novelId, 5)
    expect(ctx.characterStates).toContain('公开场合大笑')
  })

  it('assembles final prompt string with all sections', async () => {
    const ctx = await assembleContext(novelId, 5)
    const fullPrompt = ctx.toPrompt()
    expect(fullPrompt).toContain('【世界观设定】')
    expect(fullPrompt).toContain('【章纲】')
    expect(fullPrompt).toContain('【前文记忆】')
    expect(fullPrompt).toContain('【角色状态')
    expect(fullPrompt).toContain('【伏笔提醒】')
    expect(fullPrompt.length).toBeGreaterThan(500)
  })
})
