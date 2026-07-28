import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/config'
import { getNovelById, updateNovel, deleteNovel } from '@/lib/services/novel-service'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }

  const { id } = await params
  const novel = await getNovelById(id, session.user.id)
  if (!novel) {
    return NextResponse.json({ error: '小说不存在' }, { status: 404 })
  }

  return NextResponse.json(novel)
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }

  const { id } = await params
  const body = await req.json()
  try {
    const novel = await updateNovel(id, session.user.id, body)
    return NextResponse.json(novel)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 })
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }

  const { id } = await params
  try {
    await deleteNovel(id, session.user.id)
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 })
  }
}
