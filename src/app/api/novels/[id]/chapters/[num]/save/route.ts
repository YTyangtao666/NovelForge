import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'

export async function POST(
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
      content: body.content || '',
      wordCount: (body.content || '').replace(/\s/g, '').length,
      status: 'writing',
    },
    update: {
      content: body.content || '',
      wordCount: (body.content || '').replace(/\s/g, '').length,
    },
  })

  return NextResponse.json({ saved: true, wordCount: chapter.wordCount })
}
