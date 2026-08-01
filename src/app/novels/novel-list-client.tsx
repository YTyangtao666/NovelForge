'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, X, Loader2, BookOpen, Sparkles, Feather, BarChart3, FileText, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { toast } from 'sonner'

interface NovelItem {
  id: string
  title: string
  genre: string
  status: string
  currentChapter: number
  targetChapters: number
  updatedAt: string
}

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  drafting:  { label: '草稿',   color: 'oklch(58% 0.012 270)' },
  outlining: { label: '大纲',   color: 'oklch(68% 0.18 285)' },
  writing:   { label: '写作中', color: 'oklch(78% 0.15 75)' },
  completed: { label: '已完结', color: 'oklch(65% 0.15 150)' },
}

const GENRES = ['玄幻', '都市', '科幻', '武侠', '仙侠', '历史', '游戏', '悬疑', '言情', '其他']

export function NovelListClient({ novels, userName }: { novels: NovelItem[]; userName: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [genre, setGenre] = useState('玄幻')
  const [storyline, setStoryline] = useState('')
  const [loading, setLoading] = useState(false)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    setLoading(true)
    try {
      const resp = await fetch('/api/novels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title, genre,
          mainPlot: { premise: storyline || '自动生成' },
          targetChapters: 30, targetWords: 3000,
        }),
      })
      if (!resp.ok) throw new Error()
      const novel = await resp.json()
      toast.success('小说创建成功')
      router.push(`/novels/${novel.id}`)
    } catch {
      toast.error('创建失败')
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen relative nf-noise">
      {/* Ambient bg */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full blur-[120px] nf-aurora"
          style={{ background: 'radial-gradient(circle, oklch(68% 0.18 285 / 0.08) 0%, transparent 70%)' }}
        />
      </div>
      <div className="fixed inset-0 nf-grid-bg opacity-20 pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 border-b border-rule px-6 lg:px-10 py-4 flex items-center justify-between">
        <Link href="/novels" className="flex items-center gap-2.5">
          <div className="relative">
            <Feather className="w-4 h-4 text-accent" strokeWidth={1.5} />
            <div className="absolute inset-0 blur-md opacity-50">
              <Feather className="w-4 h-4 text-accent" strokeWidth={1.5} />
            </div>
          </div>
          <span className="font-mono text-xs text-ink tracking-[0.2em] font-semibold">NOVEL<span className="text-accent">FORGE</span></span>
        </Link>
        <div className="flex items-center gap-5">
          <Link href="/dashboard" className="flex items-center gap-1.5 text-xs text-muted hover:text-ink transition-colors">
            <BarChart3 className="w-3.5 h-3.5" /> 配额
          </Link>
          <Link href="/style-profiles" className="flex items-center gap-1.5 text-xs text-muted hover:text-ink transition-colors">
            <FileText className="w-3.5 h-3.5" /> 文风档案
          </Link>
          <span className="font-mono text-xs text-faint">{userName}</span>
        </div>
      </header>

      <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-10 py-12">
        {/* Title row */}
        <div className="flex items-baseline justify-between mb-10 nf-fade-up">
          <div>
            <h1 className="font-display text-3xl text-ink font-semibold">我的作品</h1>
            <p className="text-muted text-sm mt-1">{novels.length} 部作品 · 继续创作或开始新的故事</p>
          </div>
          <Button
            onClick={() => setOpen(true)}
            className="bg-gradient-to-r from-accent to-accent-2 text-paper-2 font-medium
              hover:shadow-[0_8px_30px_-8px_oklch(68%_0.18_285_/_0.5)] transition-all"
          >
            <Plus className="w-4 h-4 mr-1.5" /> 新建小说
          </Button>
        </div>

        {novels.length === 0 ? (
          /* Empty state */
          <div className="nf-fade-up nf-delay-1">
            <div className="text-center py-20">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-6 relative">
                <div className="absolute inset-0 rounded-2xl bg-accent/10 blur-xl" />
                <div className="relative w-full h-full flex items-center justify-center nf-glass rounded-2xl">
                  <BookOpen className="w-7 h-7 text-accent" strokeWidth={1.5} />
                </div>
              </div>
              <h2 className="font-display text-xl text-ink mb-2">开始你的第一部作品</h2>
              <p className="text-muted text-sm mb-10 max-w-sm mx-auto">
                从一个灵感开始，AI 帮你构建整个世界
              </p>
            </div>

            {/* Inspiration cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto">
              {[
                { title: '死后签到一百年，出关即无敌', genre: '玄幻', seed: '我死后的第一年，坟头长出了一棵通天神树，我签到了《太古吞天决》。第十年，有人在我墓碑前修炼，我顺手吸干了他的灵力。第一百年，整座山脉的灵脉都成了我的养料。当有人终于挖开我的墓时，我已经不是人了。' },
                { title: '时间静止：邪神跪了', genre: '都市', seed: '穿越到二百年后的废土末日，觉醒时间静止能力。初始只能静止5秒，但可以累积叠加。在异化兽肆虐的废土上，5秒就是神。废土统领？跪下。邪神？也跪。不是我不杀你，是杀你太浪费静止时间。' },
                { title: '我在诡异世界当精神病', genre: '都市', seed: '霓虹璀璨的都市之下，潜伏着古神和诡异怪谈。精神病院的地下室关着一尊旧日支配者，而我是唯一能和它正常对话的病人。别人看到诡异会san值清零，我看到诡异只会觉得：这个可以收容，那个可以炖汤。' },
              ].map((item, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setTitle(item.title)
                    setGenre(item.genre)
                    setStoryline(item.seed)
                    setOpen(true)
                  }}
                  className="nf-glass nf-glass-hover rounded-xl p-5 text-left group"
                >
                  <Badge variant="outline" className="mb-3 text-[10px] border-accent/30 text-accent">{item.genre}</Badge>
                  <h3 className="font-display text-sm text-ink font-medium mb-2">{item.title}</h3>
                  <p className="text-xs text-muted leading-relaxed nf-clamp-2">{item.seed}</p>
                  <div className="flex items-center gap-1 text-xs text-accent mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    使用此灵感 <ChevronRight className="w-3 h-3" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Novel grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {novels.map((novel, i) => {
              const status = STATUS_MAP[novel.status] || STATUS_MAP.drafting
              const progress = novel.targetChapters > 0
                ? Math.min(100, (novel.currentChapter / novel.targetChapters) * 100)
                : 0
              return (
                <Link
                  key={novel.id}
                  href={`/novels/${novel.id}`}
                  className="nf-glass nf-glass-hover rounded-xl p-6 group block nf-fade-up"
                  style={{ animationDelay: `${0.05 * (i + 1)}s` }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <Badge variant="outline" className="text-[10px] border-rule-2">{novel.genre}</Badge>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ background: status.color }}
                      />
                      <span className="text-[10px] font-mono text-muted">{status.label}</span>
                    </div>
                  </div>

                  <h3 className="font-display text-lg text-ink font-semibold mb-3 group-hover:text-accent transition-colors">
                    {novel.title}
                  </h3>

                  <div className="mb-4">
                    <div className="flex items-center justify-between text-[10px] font-mono text-muted mb-1.5">
                      <span>{novel.currentChapter} / {novel.targetChapters} 章</span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <div className="h-1 rounded-full bg-paper-4 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-accent to-gold transition-all duration-700"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono text-faint">
                    <span>{new Date(novel.updatedAt).toLocaleDateString('zh-CN')}</span>
                    <ChevronRight className="w-3.5 h-3.5 group-hover:text-accent group-hover:translate-x-1 transition-all" />
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>

      {/* Create Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-paper-2 border-rule max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-ink">新建小说</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title" className="text-xs text-muted-foreground">标题</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="给你的小说起个名字"
                required
                className="bg-paper border-rule text-ink placeholder:text-faint"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">题材</Label>
              <div className="flex flex-wrap gap-2">
                {GENRES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGenre(g)}
                    className={`text-xs px-3 py-1.5 rounded-full transition-all ${
                      genre === g
                        ? 'bg-accent text-paper-2 border border-accent'
                        : 'nf-glass text-muted border border-rule hover:border-rule-2'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="storyline" className="text-xs text-muted-foreground">故事灵感</Label>
              <Textarea
                id="storyline"
                value={storyline}
                onChange={(e) => setStoryline(e.target.value)}
                placeholder="废柴少年偶得神秘黑剑，踏上逆天修炼之路……"
                className="bg-paper border-rule text-ink placeholder:text-faint resize-none h-24"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>取消</Button>
              <Button
                type="submit"
                disabled={loading || !title.trim()}
                className="bg-gradient-to-r from-accent to-accent-2 text-paper-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                  <><Sparkles className="w-4 h-4 mr-1.5" /> 创建</>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  )
}
