import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth/config'
import { assembleContext } from '@/lib/ai/memory/context-assembler'
import { splitIntoScenes, generateSceneStream } from '@/lib/ai/agents/scene-generator'
import { stripReasoning } from '@/lib/ai/llm-client'
import { applyStylePrompt } from '@/lib/ai/agents/style-agent'
import { prisma } from '@/lib/db/prisma'

export const maxDuration = 300

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; num: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: '未登录' }), { status: 401 })
  }

  const { id, num } = await params
  const chapterNum = parseInt(num)
  const body = await req.json().catch(() => ({}))

  // Assemble memory context
  let ctx
  try {
    ctx = await assembleContext(id, chapterNum)
  } catch (e: any) {
    console.error('[generate] assembleContext failed:', e?.message, e?.stack)
    return new Response(JSON.stringify({ error: `记忆组装失败: ${e?.message}` }), { status: 500 })
  }

  // Get chapter
  const chapter = await prisma.chapter.findUnique({
    where: { novelId_chapterNumber: { novelId: id, chapterNumber: chapterNum } },
  })

  if (!chapter) {
    return new Response(JSON.stringify({ error: '章节不存在' }), { status: 404 })
  }

  // Determine outline source
  let outline = chapter.outline as any

  if (body.cardKey) {
    const briefCard = await prisma.chapterBriefCard.findUnique({
      where: { chapterId: chapter.id },
    })
    if (briefCard) {
      const cardData = (briefCard as any)[body.cardKey]
      if (cardData) {
        outline = cardData
        await prisma.chapter.update({
          where: { id: chapter.id },
          data: { outline, briefSource: body.cardKey },
        })
      }
    }
  }

  if (!outline?.scenes) {
    const briefCard = await prisma.chapterBriefCard.findUnique({
      where: { chapterId: chapter.id },
    })
    if (briefCard?.cardA) {
      outline = briefCard.cardA as any
      await prisma.chapter.update({
        where: { id: chapter.id },
        data: { outline, briefSource: 'cardA' },
      })
    }
  }

  const scenes = splitIntoScenes(outline)

  if (scenes.length === 0) {
    return new Response(JSON.stringify({ error: '没有章纲场景数据，请先生成章纲卡片' }), { status: 400 })
  }

  const novel = await prisma.novel.findUnique({ where: { id }, select: { title: true, styleProfileId: true } })

  // Load style profile if bound
  let styleInstruction: string | null = null
  if (novel?.styleProfileId) {
    const sp = await prisma.styleProfile.findUnique({ where: { id: novel.styleProfileId } })
    if (sp?.instruction) styleInstruction = sp.instruction
  }
  const finalSystemPrompt = styleInstruction
    ? applyStylePrompt(ctx.systemPrompt, styleInstruction)
    : ctx.systemPrompt

  // SSE stream
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (type: string, data: any) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type, ...data })}\n\n`))
      }

      try {
        sendEvent('context_assembled', { tokenCount: ctx.toPrompt().length, scenes: scenes.length })

        let fullText = ''

        for (let i = 0; i < scenes.length; i++) {
          const scene = scenes[i]
          sendEvent('scene_start', { scene: i + 1, total: scenes.length, location: scene.location })

          const sceneCtx = {
            novelTitle: novel?.title || '',
            chapterNum,
            chapterTitle: chapter.title || '',
            previousScenesText: fullText,
          }

          let sceneText = ''

          for await (const { chunk, done, replace } of generateSceneStream(
            scene, sceneCtx, finalSystemPrompt, ctx.toPrompt()
          )) {
            if (replace) {
              sceneText = chunk
              sendEvent('scene_replace', { scene: i + 1, content: sceneText })
            } else if (chunk) {
              sceneText += chunk
              sendEvent('scene_text', { scene: i + 1, text: chunk })
            }
          }

          fullText += sceneText + '\n\n'
          sendEvent('scene_done', { scene: i + 1, wordCount: sceneText.replace(/\s/g, '').length })
        }

        // Save full chapter
        const wordCount = fullText.replace(/\s/g, '').length
        await prisma.chapter.update({
          where: { novelId_chapterNumber: { novelId: id, chapterNumber: chapterNum } },
          data: {
            content: fullText.trim(),
            wordCount,
            status: 'drafted',
          },
        })

        sendEvent('chapter_done', { wordCount })
      } catch (e: any) {
        console.error('[generate] error:', e?.message, e?.stack)
        sendEvent('error', { message: e?.message || 'Unknown error' })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
