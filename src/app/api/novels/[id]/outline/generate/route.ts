import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/config'
import { getNovelById } from '@/lib/services/novel-service'
import { generateOutline } from '@/lib/ai/agents/outline-agent'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }

  const { id } = await params
  const novel = await getNovelById(id, session.user.id)
  if (!novel) return NextResponse.json({ error: '小说不存在' }, { status: 404 })

  const body = await req.json()
  try {
    const result = await generateOutline(id, {
      storyType: novel.genre,
      chapterCount: body.chapterCount || novel.targetChapters,
      targetWords: body.targetWords || novel.targetWords,
      writingStyle: body.writingStyle || '爽文',
      writingPOV: body.writingPOV || novel.writingPov,
      storySynopsis: body.storySynopsis || '',
    })

    return NextResponse.json(result)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
