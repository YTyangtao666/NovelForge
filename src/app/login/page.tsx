'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Feather, Loader2, AlertCircle, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const result = await signIn('credentials', { email, password, redirect: false })

    if (result?.error) {
      toast.error('邮箱或密码错误')
      setLoading(false)
    } else {
      toast.success('登录成功')
      router.push('/novels')
    }
  }

  return (
    <div className="min-h-screen flex nf-noise">
      {/* Left brand panel */}
      <section className="hidden lg:flex lg:w-[55%] flex-col justify-between p-12 xl:p-16 relative overflow-hidden">
        {/* Aurora blobs */}
        <div className="absolute inset-0 pointer-events-none">
          <div
            className="absolute top-[10%] right-[5%] w-[500px] h-[500px] rounded-full blur-[120px] nf-aurora"
            style={{ background: 'radial-gradient(circle, oklch(68% 0.18 285 / 0.15) 0%, transparent 70%)' }}
          />
          <div
            className="absolute bottom-[10%] left-[10%] w-[400px] h-[400px] rounded-full blur-[100px] nf-pulse-glow"
            style={{ background: 'radial-gradient(circle, oklch(78% 0.15 75 / 0.08) 0%, transparent 70%)' }}
          />
        </div>
        <div className="absolute inset-0 nf-grid-bg opacity-20 pointer-events-none" />

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="relative">
            <Feather className="w-5 h-5 text-accent" strokeWidth={1.5} />
            <div className="absolute inset-0 blur-md opacity-50">
              <Feather className="w-5 h-5 text-accent" strokeWidth={1.5} />
            </div>
          </div>
          <span className="font-mono text-sm text-ink tracking-[0.2em] font-semibold">NOVEL<span className="text-accent">FORGE</span></span>
        </div>

        <div className="relative z-10 max-w-md">
          <h2 className="font-display text-3xl xl:text-[2.8rem] leading-[1.2] text-ink font-light">
            每一部让人停不下来的小说，
            <br />
            都始于<span className="nf-gradient-text font-semibold not-italic">一个念头</span>。
          </h2>
          <div className="mt-12 space-y-5">
            {[
              { t: '五层记忆系统', d: '100章不失忆' },
              { t: '场景级流式生成', d: '每章3000字起步' },
              { t: '文风指纹克隆', d: '导入即学笔触' },
              { t: '双Agent质量对抗', d: '去AI味六道关卡' },
            ].map((f, i) => (
              <div key={i} className="flex items-baseline gap-4 nf-fade-up" style={{ animationDelay: `${0.1 * (i + 1)}s` }}>
                <span className="font-mono text-[10px] text-accent tabular-nums w-5">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="flex items-baseline gap-3">
                  <span className="text-sm text-ink-2 font-medium">{f.t}</span>
                  <span className="text-xs text-muted">{f.d}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10">
          <p className="font-display text-sm text-muted italic">
            「好的故事不是写出来的，是锻造出来的。」
          </p>
        </div>
      </section>

      {/* Right form panel */}
      <section className="flex-1 flex flex-col justify-center px-8 sm:px-12 lg:px-16 xl:px-20 relative">
        <div
          className="absolute top-[20%] right-[10%] w-[300px] h-[300px] rounded-full blur-[100px] pointer-events-none"
          style={{ background: 'radial-gradient(circle, oklch(68% 0.18 285 / 0.10) 0%, transparent 70%)' }}
        />

        <div className="w-full max-w-sm mx-auto nf-fade-up relative z-10">
          <div className="mb-10">
            <h1 className="font-display text-3xl text-ink font-semibold mb-2">欢迎回来</h1>
            <p className="text-sm text-muted">登录继续你的创作</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs text-muted-foreground">邮箱</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="bg-paper-2 border-rule text-ink placeholder:text-faint h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-xs text-muted-foreground">密码</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="bg-paper-2 border-rule text-ink placeholder:text-faint h-11"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-gradient-to-r from-accent to-accent-2 text-paper-2 font-medium
                hover:shadow-[0_8px_30px_-8px_oklch(68%_0.18_285_/_0.5)] transition-all"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  登录 <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-8 text-center">
            <span className="text-sm text-muted">还没有账号？</span>
            <Link href="/register" className="text-sm text-accent hover:underline ml-1">注册</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
