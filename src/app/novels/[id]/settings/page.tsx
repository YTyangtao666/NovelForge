import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth/config'
import { getNovelById } from '@/lib/services/novel-service'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { SettingsClient } from './settings-client'

export default async function SettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')
  const { id } = await params
  const novel = await getNovelById(id, session.user.id)
  if (!novel) redirect('/novels')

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

      <div className="relative z-10 max-w-2xl mx-auto px-6 lg:px-10 py-10">
        <div className="mb-8 nf-fade-up">
          <span className="font-mono text-xs text-accent tracking-widest">SETTINGS</span>
          <h1 className="font-display text-3xl text-ink font-semibold mt-2">小说设置</h1>
          <p className="text-muted text-sm mt-1">修改小说的基本信息、题材、目标等</p>
        </div>

        <SettingsClient novel={JSON.parse(JSON.stringify(novel))} />
      </div>
    </main>
  )
}
