'use client'

import Link from 'next/link'
import { ArrowLeft, TrendingUp, BookOpen, FileText, Sparkles, Feather } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

interface Status {
  plan: string
  dailyUsed: number
  dailyLimit: number
  monthlyUsed: number
  monthlyLimit: number
  novels: number
  maxNovels: number
}

const planLabel: Record<string, string> = {
  free: '免费版', pro: '专业版', unlimited: '无限版',
}

export function DashboardClient({ status }: { status: Status }) {
  const dailyPct = status.dailyLimit > 0 ? Math.min(100, (status.dailyUsed / status.dailyLimit) * 100) : 0
  const monthlyPct = status.monthlyLimit > 0 ? Math.min(100, (status.monthlyUsed / status.monthlyLimit) * 100) : 0

  return (
    <main className="min-h-screen relative nf-noise">
      {/* Ambient bg */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute top-[-10%] right-[10%] w-[500px] h-[500px] rounded-full blur-[120px] nf-aurora"
          style={{ background: 'radial-gradient(circle, oklch(68% 0.18 285 / 0.08) 0%, transparent 70%)' }}
        />
        <div
          className="absolute bottom-[10%] left-[-5%] w-[400px] h-[400px] rounded-full blur-[100px] nf-pulse-glow"
          style={{ background: 'radial-gradient(circle, oklch(78% 0.15 75 / 0.06) 0%, transparent 70%)' }}
        />
      </div>
      <div className="fixed inset-0 nf-grid-bg opacity-20 pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 border-b border-rule px-6 lg:px-10 py-4 flex items-center justify-between">
        <Button variant="ghost" size="sm" render={<Link href="/novels" />}>
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> 返回
        </Button>
        <Link href="/novels" className="flex items-center gap-2.5">
          <Feather className="w-4 h-4 text-accent" strokeWidth={1.5} />
          <span className="font-mono text-xs text-ink tracking-[0.2em] font-semibold">NOVEL<span className="text-accent">FORGE</span></span>
        </Link>
      </header>

      <div className="relative z-10 max-w-3xl mx-auto px-6 lg:px-10 py-10">
        <div className="mb-8 nf-fade-up">
          <span className="font-mono text-xs text-accent tracking-widest">ACCOUNT</span>
          <h1 className="font-display text-3xl text-ink font-semibold mt-2">我的账户</h1>
        </div>

        {/* Plan + Quota */}
        <div className="nf-glass rounded-xl p-8 mb-6 nf-fade-up nf-delay-1">
          <div className="flex items-center justify-between mb-8">
            <div>
              <span className="font-mono text-[10px] text-faint tracking-widest uppercase">当前计划</span>
              <h2 className="font-display text-2xl nf-gradient-text font-bold mt-1">
                {planLabel[status.plan] || status.plan}
              </h2>
            </div>
            {status.plan === 'free' && (
              <Badge variant="outline" className="border-gold/30 text-gold text-[10px]">
                <Sparkles className="w-2.5 h-2.5 mr-1" /> 可升级
              </Badge>
            )}
          </div>

          {/* Daily quota */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5" /> 今日生成
                </span>
                <span className="font-mono text-xs text-ink-2">
                  {status.dailyUsed.toLocaleString()} / {status.dailyLimit.toLocaleString()} 字
                </span>
              </div>
              <div className="h-2 rounded-full bg-paper-3 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-accent to-accent-2 transition-all duration-700"
                  style={{ width: `${dailyPct}%` }}
                />
              </div>
            </div>

            {/* Monthly quota */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5" /> 本月生成
                </span>
                <span className="font-mono text-xs text-ink-2">
                  {status.monthlyUsed.toLocaleString()} / {status.monthlyLimit.toLocaleString()} 字
                </span>
              </div>
              <div className="h-2 rounded-full bg-paper-3 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-gold to-gold-2 transition-all duration-700"
                  style={{ width: `${monthlyPct}%` }}
                />
              </div>
            </div>

            {/* Novel count */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" /> 小说数量
                </span>
                <span className="font-mono text-xs text-ink-2">
                  {status.novels} / {status.maxNovels === -1 ? '∞' : status.maxNovels}
                </span>
              </div>
              <div className="h-2 rounded-full bg-paper-3 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-accent to-gold transition-all duration-700"
                  style={{ width: `${status.maxNovels > 0 ? Math.min(100, (status.novels / status.maxNovels) * 100) : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Plan comparison */}
        <div className="nf-glass rounded-xl p-8 nf-fade-up nf-delay-2">
          <h3 className="font-display text-sm text-ink font-semibold mb-6">套餐对比</h3>
          <div className="grid grid-cols-3 gap-4">
            {[
              { name: '免费版', daily: '5K/天', monthly: '50K/月', novels: '3部', price: '¥0' },
              { name: '专业版', daily: '50K/天', monthly: '500K/月', novels: '20部', price: '¥29/月' },
              { name: '无限版', daily: '无限', monthly: '无限', novels: '无限', price: '¥99/月' },
            ].map((plan, i) => (
              <div
                key={i}
                className={`rounded-xl p-4 ${
                  planLabel[status.plan] === plan.name
                    ? 'bg-accent/10 border border-accent/30'
                    : 'bg-paper-3 border border-rule'
                }`}
              >
                <div className="text-xs text-ink font-semibold mb-2">{plan.name}</div>
                <div className="font-display text-xl text-ink font-bold mb-3">{plan.price}</div>
                <div className="space-y-1 text-[10px] text-muted">
                  <div>{plan.daily}</div>
                  <div>{plan.monthly}</div>
                  <div>{plan.novels}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
