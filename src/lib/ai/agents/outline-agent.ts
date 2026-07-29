import { prisma } from '@/lib/db/prisma'
import { generateJSONLLM } from '@/lib/ai/llm-client'

export interface OutlineInput {
  storyType: string
  chapterCount: number
  targetWords: number
  writingStyle: string
  writingPOV: string
  storySynopsis: string
}

export interface OutlineResult {
  title: string
  core_prompt: string
  story_synopsis: string
  chapters: { num: number; title: string; outline: string }[]
}

export async function generateOutline(novelId: string, input: OutlineInput): Promise<OutlineResult> {
  const prompt = buildOutlinePrompt(input)
  const result = await generateJSONLLM<OutlineResult>(prompt, undefined, {
    temperature: 0.7,
    maxTokens: 8000,
  })

  // Save chapters to DB
  for (const ch of result.chapters) {
    await prisma.chapter.upsert({
      where: { novelId_chapterNumber: { novelId, chapterNumber: ch.num } },
      create: {
        novelId,
        chapterNumber: ch.num,
        title: ch.title,
        outline: { core: ch.outline },
        status: 'pending',
      },
      update: {
        title: ch.title,
        outline: { core: ch.outline },
      },
    })
  }

  // Update novel with core_prompt
  await prisma.novel.update({
    where: { id: novelId },
    data: {
      mainPlot: {
        core_prompt: result.core_prompt,
        story_synopsis: result.story_synopsis,
      },
      status: 'outlining',
    },
  })

  return result
}

export async function generateChapterBriefCards(novelId: string, chapterNum: number) {
  const novel = await prisma.novel.findUnique({ where: { id: novelId } })
  if (!novel) throw new Error('小说不存在')

  const chapter = await prisma.chapter.findUnique({
    where: { novelId_chapterNumber: { novelId, chapterNumber: chapterNum } },
  })

  const prompt = `你是一位资深网文编辑。请为第${chapterNum}章生成3个不同方向的章纲方案。

小说：《${novel.title}》
题材：${novel.genre}
大纲：${JSON.stringify(chapter?.outline || {})}

生成3个方案，确保方向不同：
- 方案A：主线推进（忠实执行大纲）
- 方案B：意外转折（增加意外元素）
- 方案C：情感深挖（侧重角色内心）

每个方案JSON格式：
{
  "title": "章节标题",
  "scenes": [{"sequence":1,"type":"setup","location":"地点","characters":["人物"],"event":"事件","mood":"情绪","targetWords":500}],
  "chapter_goal": "本章目标",
  "end_hook": "章尾钩子",
  "target_word_count": ${novel.targetWords}
}

输出3个方案的JSON数组。`

  const result = await generateJSONLLM<any[]>(prompt, undefined, {
    temperature: 0.9,
    maxTokens: 4000,
  })

  // Save to DB
  if (chapter) {
    await prisma.chapterBriefCard.upsert({
      where: { chapterId: chapter.id },
      create: {
        novelId,
        chapterId: chapter.id,
        chapterNumber: chapterNum,
        cardA: result[0],
        cardB: result[1],
        cardC: result[2],
      },
      update: {
        cardA: result[0],
        cardB: result[1],
        cardC: result[2],
      },
    })
  }

  return result
}

function buildOutlinePrompt(input: OutlineInput): string {
  return `你是一位专业的网文策划编辑，精通番茄小说爆款创作。

请以JSON格式返回大纲：
{
  "title": "小说标题",
  "core_prompt": "核心写作提示词",
  "story_synopsis": "故事梗概",
  "chapters": [{"num": 1, "title": "章节标题", "outline": "本章大纲"}]
}

【故事类型】${input.storyType}
【章节数量】${input.chapterCount}
【每章字数】${input.targetWords}
【写作风格】${input.writingStyle}
【叙述视角】${input.writingPOV}
【故事梗概】${input.storySynopsis}

注意：
1. 前三章必须是"黄金三章"节奏
2. 每章大纲包含：开场场景、核心冲突、关键转折、出场人物、章末钩子
3. 请严格以JSON格式输出`
}
