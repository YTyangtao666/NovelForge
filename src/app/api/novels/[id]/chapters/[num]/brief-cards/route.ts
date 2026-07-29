import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/config'
import { getNovelById } from '@/lib/services/novel-service'
import { generateChapterBriefCards } from '@/lib/ai/agents/outline-agent'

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
