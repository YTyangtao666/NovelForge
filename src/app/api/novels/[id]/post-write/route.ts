import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'
import { runPostWritePipeline } from '@/lib/post-write/orchestrator'

export const maxDuration = 120

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const { id } = await params
  const body = await req.json()
  const chapterNum = body.chapterNum

  if (!chapterNum) return NextResponse.json({ error: '缺少chapterNum' }, { status: 400 })

  const chapter = await prisma.chapter.findUnique({
    where: { novelId_chapterNumber: { novelId: id, chapterNumber: chapterNum } },
  })
  if (!chapter?.content) return NextResponse.json({ error: '章节无内容' }, { status: 400 })

  try {
    const result = await runPostWritePipeline(id, chapter.id, chapterNum, chapter.content)
    return NextResponse.json({
      success: true,
      ...result,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message }, { status: 500 })
  }
}
