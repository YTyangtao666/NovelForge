import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/config'
import { createNovel, getNovelsByUser } from '@/lib/services/novel-service'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }

  const novels = await getNovelsByUser(session.user.id)
  return NextResponse.json(novels)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }

  const body = await req.json()
  try {
    const novel = await createNovel(session.user.id, {
      title: body.title,
      genre: body.genre,
      worldSetting: body.worldSetting,
      mainPlot: body.mainPlot,
      targetChapters: body.targetChapters,
      targetWords: body.targetWords,
      writingPov: body.writingPov,
    })
    return NextResponse.json(novel)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 })
  }
}
