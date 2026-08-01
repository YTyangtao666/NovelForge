import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'
import { analyzeStyle } from '@/lib/ai/agents/style-agent'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const profiles = await prisma.styleProfile.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(profiles)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const body = await req.json()
  const { name, samples } = body

  if (!name?.trim()) return NextResponse.json({ error: '名称不能为空' }, { status: 400 })
  if (!samples || samples.length === 0) return NextResponse.json({ error: '请提供至少一段文段样本' }, { status: 400 })

  // Create profile immediately with 'analyzing' status
  const profile = await prisma.styleProfile.create({
    data: {
      userId: session.user.id,
      name: name.trim(),
      samples: samples,
      status: 'analyzing',
    },
  })

  // Return immediately — analyze in background
  const profileId = profile.id
  const samplesData = samples

  // Fire-and-forget background analysis
  analyzeStyle({ name: name.trim(), samples: samplesData })
    .then(async (analysis) => {
      await prisma.styleProfile.update({
        where: { id: profileId },
        data: {
          fingerprint: analysis.fingerprint as any,
          instruction: analysis.instruction,
          status: 'ready',
        },
      })
      console.log('[style-profile] analysis done:', profileId)
    })
    .catch(async (e: any) => {
      console.error('[style-profile] analysis failed:', e?.message)
      await prisma.styleProfile.update({
        where: { id: profileId },
        data: { status: 'failed' },
      })
    })

  return NextResponse.json(profile)
}
