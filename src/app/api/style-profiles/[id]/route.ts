import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const { id } = await params
  const profile = await prisma.styleProfile.findFirst({
    where: { id, userId: session.user.id },
  })
  if (!profile) return NextResponse.json({ error: '不存在' }, { status: 404 })

  return NextResponse.json(profile)
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const { id } = await params
  const profile = await prisma.styleProfile.findFirst({
    where: { id, userId: session.user.id },
  })
  if (!profile) return NextResponse.json({ error: '不存在' }, { status: 404 })

  await prisma.styleProfile.delete({ where: { id } })
  return NextResponse.json({ deleted: true })
}
