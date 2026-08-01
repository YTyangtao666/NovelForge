import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth/config'
import { getNovelById } from '@/lib/services/novel-service'
import { prisma } from '@/lib/db/prisma'
import Link from 'next/link'
import { ArrowLeft, ChevronRight, FileText } from 'lucide-react'

export default async function OutlinePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')
  const { id } = await params
  const novel = await getNovelById(id, session.user.id)
  if (!novel) redirect('/novels')

  const chapters = await prisma.chapter.findMany({
    where: { novelId: id },
    orderBy: { chapterNumber: 'asc' },
  })

  return (
    <main className="min-h-screen relative nf-noise">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute top-[-10%] right-[10%] w-[500px] h-[500px] rounded-full blur-[120px] nf-aurora"
          style={{ background: 'radial-gradient(circle, oklch(68% 0.18 285 / 0.08) 0%, transparent 70%)' }}
        />
      </div>
      <div className="fixed inset-0 nf-grid-bg opacity-20 pointer-events-none" />

      <header className="relative z-10 border-b border-rule px-6 lg:px-10 py-4">
        <Link href={`/novels/${id}`} className="flex items-center gap-2 text-faint hover:text-ink text-sm transition-colors w-fit">
          <ArrowLeft className="w-4 h-4" /> 返回
        </Link>
      </header>

      <div className="relative z-10 max-w-3xl mx-auto px-6 lg:px-10 py-10">
        <div className="mb-8 nf-fade-up">
          <span className="font-mono text-xs text-accent tracking-widest">OUTLINE</span>
          <h1 className="font-display text-3xl text-ink font-semibold mt-2">{novel.title}</h1>
          <p className="text-muted text-sm mt-1">
            共 {chapters.length} 章 · {novel.genre} · {novel.writingPov}
          </p>
        </div>

        <div className="space-y-2">
          {chapters.map((ch, i) => (
            <Link
              key={ch.id}
              href={`/novels/${id}/editor/${ch.chapterNumber}`}
              className="block nf-glass nf-glass-hover rounded-xl p-5 group nf-fade-up"
              style={{ animationDelay: `${0.03 * (i + 1)}s` }}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm text-accent">CH.{String(ch.chapterNumber).padStart(2, '0')}</span>
                  <h3 className="font-display text-base text-ink group-hover:text-accent transition-colors font-semibold">
                    {ch.title || '未命名'}
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  {ch.wordCount > 0 && (
                    <span className="font-mono text-xs text-faint">{ch.wordCount} 字</span>
                  )}
                  <ChevronRight className="w-4 h-4 text-faint group-hover:text-accent group-hover:translate-x-1 transition-all" />
                </div>
              </div>
              {ch.outline && typeof ch.outline === 'object' && (ch.outline as any).core && (
                <p className="text-sm text-muted leading-relaxed nf-clamp-2 ml-12">
                  {(ch.outline as any).core}
                </p>
              )}
            </Link>
          ))}
          {chapters.length === 0 && (
            <div className="nf-glass rounded-xl p-16 text-center">
              <FileText className="w-8 h-8 text-faint mx-auto mb-3" strokeWidth={1.5} />
              <p className="text-muted text-sm mb-4">还没有大纲，去创作工作台生成吧</p>
              <Link href={`/novels/${id}/editor/1`} className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
                开始创作 <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
