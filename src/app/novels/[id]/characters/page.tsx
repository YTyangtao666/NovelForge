import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth/config'
import { getNovelById } from '@/lib/services/novel-service'
import { prisma } from '@/lib/db/prisma'
import Link from 'next/link'
import { ArrowLeft, Users } from 'lucide-react'

export default async function CharactersPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')
  const { id } = await params
  const novel = await getNovelById(id, session.user.id)
  if (!novel) redirect('/novels')

  const characters = await prisma.character.findMany({
    where: { novelId: id },
    orderBy: { createdAt: 'asc' },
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
          <span className="font-mono text-xs text-accent tracking-widest">CHARACTERS</span>
          <h1 className="font-display text-3xl text-ink font-semibold mt-2">人物档案</h1>
          <p className="text-muted text-sm mt-1">{novel.title}</p>
        </div>

        {characters.length === 0 ? (
          <div className="nf-glass rounded-xl p-16 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl nf-glass mb-4">
              <Users className="w-6 h-6 text-accent" strokeWidth={1.5} />
            </div>
            <p className="text-muted text-sm">人物档案将在写作过程中自动提取</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {characters.map((ch, i) => {
              const data = ch.cardData as any
              return (
                <div key={ch.id} className="nf-glass nf-glass-hover rounded-xl p-6 nf-fade-up" style={{ animationDelay: `${0.05 * (i+1)}s` }}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center font-display text-base font-bold"
                        style={{ background: 'oklch(68% 0.18 285 / 0.15)', color: 'oklch(68% 0.18 285)' }}
                      >
                        {(data.name || data.characterName || '?').charAt(0)}
                      </div>
                      <h3 className="font-display text-base text-ink font-semibold">
                        {data.name || data.characterName || '未命名角色'}
                      </h3>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {data.role && (
                      <div className="flex gap-2">
                        <span className="text-faint font-mono w-10">角色</span>
                        <span className="text-muted">{data.role}</span>
                      </div>
                    )}
                    {data.personality && (
                      <div className="flex gap-2">
                        <span className="text-faint font-mono w-10">性格</span>
                        <span className="text-muted">{data.personality}</span>
                      </div>
                    )}
                    {data.background && (
                      <div className="flex gap-2">
                        <span className="text-faint font-mono w-10">背景</span>
                        <span className="text-muted nf-clamp-3">{data.background}</span>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}
