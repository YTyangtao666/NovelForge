'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Plus, Trash2, Loader2, FileText, Sparkles, CheckCircle2, Feather } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { toast } from 'sonner'

interface Profile {
  id: string
  name: string
  fingerprint: any
  instruction: string | null
  samples: any
  status: string
  createdAt: string
}

export function StyleProfileClient({ profiles: initial }: { profiles: Profile[] }) {
  const [profiles, setProfiles] = useState(initial)
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState('')
  const [samples, setSamples] = useState('')
  const [loading, setLoading] = useState(false)

  const handleCreate = async () => {
    if (!name.trim() || !samples.trim()) return
    setLoading(true)
    try {
      const sampleList = samples.split('\n\n').filter(s => s.trim().length > 20)
      const resp = await fetch('/api/style-profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, samples: sampleList }),
      })
      if (!resp.ok) {
        const err = await resp.json()
        throw new Error(err.error || '创建失败')
      }
      const newProfile = await resp.json()
      // Add with 'analyzing' status
      setProfiles([newProfile, ...profiles])
      setShowCreate(false)
      setName('')
      setSamples('')
      toast.success('文风档案创建成功，AI正在分析中…')

      // Poll for analysis completion
      const pollId = setInterval(async () => {
        try {
          const r = await fetch(`/api/style-profiles/${newProfile.id}`, { method: 'GET' })
          if (!r.ok) return
          const updated = await r.json()
          if (updated.status === 'ready' || updated.status === 'failed') {
            clearInterval(pollId)
            setProfiles(prev => prev.map(p => p.id === newProfile.id ? updated : p))
            if (updated.status === 'ready') {
              toast.success('文风指纹提取完成')
            } else {
              toast.error('文风分析失败，请重试')
            }
          }
        } catch {}
      }, 3000)

      // Stop polling after 2 minutes
      setTimeout(() => clearInterval(pollId), 120000)
    } catch (e: any) {
      toast.error(e.message)
    }
    setLoading(false)
  }

  const handleDelete = async (id: string) => {
    await fetch(`/api/style-profiles/${id}`, { method: 'DELETE' })
    setProfiles(profiles.filter(p => p.id !== id))
    toast.success('已删除')
  }

  return (
    <main className="min-h-screen relative nf-noise">
      {/* Ambient bg */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full blur-[120px] nf-aurora"
          style={{ background: 'radial-gradient(circle, oklch(78% 0.15 75 / 0.06) 0%, transparent 70%)' }}
        />
      </div>
      <div className="fixed inset-0 nf-grid-bg opacity-20 pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 border-b border-rule px-6 lg:px-10 py-4 flex items-center justify-between">
        <Button variant="ghost" size="sm" render={<Link href="/novels" />}>
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> 返回
        </Button>
        <Link href="/novels" className="flex items-center gap-2.5">
          <Feather className="w-4 h-4 text-accent" strokeWidth={1.5} />
          <span className="font-mono text-xs text-ink tracking-[0.2em] font-semibold">NOVEL<span className="text-accent">FORGE</span></span>
        </Link>
      </header>

      <div className="relative z-10 max-w-4xl mx-auto px-6 lg:px-10 py-10">
        <div className="flex items-center justify-between mb-8 nf-fade-up">
          <div>
            <span className="font-mono text-xs text-accent tracking-widest">STYLE PROFILES</span>
            <h1 className="font-display text-3xl text-ink font-semibold mt-2">文风档案</h1>
            <p className="text-muted text-sm mt-1">导入目标作者文段，AI 提取文风指纹</p>
          </div>
          <Button
            onClick={() => setShowCreate(!showCreate)}
            className="bg-gradient-to-r from-accent to-accent-2 text-paper-2 font-medium"
          >
            <Plus className="w-4 h-4 mr-1.5" /> 新建档案
          </Button>
        </div>

        {showCreate && (
          <Card className="mb-8 p-6 space-y-4 bg-paper-2 border-rule nf-scale-in">
            <div className="space-y-2">
              <Label htmlFor="sp-name" className="text-xs text-muted-foreground">档案名称</Label>
              <Input
                id="sp-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="如：辰东风、天蚕土豆"
                className="bg-paper border-rule text-ink placeholder:text-faint"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sp-samples" className="text-xs text-muted-foreground">样本文段（用空行分隔多个段落）</Label>
              <Textarea
                id="sp-samples"
                value={samples}
                onChange={(e) => setSamples(e.target.value)}
                placeholder="粘贴你要模仿的作者文段，至少一段，每段20字以上…"
                className="bg-paper border-rule text-ink placeholder:text-faint resize-none min-h-[160px]"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-faint">
                {samples.split('\n\n').filter(s => s.trim().length > 20).length} 段有效样本
              </span>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => setShowCreate(false)}>取消</Button>
                <Button
                  onClick={handleCreate}
                  disabled={loading || !name.trim() || !samples.trim()}
                  className="bg-gradient-to-r from-accent to-accent-2 text-paper-2"
                >
                  {loading ? (
                    <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> 分析中…</>
                  ) : (
                    <><Sparkles className="w-4 h-4 mr-1.5" /> 提取文风指纹</>
                  )}
                </Button>
              </div>
            </div>
          </Card>
        )}

        {profiles.length === 0 && !showCreate ? (
          <div className="nf-glass rounded-xl p-16 text-center nf-fade-up nf-delay-1">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl nf-glass mb-4">
              <FileText className="w-6 h-6 text-gold" strokeWidth={1.5} />
            </div>
            <p className="text-muted text-sm">还没有文风档案，点击「新建档案」开始</p>
          </div>
        ) : (
          <div className="space-y-4">
            {profiles.map((p, i) => (
              <Card
                key={p.id}
                className="p-6 bg-paper-2 border-rule nf-glass-hover group nf-fade-up"
                style={{ animationDelay: `${0.05 * (i + 1)}s` }}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-display text-lg text-ink font-semibold">{p.name}</h3>
                      {p.status === 'ready' && (
                        <Badge variant="outline" className="border-success/30 text-success text-[10px]">
                          <CheckCircle2 className="w-2.5 h-2.5 mr-1" /> 就绪
                        </Badge>
                      )}
                    </div>
                    <span className="font-mono text-[10px] text-faint">{new Date(p.createdAt).toLocaleDateString('zh-CN')}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(p.id)}
                    className="text-faint hover:text-error opacity-0 group-hover:opacity-100 transition-opacity h-8"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>

                {p.instruction && (
                  <div className="mb-4">
                    <span className="font-mono text-[10px] text-accent tracking-widest">FINGERPRINT</span>
                    <p className="text-sm text-muted leading-relaxed mt-1">{p.instruction}</p>
                  </div>
                )}

                {p.fingerprint && typeof p.fingerprint === 'object' && (
                  <div className="flex flex-wrap gap-2">
                    {(p.fingerprint.keywords || []).slice(0, 8).map((kw: string, idx: number) => (
                      <span key={idx} className="text-[10px] font-mono text-muted nf-glass rounded-full px-2.5 py-1">
                        {kw}
                      </span>
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
