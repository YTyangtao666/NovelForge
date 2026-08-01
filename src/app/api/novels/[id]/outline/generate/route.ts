import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth/config'
import { getNovelById } from '@/lib/services/novel-service'
import { generateOutline } from '@/lib/ai/agents/outline-agent'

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
  const novel = await getNovelById(id, session.user.id)
  if (!novel) return new Response(JSON.stringify({ error: '小说不存在' }), { status: 404 })

  const body = await req.json()

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (type: string, data: any = {}) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type, ...data })}\n\n`))
      }

      try {
        const result = await generateOutline(
          id,
          {
            storyType: novel.genre,
            chapterCount: body.chapterCount || novel.targetChapters,
            targetWords: body.targetWords || novel.targetWords,
            writingStyle: '爽文',
            writingPOV: body.writingPOV || novel.writingPov,
            storySynopsis: body.storySynopsis || '',
          },
          (message) => send('progress', { message }),  // SSE progress callback
        )

        send('done', {
          volumes: result.setting?.volumes?.length || 0,
        })
      } catch (e: any) {
        console.error('[outline] ERROR:', e?.message)
        send('error', { message: e?.message || '生成失败' })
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
