import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth/config'
import { assembleContext } from '@/lib/ai/memory/context-assembler'
import { splitIntoScenes, generateScene } from '@/lib/ai/agents/scene-generator'
import { applyStylePrompt } from '@/lib/ai/agents/style-agent'
import { stripReasoning } from '@/lib/ai/llm-client'
import { runPostWritePipeline } from '@/lib/post-write/orchestrator'
import { prisma } from '@/lib/db/prisma'

export const maxDuration = 300

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: '未登录' }), { status: 401 })
  }

  const { id } = await params
  const body = await req.json()
  const { fromChapter, toChapter, cardKey = 'cardA', autoPostWrite = true } = body

  if (!fromChapter || !toChapter || fromChapter > toChapter) {
    return new Response(JSON.stringify({ error: '章节范围无效' }), { status: 400 })
  }

  const novel = await prisma.novel.findUnique({ where: { id } })
  if (!novel) return new Response(JSON.stringify({ error: '小说不存在' }), { status: 404 })

  // Get style profile if set
  let styleInstruction: string | null = null
  if (novel.styleProfileId) {
    const sp = await prisma.styleProfile.findUnique({ where: { id: novel.styleProfileId } })
    styleInstruction = sp?.instruction || null
  }

  // SSE stream for batch progress
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      const send = (type: string, data: any) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type, ...data })}\n\n`))
      }

      try {
        for (let chNum = fromChapter; chNum <= toChapter; chNum++) {
          send('chapter_start', { chapter: chNum, total: toChapter - fromChapter + 1 })

          // Assemble context
          const ctx = await assembleContext(id, chNum)

          // Get chapter and its brief
          const chapter = await prisma.chapter.findUnique({
            where: { novelId_chapterNumber: { novelId: id, chapterNumber: chNum } },
          })
          if (!chapter) {
            send('chapter_skip', { chapter: chNum, reason: '章节不存在' })
            continue
          }

          // Get brief card
          let outline = chapter.outline as any
          if (!outline?.scenes) {
            const brief = await prisma.chapterBriefCard.findUnique({
              where: { chapterId: chapter.id },
            })
            if (brief) {
              const cardData = (brief as any)[cardKey] || brief.cardA
              outline = cardData
            }
          }

          const scenes = splitIntoScenes(outline)
          if (scenes.length === 0) {
            send('chapter_skip', { chapter: chNum, reason: '无场景数据' })
            continue
          }

          // Generate each scene
          let fullText = ''
          for (let i = 0; i < scenes.length; i++) {
            const scene = scenes[i]
            send('scene_start', { chapter: chNum, scene: i + 1, total: scenes.length })

            const sceneCtx = {
              novelTitle: novel.title,
              chapterNum: chNum,
              chapterTitle: chapter.title || '',
              previousScenesText: fullText,
            }

            const basePrompt = `${ctx.toPrompt()}\n\n---\n`
            const stylePrompt = applyStylePrompt(basePrompt, styleInstruction)
            
            const result = await generateScene(scene, sceneCtx, ctx.systemPrompt, stylePrompt)
            const sceneText = stripReasoning(await result.text || result.text)
            fullText += sceneText + '\n\n'

            send('scene_done', { chapter: chNum, scene: i + 1, wordCount: sceneText.length })
          }

          // Save chapter
          const wordCount = fullText.replace(/\s/g, '').length
          await prisma.chapter.update({
            where: { novelId_chapterNumber: { novelId: id, chapterNumber: chNum } },
            data: { content: fullText.trim(), wordCount, status: 'drafted' },
          })

          send('chapter_content_done', { chapter: chNum, wordCount })

          // Auto post-write if enabled
          if (autoPostWrite) {
            send('post_write_start', { chapter: chNum })
            try {
              const updatedChapter = await prisma.chapter.findUnique({
                where: { novelId_chapterNumber: { novelId: id, chapterNumber: chNum } },
              })
              if (updatedChapter) {
                await runPostWritePipeline(id, updatedChapter.id, chNum, fullText.trim())
                send('post_write_done', { chapter: chNum })
              }
            } catch (e: any) {
              send('post_write_error', { chapter: chNum, error: e?.message })
            }
          }

          send('chapter_done', { chapter: chNum, wordCount })
        }

        send('batch_done', { fromChapter, toChapter })
      } catch (e: any) {
        send('error', { message: e?.message })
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
