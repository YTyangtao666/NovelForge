import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth/config'
import { getNovelById } from '@/lib/services/novel-service'
import { prisma } from '@/lib/db/prisma'
import Link from 'next/link'
import { BookOpen, FileText, Users, Sparkles, Settings } from 'lucide-react'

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

  const progress = novel.targetChapters > 0
    ? Math.round((novel.currentChapter / novel.targetChapters) * 100)
    : 0

  const navItems = [
    { href: `/novels/${id}/editor/1`, label: '开始写作', icon: FileText, primary: true },
    { href: `/novels/${id}/outline`, label: '大纲', icon: BookOpen },
    { href: `/novels/${id}/characters`, label: '人物', icon: Users },
    { href: `/novels/${id}/foreshadowing`, label: '伏笔', icon: Sparkles },
    { href: `/novels/${id}/settings`, label: '设置', icon: Settings },
  ]

  return (
    <main className="min-h-screen">
      <header className="border-b border-rule px-8 py-4">
        <Link href="/novels" className="font-mono text-xs text-faint hover:text-ink transition-colors">
          ← 我的作品
        </Link>
      </header>

      <div className="max-w-4xl mx-auto px-8 py-12">
        {/* Title section */}
        <div className="mb-10">
          <h1 className="font-display text-3xl text-ink mb-2">{novel.title}</h1>
          <div className="flex items-center gap-4 font-mono text-xs text-faint">
            <span>{novel.genre}</span>
            <span>·</span>
            <span>{novel.currentChapter}/{novel.targetChapters}章</span>
            <span>·</span>
            <span>目标{novel.targetWords}字/章</span>
          </div>
          <div className="mt-4 h-1 bg-rule-2 rounded-full overflow-hidden">
            <div className="h-full bg-accent transition-all duration-700" style={{ width: `${progress}%` }} />
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-4 mb-10">
          <StatCard label="已完成" value={`${chapters.filter(c => c.status === 'confirmed').length}`} unit="章" />
          <StatCard label="总字数" value={`${chapters.reduce((sum, c) => sum + c.wordCount, 0)}`} unit="字" />
          <StatCard label="状态" value={
            { drafting: '草稿', outlining: '大纲', writing: '写作中', completed: '已完结' }[novel.status] || novel.status
          } unit="" />
        </div>

        {/* Navigation */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-10">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 p-4 rounded-lg border transition-all duration-150 ease-out
                ${item.primary
                  ? 'bg-accent text-paper border-accent hover:-translate-y-0.5'
                  : 'bg-paper-2 border-rule text-ink-2 hover:border-accent hover:-translate-y-0.5'
                }`}
            >
              <item.icon size={18} />
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          ))}
        </div>

        {/* Chapter list */}
        {chapters.length > 0 && (
          <div>
            <h2 className="font-display text-lg text-ink mb-4">章节列表</h2>
            <div className="space-y-1">
              {chapters.map((ch) => (
                <Link
                  key={ch.id}
                  href={`/novels/${id}/editor/${ch.chapterNumber}`}
                  className="flex items-center gap-3 p-3 rounded-md hover:bg-paper-2 transition-colors duration-150 group"
                >
                  <span className={`w-2 h-2 rounded-full flex-shrink-0
                    ${ch.status === 'confirmed' ? 'bg-accent'
                      : ch.status === 'writing' ? 'bg-warning'
                      : 'border border-rule'
                    }`}
                  />
                  <span className="text-sm text-ink-2 group-hover:text-ink transition-colors">
                    第{ch.chapterNumber}章{ch.title ? ` · ${ch.title}` : ''}
                  </span>
                  <span className="font-mono text-xs text-faint ml-auto">
                    {ch.wordCount}字
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}

function StatCard({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="p-4 bg-paper-2 rounded-lg border border-rule">
      <p className="font-mono text-xs text-faint mb-1">{label}</p>
      <p className="font-display text-xl text-ink">
        {value}
        {unit && <span className="font-mono text-xs text-muted ml-1">{unit}</span>}
      </p>
    </div>
  )
}
