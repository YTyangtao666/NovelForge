import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth/config'
import { getNovelById } from '@/lib/services/novel-service'
import { prisma } from '@/lib/db/prisma'
import Link from 'next/link'
import { BookOpen, FileText, Users, Settings, Download, Feather, ChevronRight, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export default async function NovelDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const { id } = await params
  const novel = await getNovelById(id, session.user.id)
  if (!novel) redirect('/novels')

  const chapters = await prisma.chapter.findMany({
    where: { novelId: id },
    orderBy: { chapterNumber: 'asc' },
  })

  const totalWords = chapters.reduce((sum, ch) => sum + ch.wordCount, 0)
  const completedChapters = chapters.filter(ch => ch.wordCount > 0).length
  const progress = novel.targetChapters > 0
    ? Math.round((completedChapters / novel.targetChapters) * 100)
    : 0

  const STATUS_MAP: Record<string, { label: string; color: string }> = {
    drafting:  { label: '草稿',   color: 'oklch(58% 0.012 270)' },
    outlining: { label: '大纲',   color: 'oklch(68% 0.18 285)' },
    writing:   { label: '写作中', color: 'oklch(78% 0.15 75)' },
    completed: { label: '已完结', color: 'oklch(65% 0.15 150)' },
  }
  const status = STATUS_MAP[novel.status] || STATUS_MAP.drafting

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
          <Feather className="w-3.5 h-3.5 mr-1.5" /> 我的作品
        </Button>
        <div className="flex items-center gap-2">
          <a href={`/api/novels/${id}/export?format=txt`}>
            <Button variant="outline" size="sm" className="border-rule text-muted hover:text-ink">
              <Download className="w-3.5 h-3.5 mr-1.5" /> TXT
            </Button>
          </a>
          <a href={`/api/novels/${id}/export?format=md`}>
            <Button variant="outline" size="sm" className="border-rule text-muted hover:text-ink">
              <Download className="w-3.5 h-3.5 mr-1.5" /> MD
            </Button>
          </a>
        </div>
      </header>

      <div className="relative z-10 max-w-4xl mx-auto px-6 lg:px-10 py-10">
        {/* Title section */}
        <div className="mb-10 nf-fade-up">
          <div className="flex items-center gap-2 mb-4">
            <Badge variant="outline" className="border-rule-2">{novel.genre}</Badge>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: status.color }} />
              <span className="text-[10px] font-mono text-muted">{status.label}</span>
            </div>
          </div>
          <h1 className="font-display text-3xl lg:text-4xl text-ink font-semibold mb-3">{novel.title}</h1>
          <p className="text-muted text-sm">
            {completedChapters}/{novel.targetChapters}章 · 目标{novel.targetWords}字/章 · {novel.writingPov}
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-10 nf-fade-up nf-delay-1">
          {[
            { label: '已完成', value: `${completedChapters}`, suffix: '章' },
            { label: '总字数', value: totalWords.toLocaleString(), suffix: '字' },
            { label: '进度', value: `${progress}`, suffix: '%' },
            { label: '目标', value: `${novel.targetChapters}`, suffix: '章' },
          ].map((s, i) => (
            <div key={i} className="nf-glass rounded-xl p-5">
              <span className="font-mono text-[10px] text-faint tracking-widest uppercase">{s.label}</span>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="font-display text-2xl text-ink font-bold">{s.value}</span>
                <span className="text-xs text-muted">{s.suffix}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        {progress > 0 && (
          <div className="mb-10 nf-fade-up nf-delay-2">
            <div className="h-2 rounded-full bg-paper-3 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-accent via-accent-2 to-gold transition-all duration-1000"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-10 nf-fade-up nf-delay-2">
          <Link
            href={`/novels/${id}/editor/${completedChapters + 1 <= novel.targetChapters ? completedChapters + 1 : 1}`}
            className="nf-glass nf-glass-hover rounded-xl p-5 group"
          >
            <Sparkles className="w-5 h-5 text-accent mb-3" strokeWidth={1.5} />
            <h3 className="font-display text-sm text-ink font-semibold mb-1">继续写作</h3>
            <p className="text-[10px] text-muted">第{completedChapters + 1 <= novel.targetChapters ? completedChapters + 1 : 1}章</p>
          </Link>
          <Link href={`/novels/${id}/outline`} className="nf-glass nf-glass-hover rounded-xl p-5 group">
            <FileText className="w-5 h-5 text-gold mb-3" strokeWidth={1.5} />
            <h3 className="font-display text-sm text-ink font-semibold mb-1">大纲</h3>
            <p className="text-[10px] text-muted">{chapters.length} 章</p>
          </Link>
          <Link href={`/novels/${id}/characters`} className="nf-glass nf-glass-hover rounded-xl p-5 group">
            <Users className="w-5 h-5 text-accent mb-3" strokeWidth={1.5} />
            <h3 className="font-display text-sm text-ink font-semibold mb-1">人物</h3>
            <p className="text-[10px] text-muted">查看角色</p>
          </Link>
          <Link href={`/novels/${id}/settings`} className="nf-glass nf-glass-hover rounded-xl p-5 group">
            <Settings className="w-5 h-5 text-gold mb-3" strokeWidth={1.5} />
            <h3 className="font-display text-sm text-ink font-semibold mb-1">设置</h3>
            <p className="text-[10px] text-muted">小说配置</p>
          </Link>
        </div>

        {/* Chapter list */}
        <div className="nf-fade-up nf-delay-3">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display text-lg text-ink font-semibold">章节列表</h2>
            <span className="font-mono text-xs text-faint">{chapters.length} 章</span>
          </div>

          {chapters.length === 0 ? (
            <div className="nf-glass rounded-xl p-12 text-center">
              <BookOpen className="w-8 h-8 text-faint mx-auto mb-3" strokeWidth={1.5} />
              <p className="text-muted text-sm mb-4">还没有章节，去创作工作台开始吧</p>
              <Link
                href={`/novels/${id}/editor/1`}
                className="inline-flex items-center gap-1 text-sm text-accent hover:underline"
              >
                开始创作 <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {chapters.map((ch, i) => (
                <Link
                  key={ch.id}
                  href={`/novels/${id}/editor/${ch.chapterNumber}`}
                  className="block nf-glass nf-glass-hover rounded-xl p-4 group nf-fade-up"
                  style={{ animationDelay: `${0.03 * (i + 1)}s` }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-accent w-8">CH.{String(ch.chapterNumber).padStart(2, '0')}</span>
                      <h3 className="font-display text-sm text-ink group-hover:text-accent transition-colors">
                        {ch.title || '未命名'}
                      </h3>
                    </div>
                    <div className="flex items-center gap-3">
                      {ch.wordCount > 0 && (
                        <span className="text-[10px] font-mono text-faint">{ch.wordCount} 字</span>
                      )}
                      <ChevronRight className="w-4 h-4 text-faint group-hover:text-accent group-hover:translate-x-1 transition-all" />
                    </div>
                  </div>
                  {ch.outline && typeof ch.outline === 'object' && (ch.outline as any).core && (
                    <p className="text-xs text-muted leading-relaxed nf-clamp-1 ml-11">
                      {(ch.outline as any).core}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
