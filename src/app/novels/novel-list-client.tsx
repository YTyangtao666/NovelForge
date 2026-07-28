'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface NovelItem {
  id: string
  title: string
  genre: string
  status: string
  currentChapter: number
  targetChapters: number
  updatedAt: string
}

const STATUS_LABELS: Record<string, string> = {
  drafting: '草稿',
  outlining: '大纲阶段',
  writing: '写作中',
  completed: '已完结',
}

const STATUS_COLORS: Record<string, string> = {
  drafting: 'text-faint',
  outlining: 'text-muted',
  writing: 'text-accent',
  completed: 'text-success',
}

export function NovelListClient({ novels }: { novels: NovelItem[] }) {
  const router = useRouter()
  const [showCreate, setShowCreate] = useState(false)
  const [title, setTitle] = useState('')
  const [genre, setGenre] = useState('玄幻')
  const [loading, setLoading] = useState(false)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    setLoading(true)

    const resp = await fetch('/api/novels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, genre }),
    })

    if (resp.ok) {
      const novel = await resp.json()
      router.push(`/novels/${novel.id}`)
    }
    setLoading(false)
  }

  if (novels.length === 0) {
    return (
      <div>
        {/* Empty state */}
        <div className="text-center py-20">
          <h2 className="font-display text-xl text-ink mb-3">开始你的第一部作品</h2>
          <p className="text-muted text-sm mb-8">
            从一个灵感开始，AI帮你构建整个世界
          </p>
        </div>

        {/* Inspiration seeds */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 max-w-2xl mx-auto">
          {[
            { title: '废柴少年偶得神秘黑剑', genre: '玄幻' },
            { title: '重生回高中时代', genre: '都市' },
            { title: '都市修仙者隐藏在写字楼里', genre: '都市' },
          ].map((seed, i) => (
            <button
              key={i}
              onClick={() => { setTitle(seed.title); setGenre(seed.genre); setShowCreate(true) }}
              className="text-left p-4 bg-paper-2 rounded-lg border border-rule
                hover:border-accent hover:-translate-y-0.5
                transition-all duration-150 ease-out cursor-pointer"
            >
              <p className="text-ink-2 text-sm mb-1">{seed.title}</p>
              <p className="font-mono text-xs text-faint">{seed.genre}</p>
            </button>
          ))}
        </div>

        <div className="text-center">
          <button
            onClick={() => setShowCreate(true)}
            className="px-6 py-2 bg-accent text-paper rounded-md text-sm font-medium
              transition-all duration-150 ease-out
              hover:-translate-y-0.5 active:translate-y-0"
          >
            创建新书
          </button>
        </div>

        {showCreate && <CreateModal title={title} setTitle={setTitle} genre={genre} setGenre={setGenre} loading={loading} onSubmit={handleCreate} onClose={() => setShowCreate(false)} />}
      </div>
    )
  }

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {novels.map((novel) => {
          const progress = novel.targetChapters > 0
            ? Math.round((novel.currentChapter / novel.targetChapters) * 100)
            : 0
          return (
            <Link
              key={novel.id}
              href={`/novels/${novel.id}`}
              className="block p-5 bg-paper-2 rounded-lg border border-rule
                hover:border-accent hover:-translate-y-0.5
                transition-all duration-150 ease-out"
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-display text-lg text-ink line-clamp-1">{novel.title}</h3>
                <span className={`font-mono text-xs ${STATUS_COLORS[novel.status] || 'text-faint'}`}>
                  {STATUS_LABELS[novel.status] || novel.status}
                </span>
              </div>
              <div className="flex items-center gap-3 font-mono text-xs text-faint">
                <span>{novel.genre}</span>
                <span>·</span>
                <span>{novel.currentChapter}/{novel.targetChapters}章</span>
              </div>
              <div className="mt-3 h-0.5 bg-rule-2 rounded-full overflow-hidden">
                <div className="h-full bg-accent transition-all duration-500" style={{ width: `${progress}%` }} />
              </div>
            </Link>
          )
        })}
      </div>

      <button
        onClick={() => { setTitle(''); setShowCreate(true) }}
        className="px-4 py-2 border border-rule rounded-md text-sm text-ink-2
          hover:border-accent hover:text-ink transition-colors duration-150"
      >
        + 创建新书
      </button>

      {showCreate && <CreateModal title={title} setTitle={setTitle} genre={genre} setGenre={setGenre} loading={loading} onSubmit={handleCreate} onClose={() => setShowCreate(false)} />}
    </div>
  )
}

function CreateModal({
  title, setTitle, genre, setGenre, loading, onSubmit, onClose
}: {
  title: string
  setTitle: (v: string) => void
  genre: string
  setGenre: (v: string) => void
  loading: boolean
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}) {
  const genres = ['玄幻', '都市', '科幻', '言情', '历史', '悬疑', '武侠', '游戏']
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-paper-2 rounded-lg border border-rule p-6 w-full max-w-md mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-display text-xl text-ink mb-4">创建新书</h2>
        <form onSubmit={onSubmit} className="space-y-4">
          <input
            type="text"
            placeholder="书名"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            autoFocus
            className="w-full bg-paper border border-rule rounded-md px-4 py-3
              text-ink placeholder:text-faint text-sm
              focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
          />
          <div className="flex flex-wrap gap-2">
            {genres.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenre(g)}
                className={`px-3 py-1.5 rounded-md text-xs transition-colors duration-150
                  ${genre === g
                    ? 'bg-accent text-paper'
                    : 'bg-paper border border-rule text-muted hover:border-accent'
                  }`}
              >
                {g}
              </button>
            ))}
          </div>
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-rule rounded-md text-sm text-muted
                hover:text-ink transition-colors duration-150"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 bg-accent text-paper rounded-md text-sm font-medium
                transition-all duration-150 ease-out
                hover:-translate-y-0.5 active:translate-y-0
                disabled:opacity-40"
            >
              {loading ? '创建中...' : '创建'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
