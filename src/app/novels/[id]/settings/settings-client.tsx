'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Save, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'

interface NovelSettings {
  id: string
  title: string
  genre: string
  status: string
  writingPov: string
  targetChapters: number
  targetWords: number
  currentChapter: number
  mainPlot: any
}

const GENRES = ['玄幻', '都市', '科幻', '武侠', '仙侠', '历史', '游戏', '悬疑', '言情', '其他']
const POVS = ['第三人称', '第一人称', '多视角']
const STATUS_MAP: Record<string, string> = {
  drafting: '草稿', outlining: '大纲', writing: '写作中', completed: '已完结',
}

export function SettingsClient({ novel }: { novel: NovelSettings }) {
  const router = useRouter()
  const [title, setTitle] = useState(novel.title)
  const [genre, setGenre] = useState(novel.genre)
  const [writingPov, setWritingPov] = useState(novel.writingPov)
  const [targetChapters, setTargetChapters] = useState(novel.targetChapters)
  const [targetWords, setTargetWords] = useState(novel.targetWords)
  const [saving, setSaving] = useState(false)

  const hasChanges =
    title !== novel.title ||
    genre !== novel.genre ||
    writingPov !== novel.writingPov ||
    targetChapters !== novel.targetChapters ||
    targetWords !== novel.targetWords

  const handleSave = async () => {
    setSaving(true)
    try {
      const resp = await fetch(`/api/novels/${novel.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title, genre, writingPov,
          targetChapters: Number(targetChapters),
          targetWords: Number(targetWords),
        }),
      })
      if (!resp.ok) {
        const err = await resp.json()
        throw new Error(err.error || '保存失败')
      }
      toast.success('设置已保存')
      router.refresh()
    } catch (e: any) {
      toast.error(e.message)
    }
    setSaving(false)
  }

  return (
    <div className="space-y-6 nf-fade-up nf-delay-1">
      {/* Title */}
      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">标题</Label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="bg-paper border-rule text-ink h-10"
        />
      </div>

      {/* Genre */}
      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">题材</Label>
        <div className="flex flex-wrap gap-2">
          {GENRES.map((g) => (
            <button
              key={g}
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

      {/* POV */}
      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">叙事视角</Label>
        <div className="flex gap-2">
          {POVS.map((p) => (
            <button
              key={p}
              onClick={() => setWritingPov(p)}
              className={`text-xs px-3 py-1.5 rounded-full transition-all ${
                writingPov === p
                  ? 'bg-accent text-paper-2 border border-accent'
                  : 'nf-glass text-muted border border-rule hover:border-rule-2'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Numbers */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">目标章数</Label>
          <Input
            type="number"
            value={targetChapters}
            onChange={(e) => setTargetChapters(Number(e.target.value))}
            min={1}
            max={500}
            className="bg-paper border-rule text-ink h-10"
          />
        </div>
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">每章字数</Label>
          <Input
            type="number"
            value={targetWords}
            onChange={(e) => setTargetWords(Number(e.target.value))}
            min={500}
            max={10000}
            step={500}
            className="bg-paper border-rule text-ink h-10"
          />
        </div>
      </div>

      <Separator className="bg-rule" />

      {/* Read-only info */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <span className="text-xs text-muted-foreground">当前进度</span>
          <p className="text-sm text-ink mt-1">{novel.currentChapter} / {novel.targetChapters} 章</p>
        </div>
        <div>
          <span className="text-xs text-muted-foreground">状态</span>
          <div className="mt-1">
            <Badge variant="outline" className="border-rule-2">
              {STATUS_MAP[novel.status] || novel.status}
            </Badge>
          </div>
        </div>
      </div>

      {/* Save button */}
      <div className="flex items-center gap-3 pt-4">
        <Button
          onClick={handleSave}
          disabled={saving || !hasChanges}
          className="bg-gradient-to-r from-accent to-accent-2 text-paper-2 font-medium"
        >
          {saving ? (
            <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> 保存中…</>
          ) : (
            <><Save className="w-4 h-4 mr-1.5" /> 保存设置</>
          )}
        </Button>
        {hasChanges && (
          <span className="text-xs text-warning flex items-center gap-1">
            <AlertCircle className="w-3 h-3" /> 有未保存的更改
          </span>
        )}
        {!hasChanges && (
          <span className="text-xs text-faint flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> 所有更改已保存
          </span>
        )}
      </div>
    </div>
  )
}
