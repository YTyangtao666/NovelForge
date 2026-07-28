import { NextRequest, NextResponse } from 'next/server'
import { registerUser } from '@/lib/auth/config'
import { z } from 'zod'

const schema = z.object({
  email: z.string().email('请输入有效邮箱'),
  password: z.string().min(6, '密码至少6位'),
  username: z.string().min(2, '用户名至少2位').max(20, '用户名最多20位'),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = schema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || '输入无效' },
        { status: 400 }
      )
    }

    const user = await registerUser(
      parsed.data.email,
      parsed.data.password,
      parsed.data.username,
    )

    return NextResponse.json({ id: user.id, email: user.email, username: user.username })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 })
  }
}
