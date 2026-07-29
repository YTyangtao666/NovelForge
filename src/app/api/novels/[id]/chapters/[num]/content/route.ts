import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; num: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }

  const { id, num } = await params
  const chapter = await prisma.chapter.findUnique({
    where: { novelId_chapterNumber: { novelId: id, chapterNumber: parseInt(num) } },
  })

  if (!chapter) return NextResponse.json({ error: '章节不存在' }, { status: 404 })

  return NextResponse.json(chapter)
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; num: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }

  const { id, num } = await params
  const body = await req.json()

  const chapter = await prisma.chapter.upsert({
    where: { novelId_chapterNumber: { novelId: id, chapterNumber: parseInt(num) } },
    create: {
      novelId: id,
      chapterNumber: parseInt(num),
      title: body.title,
      content: body.content,
      wordCount: body.content?.length || 0,
      status: body.status || 'writing',
    },
    update: {
      title: body.title,
      content: body.content,
      wordCount: body.content?.length || 0,
      status: body.status,
    },
  })

  return NextResponse.json(chapter)
}
