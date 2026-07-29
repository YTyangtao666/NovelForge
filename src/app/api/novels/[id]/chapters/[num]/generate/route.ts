import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth/config'
import { assembleContext } from '@/lib/ai/memory/context-assembler'
import { splitIntoScenes, generateScene, generateScenePrompt } from '@/lib/ai/agents/scene-generator'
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

  // Assemble memory context
  const ctx = await assembleContext(id, chapterNum)

  // Get chapter outline
  const chapter = await prisma.chapter.findUnique({
    where: { novelId_chapterNumber: { novelId: id, chapterNumber: chapterNum } },
  })

  const outline = chapter?.outline as any
  const scenes = splitIntoScenes(outline)

  if (scenes.length === 0) {
    return new Response(JSON.stringify({ error: '没有章纲，请先生成章纲' }), { status: 400 })
  }

  // SSE stream
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (type: string, data: any) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type, ...data })}\n\n`))
      }

      try {
        sendEvent('context_assembled', { tokenCount: ctx.toPrompt().length })

        let fullText = ''

        for (let i = 0; i < scenes.length; i++) {
          const scene = scenes[i]
          sendEvent('scene_start', { scene: i + 1, total: scenes.length, location: scene.location })

          const sceneCtx = {
            novelTitle: (await prisma.novel.findUnique({ where: { id }, select: { title: true } }))?.title || '',
            chapterNum,
            chapterTitle: chapter?.title || '',
            previousScenesText: fullText,
          }

          const result = await generateScene(scene, sceneCtx, ctx.systemPrompt, ctx.toPrompt())
          const sceneText = await result.text

          fullText += sceneText + '\n\n'

          sendEvent('scene_done', {
            scene: i + 1,
            wordCount: sceneText.length,
            content: sceneText,
          })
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

        // Update novel progress
        await prisma.novel.update({
          where: { id },
          data: { currentChapter: { increment: 0 } },
        })

        sendEvent('chapter_done', { wordCount, content: fullText.trim() })
      } catch (e: any) {
        sendEvent('error', { message: e.message })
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
