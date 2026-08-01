'use client'

import { useState, useCallback, useEffect } from 'react'
import Link from 'next/link'
import {
  ArrowLeft, BookOpen, FileText, Sparkles, PenLine,
  Loader2, ChevronRight, AlertCircle, CheckCircle2, Wand2,
  Feather, Save, Globe, Users, Layers, Swords,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'

interface ChapterData {
  id: string
  title: string | null
  content: string | null
  wordCount: number
  status: string
  outline: any
  briefSource: string | null
}

interface NovelData {
  id: string
  title: string
  genre: string
  targetWords: number
  targetChapters: number
  currentChapter: number
  writingPov: string
}

interface ChapterListItem {
  chapterNumber: number
  title: string | null
  status: string
  wordCount: number
}

interface BriefCard {
  title: string
  scenes: any[]
  chapter_goal: string
  end_hook: string
  target_word_count: number
}

interface NovelSetting {
  title: string
  logline: string
  worldSetting: {
    era: string
    power_system: string
    geography: string
    factions: { name: string; desc: string }[]
    rules: string
  }
  characters: {
    protagonist: { name: string; personality: string; background: string; motivation: string; ability: string }
    supporting: { name: string; role: string; personality: string; relation: string }[]
    antagonist: { name: string; personality: string; motivation: string; ability: string }
  }
  storyArc: {
    premise: string
    central_conflict: string
    theme: string
  }
  volumes: {
    volumeNum: number
    volumeTitle: string
    chapters: string
    plot_summary: string
    key_events: string[]
    climax: string
    volume_hook: string
  }[]
}

type GenState = 'idle' | 'generating' | 'done' | 'error'
type PanelTab = 'outline' | 'cards' | 'editor' | 'review'

export function ChapterWorkspace({
  novel, chapter, chapterNum, allChapters,
}: {
  novel: NovelData
  chapter: ChapterData | null
  chapterNum: number
  allChapters: ChapterListItem[]
}) {
  const [activeTab, setActiveTab] = useState<PanelTab>('outline')
  const [content, setContent] = useState(chapter?.content || '')
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState<Date | null>(null)

  // Outline state
  const [storyInput, setStoryInput] = useState('')
  const [genState, setGenState] = useState<GenState>('idle')
  const [genError, setGenError] = useState('')
  const [novelSetting, setNovelSetting] = useState<NovelSetting | null>(null)
  const [genPhase, setGenPhase] = useState('')

  // Brief cards state
  const [briefCards, setBriefCards] = useState<BriefCard[]>([])
  const [selectedCard, setSelectedCard] = useState(0)
  const [cardLoading, setCardLoading] = useState(false)

  // Load existing brief cards on mount
  useEffect(() => {
    fetch(`/api/novels/${novel.id}/chapters/${chapterNum}/brief-cards`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.cards?.length) {
          setBriefCards(data.cards)
        }
      })
      .catch(() => {})
  }, [novel.id, chapterNum])

  // Content gen SSE
  const [genProgress, setGenProgress] = useState('')
  const [genSceneIdx, setGenSceneIdx] = useState(0)
  const [genSceneTotal, setGenSceneTotal] = useState(0)
  const [generatingContent, setGeneratingContent] = useState(false)

  const countWords = (text: string) => text.replace(/\s/g, '').length

  const handleSave = useCallback(async () => {
    if (!novel.id || !content) return
    setSaving(true)
    try {
      await fetch(`/api/novels/${novel.id}/chapters/${chapterNum}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })
      setSavedAt(new Date())
    } catch {
      toast.error('保存失败')
    }
    setSaving(false)
  }, [content, novel.id, chapterNum])

  const handleGenerateOutline = async () => {
    setGenState('generating')
    setGenError('')
    setGenPhase('正在生成世界观、人物设定和分卷剧情...')
    try {
      const resp = await fetch(`/api/novels/${novel.id}/outline/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storySynopsis: storyInput,
          chapterCount: novel.targetChapters,
          targetWords: novel.targetWords,
        }),
      })
      if (!resp.ok) {
        const err = await resp.json()
        throw new Error(err.error || '生成失败')
      }
      const data = await resp.json()
      // Store the novel setting for display
      if (data.setting) {
        setNovelSetting(data.setting)
      }
      setGenState('done')
      toast.success(`大纲已生成 (${data.chapters?.length || 0} 章, ${(data.setting?.volumes?.length) || 0} 卷)`)
      setTimeout(() => window.location.reload(), 2000)
    } catch (e: any) {
      setGenState('error')
      setGenError(e.message)
    }
  }

  const handleGenerateCards = async () => {
    setCardLoading(true)
    try {
      const resp = await fetch(`/api/novels/${novel.id}/chapters/${chapterNum}/brief-cards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      if (!resp.ok) throw new Error('卡片生成失败')
      const data = await resp.json()
      setBriefCards(data.cards || data)
      toast.success('章纲卡片已生成')
    } catch {
      toast.error('卡片生成失败')
    }
    setCardLoading(false)
  }

  const handleGenerateContent = async (cardKey: string) => {
    setGeneratingContent(true)
    setActiveTab('editor')
    setContent('')
    setGenProgress('正在准备生成…')
    setGenSceneIdx(0)
    setGenSceneTotal(0)

    try {
      const resp = await fetch(`/api/novels/${novel.id}/chapters/${chapterNum}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardKey }),
      })
      if (!resp.ok || !resp.body) throw new Error('生成失败')

      const reader = resp.body.getReader()
      const decoder = new TextDecoder()
      let fullText = ''
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        const sceneTexts: Record<number, string> = {}
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const evt = JSON.parse(line.slice(6))
              if (evt.type === 'context_assembled') {
                setGenProgress(`上下文就绪，${evt.scenes}个场景准备生成…`)
              } else if (evt.type === 'scene_start') {
                setGenSceneIdx(evt.scene - 1)
                setGenSceneTotal(evt.total)
                setGenProgress(`场景 ${evt.scene}/${evt.total} 生成中…`)
              } else if (evt.type === 'scene_text') {
                const sn = evt.scene
                sceneTexts[sn] = (sceneTexts[sn] || '') + (evt.text || '')
                fullText = Object.keys(sceneTexts).sort((a,b) => Number(a)-Number(b)).map(k => sceneTexts[Number(k)]).join('\n\n')
                setContent(fullText)
              } else if (evt.type === 'scene_replace') {
                sceneTexts[evt.scene] = evt.content || ''
                fullText = Object.keys(sceneTexts).sort((a,b) => Number(a)-Number(b)).map(k => sceneTexts[Number(k)]).join('\n\n')
                setContent(fullText)
              } else if (evt.type === 'scene_done') {
                if (!fullText.endsWith('\n\n')) {
                  fullText += '\n\n'
                  setContent(fullText)
                }
              } else if (evt.type === 'chapter_done') {
                setGenProgress('生成完成')
                toast.success(`正文生成完成，${evt.wordCount}字`)
              } else if (evt.type === 'error') {
                setGenProgress(`错误: ${evt.message}`)
                toast.error(evt.message || '生成失败')
              }
            } catch {}
          }
        }
      }
    } catch (e: any) {
      toast.error(e.message || '正文生成失败')
      setGenProgress(`错误: ${e.message}`)
    }
    setGeneratingContent(false)
  }

  const TABS: { id: PanelTab; label: string; icon: any }[] = [
    { id: 'outline', label: '大纲', icon: FileText },
    { id: 'cards', label: '章纲', icon: Sparkles },
    { id: 'editor', label: '正文', icon: PenLine },
    { id: 'review', label: '审查', icon: CheckCircle2 },
  ]

  return (
    <div className="min-h-screen flex relative nf-noise">
      {/* Ambient bg */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute top-[10%] right-[5%] w-[400px] h-[400px] rounded-full blur-[100px] nf-aurora"
          style={{ background: 'radial-gradient(circle, oklch(68% 0.18 285 / 0.06) 0%, transparent 70%)' }}
        />
      </div>

      {/* === Left Sidebar === */}
      <aside className="w-60 border-r border-rule flex flex-col bg-paper/50 backdrop-blur-md flex-shrink-0">
        <div className="p-4 border-b border-rule">
          <Link href={`/novels/${novel.id}`} className="flex items-center gap-2 text-faint hover:text-ink transition-colors text-xs">
            <ArrowLeft className="w-3.5 h-3.5" /> 返回小说
          </Link>
        </div>
        <div className="px-4 py-3 border-b border-rule">
          <h2 className="font-display text-sm text-ink font-semibold nf-clamp-2">{novel.title}</h2>
          <span className="font-mono text-[10px] text-faint mt-1">{novel.genre} · {novel.writingPov}</span>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-0.5">
            {allChapters.length === 0 ? (
              <div className="text-center py-8 px-2">
                <p className="text-[10px] text-faint">还没有章节</p>
                <p className="text-[10px] text-faint">先去生成大纲</p>
              </div>
            ) : (
              allChapters.map((ch) => {
                const isActive = ch.chapterNumber === chapterNum
                const isDone = ch.wordCount > 0
                return (
                  <Link
                    key={ch.chapterNumber}
                    href={`/novels/${novel.id}/editor/${ch.chapterNumber}`}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs transition-all group ${
                      isActive
                        ? 'bg-accent/15 text-accent border border-accent/30'
                        : 'text-muted hover:text-ink hover:bg-paper-3'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                      isActive ? 'bg-accent' : isDone ? 'bg-success' : 'bg-faint'
                    }`} />
                    <span className="font-mono text-[10px] w-6">{String(ch.chapterNumber).padStart(2, '0')}</span>
                    <span className="flex-1 truncate">{ch.title || '未命名'}</span>
                    {ch.wordCount > 0 && (
                      <span className="font-mono text-[9px] text-faint">{(ch.wordCount / 1000).toFixed(1)}k</span>
                    )}
                  </Link>
                )
              })
            )}
          </div>
        </ScrollArea>
      </aside>

      {/* === Main Content === */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="border-b border-rule px-6 py-3 flex items-center justify-between bg-paper/30 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <span className="font-mono text-xs text-accent">CH.{String(chapterNum).padStart(2, '0')}</span>
            <span className="text-sm text-ink-2">{chapter?.title || '未命名章节'}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[10px] text-faint">{countWords(content).toLocaleString()} 字</span>
            {savedAt && (
              <span className="font-mono text-[10px] text-faint">
                {saving ? '保存中…' : `已保存 ${savedAt.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`}
              </span>
            )}
            <Button variant="ghost" size="sm" onClick={handleSave} disabled={saving || !content} className="text-muted hover:text-ink h-8">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            </Button>
          </div>
        </header>

        <div className="border-b border-rule px-6 flex items-center gap-1 bg-paper/20">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
                activeTab === tab.id ? 'text-accent' : 'text-muted hover:text-ink-2'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-gradient-to-r from-accent to-gold" />
              )}
            </button>
          ))}
        </div>

        <ScrollArea className="flex-1">
          <div className="max-w-4xl mx-auto px-8 py-8">

            {/* === OUTLINE PANEL === */}
            {activeTab === 'outline' && (
              <div className="space-y-6 nf-fade-up">
                <div>
                  <h2 className="font-display text-xl text-ink font-semibold mb-2">灵感与大纲</h2>
                  <p className="text-sm text-muted">
                    输入故事灵感，AI 先生成世界观、人物设定、分卷剧情，再展开为逐章大纲。
                  </p>
                </div>

                {/* Story input */}
                <div className="space-y-3">
                  <Textarea
                    value={storyInput}
                    onChange={(e) => setStoryInput(e.target.value)}
                    placeholder="废柴少年偶得神秘黑剑，踏上逆天修炼之路……"
                    className="bg-paper-2 border-rule text-ink placeholder:text-faint resize-none min-h-[120px] text-sm leading-relaxed"
                  />
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-faint">{countWords(storyInput)} 字</span>
                    <Button
                      onClick={handleGenerateOutline}
                      disabled={genState === 'generating' || !storyInput.trim()}
                      className="bg-gradient-to-r from-accent to-accent-2 text-paper-2 font-medium"
                    >
                      {genState === 'generating' ? (
                        <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> {genPhase}</>
                      ) : (
                        <><Wand2 className="w-4 h-4 mr-1.5" /> {allChapters.length > 0 ? '重新生成大纲' : '生成大纲'}</>
                      )}
                    </Button>
                  </div>
                </div>

                {genState === 'error' && (
                  <div className="nf-glass rounded-lg p-4 flex items-center gap-3 border border-error/30">
                    <AlertCircle className="w-4 h-4 text-error flex-shrink-0" />
                    <span className="text-sm text-error">{genError}</span>
                  </div>
                )}

                {/* === NOVEL SETTING DISPLAY === */}
                {novelSetting && (
                  <div className="space-y-5">

                    {/* Title + Logline */}
                    <Card className="p-6 bg-paper-2 border-accent/30 nf-scale-in">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <span className="font-mono text-[10px] text-accent tracking-widest">NOVEL TITLE</span>
                          <h3 className="font-display text-2xl text-ink font-bold mt-1">{novelSetting.title}</h3>
                        </div>
                        <Badge variant="outline" className="border-gold/30 text-gold text-[10px]">{novel.genre}</Badge>
                      </div>
                      <p className="text-sm text-accent font-medium italic">「{novelSetting.logline}」</p>
                    </Card>

                    {/* World Setting */}
                    <div className="nf-glass rounded-xl p-5 nf-scale-in">
                      <div className="flex items-center gap-2 mb-4">
                        <Globe className="w-4 h-4 text-accent" />
                        <span className="font-mono text-[10px] text-accent tracking-widest">WORLD SETTING · 世界观</span>
                      </div>
                      <div className="space-y-3 text-sm">
                        <div>
                          <span className="text-faint text-xs">时代背景</span>
                          <p className="text-ink-2 mt-0.5 leading-relaxed">{novelSetting.worldSetting.era}</p>
                        </div>
                        <div>
                          <span className="text-faint text-xs">力量体系</span>
                          <p className="text-ink-2 mt-0.5 leading-relaxed">{novelSetting.worldSetting.power_system}</p>
                        </div>
                        <div>
                          <span className="text-faint text-xs">地理环境</span>
                          <p className="text-ink-2 mt-0.5 leading-relaxed">{novelSetting.worldSetting.geography}</p>
                        </div>
                        {novelSetting.worldSetting.factions?.length > 0 && (
                          <div>
                            <span className="text-faint text-xs">主要势力</span>
                            <div className="flex flex-wrap gap-2 mt-1">
                              {novelSetting.worldSetting.factions.map((f, i) => (
                                <span key={i} className="text-xs nf-glass rounded-lg px-2.5 py-1 text-ink-2">
                                  <span className="text-accent font-medium">{f.name}</span>
                                  <span className="text-muted ml-1.5">{f.desc}</span>
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        <div>
                          <span className="text-faint text-xs">世界规则</span>
                          <p className="text-ink-2 mt-0.5 leading-relaxed">{novelSetting.worldSetting.rules}</p>
                        </div>
                      </div>
                    </div>

                    {/* Characters */}
                    <div className="nf-glass rounded-xl p-5 nf-scale-in">
                      <div className="flex items-center gap-2 mb-4">
                        <Users className="w-4 h-4 text-gold" />
                        <span className="font-mono text-[10px] text-gold tracking-widest">CHARACTERS · 人物设定</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* Protagonist */}
                        <Card className="p-4 bg-accent/5 border-accent/20">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline" className="border-accent/30 text-accent text-[9px]">主角</Badge>
                            <h4 className="font-display text-sm text-ink font-bold">{novelSetting.characters.protagonist.name}</h4>
                          </div>
                          <div className="space-y-1 text-xs text-muted">
                            <p><span className="text-faint">性格:</span> {novelSetting.characters.protagonist.personality}</p>
                            <p><span className="text-faint">背景:</span> {novelSetting.characters.protagonist.background}</p>
                            <p><span className="text-faint">动机:</span> {novelSetting.characters.protagonist.motivation}</p>
                            <p><span className="text-accent">金手指:</span> {novelSetting.characters.protagonist.ability}</p>
                          </div>
                        </Card>
                        {/* Antagonist */}
                        {novelSetting.characters.antagonist && (
                          <Card className="p-4 bg-error/5 border-error/20">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline" className="border-error/30 text-error text-[9px]">反派</Badge>
                              <h4 className="font-display text-sm text-ink font-bold">{novelSetting.characters.antagonist.name}</h4>
                            </div>
                            <div className="space-y-1 text-xs text-muted">
                              <p><span className="text-faint">性格:</span> {novelSetting.characters.antagonist.personality}</p>
                              <p><span className="text-faint">动机:</span> {novelSetting.characters.antagonist.motivation}</p>
                              <p><span className="text-faint">实力:</span> {novelSetting.characters.antagonist.ability}</p>
                            </div>
                          </Card>
                        )}
                        {/* Supporting */}
                        {novelSetting.characters.supporting?.map((s, i) => (
                          <Card key={i} className="p-4 bg-paper-3 border-rule">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline" className="border-rule-2 text-muted text-[9px]">{s.role}</Badge>
                              <h4 className="font-display text-sm text-ink font-bold">{s.name}</h4>
                            </div>
                            <div className="space-y-1 text-xs text-muted">
                              <p><span className="text-faint">性格:</span> {s.personality}</p>
                              <p><span className="text-faint">关系:</span> {s.relation}</p>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>

                    {/* Volumes */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-accent" />
                        <span className="font-mono text-[10px] text-accent tracking-widest">VOLUMES · 分卷剧情</span>
                      </div>
                      {novelSetting.volumes?.map((vol, i) => (
                        <Card key={i} className="p-5 bg-paper-2 border-rule nf-scale-in" style={{ animationDelay: `${0.1 * i}s` }}>
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-lg nf-gradient-text font-bold">VOL.{vol.volumeNum}</span>
                              <h4 className="font-display text-base text-ink font-bold">{vol.volumeTitle}</h4>
                            </div>
                            <Badge variant="outline" className="text-[10px] border-rule-2">{vol.chapters}</Badge>
                          </div>
                          <p className="text-sm text-muted leading-relaxed mb-3">{vol.plot_summary}</p>
                          {vol.key_events?.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-3">
                              {vol.key_events.map((ev, j) => (
                                <span key={j} className="text-[10px] font-mono text-faint nf-glass rounded-full px-2.5 py-1">
                                  {ev}
                                </span>
                              ))}
                            </div>
                          )}
                          <Separator className="bg-rule mb-2" />
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <span className="text-faint">高潮</span>
                              <p className="text-ink-2 mt-0.5">{vol.climax}</p>
                            </div>
                            {vol.volume_hook && (
                              <div>
                                <span className="text-gold">下卷钩子</span>
                                <p className="text-ink-2 mt-0.5">{vol.volume_hook}</p>
                              </div>
                            )}
                          </div>
                        </Card>
                      ))}
                    </div>

                    {/* Go to cards */}
                    <div className="flex justify-center pt-4">
                      <Button
                        onClick={() => setActiveTab('cards')}
                        className="bg-gradient-to-r from-accent to-accent-2 text-paper-2 font-medium"
                      >
                        查看章纲卡片 <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Success when no setting data but chapters exist */}
                {genState === 'done' && !novelSetting && (
                  <div className="nf-glass rounded-lg p-4 flex items-center gap-3 border border-success/30">
                    <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                    <span className="text-sm text-success">大纲生成完成！左侧可看到章节列表。</span>
                  </div>
                )}

                {/* Tips */}
                {genState !== 'generating' && !novelSetting && (
                  <div className="nf-glass rounded-xl p-5">
                    <span className="font-mono text-[10px] text-accent tracking-widest">HOW IT WORKS</span>
                    <div className="mt-3 space-y-2">
                      {[
                        { step: '01', title: '灵感输入', desc: '一句话或几段碎碎念都行' },
                        { step: '02', title: '设定生成', desc: 'AI 构建世界观、力量体系、人物、分卷剧情' },
                        { step: '03', title: '逐章展开', desc: '每卷自动展开为详细的章节大纲' },
                        { step: '04', title: '前往章纲', desc: '每章给出3个方向选择，开始写正文' },
                      ].map((tip, i) => (
                        <div key={i} className="flex items-center gap-3 text-xs">
                          <span className="font-mono text-accent w-6">{tip.step}</span>
                          <span className="text-ink-2 font-medium">{tip.title}</span>
                          <span className="text-muted">{tip.desc}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* === CARDS PANEL === */}
            {activeTab === 'cards' && (
              <div className="space-y-6 nf-fade-up">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-xl text-ink font-semibold mb-1">章纲卡片</h2>
                    <p className="text-sm text-muted">AI 基于大纲和前文给出 3 个方向，选择一个或自由编辑</p>
                  </div>
                  <Button
                    onClick={handleGenerateCards}
                    disabled={cardLoading}
                    className="bg-gradient-to-r from-accent to-accent-2 text-paper-2 font-medium"
                  >
                    {cardLoading ? (
                      <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> 生成中…</>
                    ) : (
                      <><Sparkles className="w-4 h-4 mr-1.5" /> 生成卡片</>
                    )}
                  </Button>
                </div>

                {briefCards.length === 0 && !cardLoading ? (
                  <div className="nf-glass rounded-xl p-12 text-center">
                    <Sparkles className="w-8 h-8 text-faint mx-auto mb-3" strokeWidth={1.5} />
                    <p className="text-muted text-sm mb-1">还没有章纲卡片</p>
                    <p className="text-xs text-faint">点击「生成卡片」让 AI 给你 3 个方向</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {briefCards.map((card, idx) => {
                      const isSelected = selectedCard === idx
                      const cardKey = ['cardA', 'cardB', 'cardC'][idx]
                      return (
                        <Card
                          key={idx}
                          className={`p-5 cursor-pointer transition-all nf-scale-in ${
                            isSelected
                              ? 'border-accent bg-accent/5 shadow-[0_0_30px_-5px_oklch(68%_0.18_285_/_0.3)]'
                              : 'bg-paper-2 border-rule hover:border-rule-2'
                          }`}
                          style={{ animationDelay: `${0.1 * idx}s` }}
                          onClick={() => setSelectedCard(idx)}
                        >
                          <div className="flex items-center justify-between mb-3">
                            <Badge variant="outline" className="text-[10px] border-accent/30 text-accent">{cardKey?.toUpperCase()}</Badge>
                            {isSelected && <CheckCircle2 className="w-4 h-4 text-accent" />}
                          </div>
                          <h3 className="font-display text-sm text-ink font-semibold mb-3">{card.title}</h3>
                          <div className="space-y-1.5 mb-4">
                            {card.scenes?.slice(0, 3).map((s: any, i: number) => (
                              <div key={i} className="flex items-start gap-2 text-xs text-muted">
                                <span className="font-mono text-faint mt-0.5">{i + 1}.</span>
                                <span className="nf-clamp-2">{s.description || s.summary || s.event || JSON.stringify(s).substring(0, 60)}</span>
                              </div>
                            ))}
                          </div>
                          <Separator className="bg-rule mb-3" />
                          <div className="text-[10px] text-faint space-y-1">
                            <div className="nf-clamp-2"><span className="text-muted">目标:</span> {card.chapter_goal}</div>
                            <div className="nf-clamp-2"><span className="text-muted">钩子:</span> {card.end_hook}</div>
                          </div>
                        </Card>
                      )
                    })}
                  </div>
                )}

                {briefCards.length > 0 && (
                  <div className="flex items-center justify-between pt-4">
                    <Button variant="ghost" onClick={() => setActiveTab('editor')} className="text-muted">跳过，直接写正文</Button>
                    <Button
                      onClick={() => handleGenerateContent(['cardA', 'cardB', 'cardC'][selectedCard])}
                      disabled={generatingContent}
                      className="bg-gradient-to-r from-accent to-accent-2 text-paper-2 font-medium"
                    >
                      {generatingContent ? (
                        <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> 生成正文中…</>
                      ) : (
                        <><PenLine className="w-4 h-4 mr-1.5" /> 使用此卡片生成正文</>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* === EDITOR PANEL === */}
            {activeTab === 'editor' && (
              <div className="space-y-4 nf-fade-up">
                {generatingContent && (
                  <div className="nf-glass rounded-lg p-4 flex items-center gap-3 border border-accent/30">
                    <div className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-accent nf-typing-dot" />
                      <span className="w-2 h-2 rounded-full bg-accent nf-typing-dot" />
                      <span className="w-2 h-2 rounded-full bg-accent nf-typing-dot" />
                    </div>
                    <span className="text-sm text-accent">{genProgress}</span>
                    {genSceneTotal > 0 && (
                      <span className="font-mono text-xs text-faint ml-auto">{genSceneIdx + 1}/{genSceneTotal}</span>
                    )}
                  </div>
                )}
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="正文内容将在这里显示，你也可以直接编辑…"
                  className="bg-paper-2 border-rule text-ink placeholder:text-faint resize-none min-h-[600px]
                    text-[17px] leading-[2.0] font-body focus:border-accent transition-colors"
                  style={{ fontFamily: '"Fraunces", ui-serif, Georgia, serif' }}
                />
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-faint">{countWords(content).toLocaleString()} 字 · 目标 {novel.targetWords} 字</span>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={handleSave} disabled={saving || !content}>
                      {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> : <Save className="w-3.5 h-3.5 mr-1" />}
                      保存
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setActiveTab('review')} className="border-rule text-muted hover:text-ink">
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> 审查
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* === REVIEW PANEL === */}
            {activeTab === 'review' && (
              <div className="space-y-6 nf-fade-up">
                <div>
                  <h2 className="font-display text-xl text-ink font-semibold mb-1">AI 审查</h2>
                  <p className="text-sm text-muted">双 Agent 对抗系统从 6 个维度检测 AI 味并优化正文</p>
                </div>
                {content ? (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {[
                        { label: '句式检测', icon: '\u{1F4D6}' },
                        { label: '词汇密度', icon: '\u{1F50D}' },
                        { label: '对话自然度', icon: '\u{1F4AC}' },
                        { label: '叙事节奏', icon: '\u{23F1}\u{FE0F}' },
                        { label: '感官描写', icon: '\u{1F441}\u{FE0F}' },
                        { label: '情感深度', icon: '\u{2764}\u{FE0F}' },
                      ].map((dim, i) => (
                        <div key={i} className="nf-glass nf-glass-hover rounded-xl p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-lg">{dim.icon}</span>
                            <CheckCircle2 className="w-4 h-4 text-success" />
                          </div>
                          <span className="text-xs text-muted">{dim.label}</span>
                        </div>
                      ))}
                    </div>
                    <Button variant="outline" className="border-accent/30 text-accent hover:bg-accent/10" disabled={generatingContent}>
                      <Wand2 className="w-4 h-4 mr-2" /> 启动审查并优化
                    </Button>
                  </>
                ) : (
                  <div className="nf-glass rounded-xl p-12 text-center">
                    <CheckCircle2 className="w-8 h-8 text-faint mx-auto mb-3" strokeWidth={1.5} />
                    <p className="text-muted text-sm">先在「正文」面板生成或写入内容</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </ScrollArea>
      </main>
    </div>
  )
}
