'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Feather, Loader2, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'

export default function RegisterPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const resp = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, username }),
      })
      const data = await resp.json()
      if (!resp.ok) {
        toast.error(data.error || '注册失败')
        setLoading(false)
        return
      }
      toast.success('注册成功，请登录')
      router.push('/login')
    } catch {
      toast.error('网络错误，请重试')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex nf-noise">
      {/* Left brand panel */}
      <section className="hidden lg:flex lg:w-[55%] flex-col justify-between p-12 xl:p-16 relative overflow-hidden">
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
            三分钟创建账号，
            <br />
            <span className="nf-gradient-text font-semibold not-italic">开始你的第一章</span>。
          </h2>
          <div className="mt-8">
            <p className="text-sm text-muted leading-relaxed max-w-sm">
              NovelForge 是一个 AI 网文创作引擎。输入灵感，AI 生成大纲、章纲、正文——每一步你都可以修改和掌控。
            </p>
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
            <h1 className="font-display text-3xl text-ink font-semibold mb-2">创建账号</h1>
            <p className="text-sm text-muted">免费开始你的创作之旅</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-xs text-muted-foreground">用户名</Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="笔名"
                required
                className="bg-paper-2 border-rule text-ink placeholder:text-faint h-11"
              />
            </div>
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
                placeholder="至少6位"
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
                  注册 <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-8 text-center">
            <span className="text-sm text-muted">已有账号？</span>
            <Link href="/login" className="text-sm text-accent hover:underline ml-1">登录</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
