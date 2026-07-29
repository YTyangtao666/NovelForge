import { prisma } from '@/lib/db/prisma'
import { generateLLM, generateJSONLLM } from '@/lib/ai/llm-client'

// Generate and save chapter summary (300 chars)
export async function generateSummary(
  novelId: string,
  chapterId: string,
  chapterNum: number,
  chapterContent: string,
): Promise<string> {
  const prompt = `你是一位精准的小说叙事状态分析师。请将以下章节压缩为结构化摘要（300字以内）。

请严格按以下格式输出:

【本章核心】一句话概括本章发生了什么。
【人物动态】出场人物及关系进展。
【角色状态变化】谁受伤了/获得新能力/关系变了。
【关键对话/承诺】谁说了关键信息。
【未解决悬念】本章结束时的未解之谜。
【情绪轨迹】情绪变化。

【章节正文】
${chapterContent.slice(0, 4000)}`

  const summary = await generateLLM(prompt, undefined, {
    temperature: 0.3,
    maxTokens: 800,
  })

  // Save to DB
  await prisma.chapterSummary.upsert({
    where: { chapterId },
    create: {
      novelId,
      chapterId,
      chapterNumber: chapterNum,
      detailedSummary: summary,
    },
    update: {
      detailedSummary: summary,
    },
  })

  return summary
}

// Extract narrative memories
export async function extractNarrativeMemories(
  novelId: string,
  chapterNum: number,
  chapterContent: string,
  chapterOutline: string,
): Promise<number> {
  const prompt = `请从以下章节中提取关键叙事细节（大纲已体现的不需要提取）。

提取类别：
1. CATCHPHRASE: 角色口头禅/习惯动作
2. PROMISE: 具体承诺/约定
3. ITEM: 道具/物品细节
4. SUSPENSE: 未解释的悬念
5. EMOTION: 情绪转折点
6. WORLD_DETAIL: 世界观补充

每条记忆用一句话概括，标注importance(1-5)。

【本章正文】
${chapterContent.slice(0, 3000)}

【本章大纲（已知信息，不需要重复提取）】
${chapterOutline.slice(0, 500)}

请以JSON格式返回:
{"memories": [{"content": "...", "category": "...", "importance": 3, "relatedCharacters": []}]}`

  try {
    const result = await generateJSONLLM<{ memories: any[] }>(prompt, undefined, {
      temperature: 0.3,
      maxTokens: 2000,
    })

    // Save memories to DB
    for (const mem of result.memories || []) {
      await prisma.narrativeMemory.create({
        data: {
          novelId,
          chapterNumber: chapterNum,
          category: mem.category || 'OTHER',
          content: mem.content,
          importance: mem.importance || 3,
          relatedCharacters: mem.relatedCharacters || [],
        },
      })
    }

    return result.memories?.length || 0
  } catch {
    return 0
  }
}

// Full post-write pipeline
export async function runPostWritePipeline(
  novelId: string,
  chapterId: string,
  chapterNum: number,
  chapterContent: string,
): Promise<{
  summarySaved: boolean
  memoriesExtracted: number
}> {
  // Step 1: Generate summary
  const summary = await generateSummary(novelId, chapterId, chapterNum, chapterContent)

  // Step 2: Extract narrative memories
  const chapter = await prisma.chapter.findUnique({ where: { id: chapterId } })
  const outline = JSON.stringify(chapter?.outline || {})
  const memCount = await extractNarrativeMemories(novelId, chapterNum, chapterContent, outline)

  // Step 3: Mark chapter as confirmed
  await prisma.chapter.update({
    where: { id: chapterId },
    data: { status: 'confirmed' },
  })

  // Step 4: Update novel progress
  await prisma.novel.update({
    where: { id: novelId },
    data: {
      currentChapter: Math.max(chapterNum, (await prisma.novel.findUnique({ where: { id: novelId } }))?.currentChapter || 0),
    },
  })

  return {
    summarySaved: !!summary,
    memoriesExtracted: memCount,
  }
}
