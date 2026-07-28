import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth/config'
import { getNovelsByUser } from '@/lib/services/novel-service'
import { NovelListClient } from './novel-list-client'

export default async function NovelsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const novels = await getNovelsByUser(session.user.id)

  return (
    <main className="min-h-screen">
      <header className="border-b border-rule px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-accent tracking-widest">NOVELFORGE</span>
        </div>
        <span className="font-mono text-xs text-faint">
          {session.user.name}
        </span>
      </header>

      <div className="max-w-5xl mx-auto px-8 py-12">
        <div className="flex items-baseline justify-between mb-8">
          <h1 className="font-display text-2xl text-ink">我的作品</h1>
          <span className="font-mono text-xs text-faint">{novels.length} 部</span>
        </div>

        <NovelListClient novels={JSON.parse(JSON.stringify(novels))} />
      </div>
    </main>
  )
}
