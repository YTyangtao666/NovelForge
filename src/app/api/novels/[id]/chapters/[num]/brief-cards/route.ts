import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/config'
import { getNovelById } from '@/lib/services/novel-service'
import { generateChapterBriefCards } from '@/lib/ai/agents/outline-agent'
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

  const briefCard = await prisma.chapterBriefCard.findUnique({
    where: { chapterId: chapter.id },
  })

  if (!briefCard) {
    return NextResponse.json(null)
  }

  const cards = [briefCard.cardA, briefCard.cardB, briefCard.cardC].filter(Boolean)
  return NextResponse.json({ cards, briefSource: chapter.briefSource })
}

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; num: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }

  const { id, num } = await params
  const novel = await getNovelById(id, session.user.id)
  if (!novel) return NextResponse.json({ error: '小说不存在' }, { status: 404 })

  try {
    const cards = await generateChapterBriefCards(id, parseInt(num))
    return NextResponse.json(cards)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
