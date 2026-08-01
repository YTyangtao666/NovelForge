import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth/config'
import { getQuotaStatus, PLAN_LIMITS } from '@/lib/quota/quota-service'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const status = await getQuotaStatus(session.user.id)
  return NextResponse.json({
    ...status,
    plans: PLAN_LIMITS,
  })
}
