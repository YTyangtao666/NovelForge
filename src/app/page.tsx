import Link from 'next/link'
import { Feather, ArrowRight, Sparkles, Brain, Fingerprint, Shield } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen relative overflow-hidden nf-noise">
      {/* === Ambient aurora blobs === */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute top-[-15%] left-[5%] w-[600px] h-[600px] rounded-full blur-[120px] nf-aurora"
          style={{ background: 'radial-gradient(circle, oklch(68% 0.18 285 / 0.12) 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-[20%] right-[-10%] w-[700px] h-[700px] rounded-full blur-[140px] nf-pulse-glow"
          style={{ background: 'radial-gradient(circle, oklch(78% 0.15 75 / 0.08) 0%, transparent 70%)' }}
        />
        <div
          className="absolute bottom-[-10%] left-[30%] w-[500px] h-[500px] rounded-full blur-[100px] nf-aurora"
          style={{ animationDelay: '5s', background: 'radial-gradient(circle, oklch(62% 0.20 280 / 0.10) 0%, transparent 70%)' }}
        />
      </div>

      {/* Grid background */}
      <div className="fixed inset-0 nf-grid-bg opacity-30 pointer-events-none" />

      {/* === Nav === */}
      <nav className="relative z-10 flex items-center justify-between px-6 lg:px-12 py-6">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Feather className="w-5 h-5 text-accent" strokeWidth={1.5} />
            <div className="absolute inset-0 blur-md opacity-50">
              <Feather className="w-5 h-5 text-accent" strokeWidth={1.5} />
            </div>
          </div>
          <span className="font-mono text-sm text-ink tracking-[0.2em] font-semibold">NOVEL<span className="text-accent">FORGE</span></span>
        </div>
        <div className="flex items-center gap-5">
          <Link href="/login" className="text-sm text-ink-2 hover:text-ink transition-colors">登录</Link>
          <Link
            href="/register"
            className="text-sm text-ink nf-glass nf-glow-border rounded-full px-5 py-2
              transition-all duration-300 hover:border-accent/50"
          >
            开始使用
          </Link>
        </div>
      </nav>

      {/* === Hero === */}
      <section className="relative z-10 px-6 lg:px-12 pt-16 lg:pt-28 pb-24 max-w-[1200px] mx-auto">
        <div className="nf-fade-up">
          <div className="inline-flex items-center gap-2 nf-glass rounded-full px-4 py-1.5 mb-8">
            <Sparkles className="w-3.5 h-3.5 text-gold" />
            <span className="text-xs text-ink-2 font-mono tracking-wide">AI POWERED NOVEL ENGINE</span>
          </div>
        </div>

        <h1 className="nf-fade-up nf-delay-1 font-display text-[2.8rem] sm:text-[3.5rem] lg:text-[5rem] leading-[1.05] font-semibold tracking-tight max-w-4xl">
          写一部让人
          <br />
          <span className="nf-shimmer-text font-light italic">停不下来的</span>
          <br />
          小说。
        </h1>

        <p className="nf-fade-up nf-delay-2 text-ink-2 text-base lg:text-xl leading-relaxed mt-8 mb-10 max-w-xl">
          从灵感到大纲，从章纲到正文。
          <br />
          <span className="text-muted">五层记忆不遗忘，文风指纹可克隆，双 Agent 对抗去 AI 味。</span>
        </p>

        <div className="nf-fade-up nf-delay-3 flex items-center gap-4 mb-20">
          <Link
            href="/register"
            className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-xl font-medium text-sm
              bg-gradient-to-r from-accent to-accent-2 text-paper-2
              transition-all duration-300 ease-out
              hover:shadow-[0_8px_40px_-8px_oklch(68%_0.18_285_/_0.6)]
              active:scale-[0.97]"
          >
            免费开始创作
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            href="/login"
            className="text-sm text-muted hover:text-ink transition-colors"
          >
            已有账号 →
          </Link>
        </div>

        {/* === Feature Cards === */}
        <div className="nf-fade-up nf-delay-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: Brain, title: '五层记忆', desc: '100章不失忆', color: 'oklch(68% 0.18 285)' },
            { icon: Sparkles, title: '场景级生成', desc: '逐场景流式输出', color: 'oklch(78% 0.15 75)' },
            { icon: Fingerprint, title: '文风指纹', desc: '导入即学笔触', color: 'oklch(68% 0.18 285)' },
            { icon: Shield, title: '双Agent对抗', desc: '去AI味六道关卡', color: 'oklch(78% 0.15 75)' },
          ].map((f, i) => (
            <div
              key={i}
              className="nf-glass nf-glass-hover rounded-xl p-5 group cursor-default"
            >
              <div
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg mb-4
                  transition-transform duration-300 group-hover:scale-110"
                style={{ background: `${f.color}20` }}
              >
                <f.icon className="w-5 h-5" style={{ color: f.color }} strokeWidth={1.5} />
              </div>
              <h3 className="font-display text-base text-ink font-semibold mb-1">{f.title}</h3>
              <p className="text-xs text-muted leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* === How It Works === */}
        <div className="mt-24">
          <div className="text-center mb-12">
            <span className="font-mono text-xs text-faint tracking-[0.2em] uppercase">The Process</span>
            <h2 className="font-display text-2xl lg:text-3xl text-ink font-semibold mt-3">
              四步锻造一部小说
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { step: '01', title: '灵感输入', desc: '一句话也行，碎碎念也行。AI帮你结构化。' },
              { step: '02', title: '大纲生成', desc: 'AI根据灵感输出全卷大纲，你可以逐条修改。' },
              { step: '03', title: '章纲卡片', desc: '每章给出3个方向选择，可编辑可自写。' },
              { step: '04', title: '正文生成', desc: '逐场景流式输出，审查Agent把关质量。' },
            ].map((s, i) => (
              <div key={i} className="relative nf-fade-up" style={{ animationDelay: `${0.1 * (i + 1)}s` }}>
                <div className="nf-glass rounded-xl p-6 h-full nf-glass-hover">
                  <span className="font-mono text-3xl nf-gradient-text font-bold">{s.step}</span>
                  <h3 className="font-display text-base text-ink font-semibold mt-4 mb-2">{s.title}</h3>
                  <p className="text-xs text-muted leading-relaxed">{s.desc}</p>
                </div>
                {i < 3 && (
                  <div className="hidden md:flex absolute top-1/2 -right-3 z-10 items-center">
                    <ArrowRight className="w-4 h-4 text-faint" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* === Tech Highlights === */}
        <div className="mt-24 nf-glass rounded-2xl p-8 lg:p-12 relative overflow-hidden">
          <div
            className="absolute top-0 right-0 w-[300px] h-[300px] rounded-full blur-[80px] pointer-events-none"
            style={{ background: 'radial-gradient(circle, oklch(68% 0.18 285 / 0.15) 0%, transparent 70%)' }}
          />
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div>
              <span className="font-mono text-xs text-accent tracking-widest">TECHNOLOGY</span>
              <h3 className="font-display text-xl text-ink font-semibold mt-2 mb-4">
                为长篇小说而生
              </h3>
              <p className="text-sm text-muted leading-relaxed">
                200+章小说的上下文管理是核心挑战。五层记忆架构在 ~20K tokens 内维持全局一致性，
                远超简单全塞 context 的方案。
              </p>
            </div>
            <div>
              <span className="font-mono text-xs text-gold tracking-widest">MEMORY</span>
              <h3 className="font-display text-xl text-ink font-semibold mt-2 mb-4">五层上下文</h3>
              <div className="space-y-2">
                {[
                  { layer: 'L1', desc: '近章全文', token: '~8K' },
                  { layer: 'L2', desc: '中距离摘要', token: '~5K' },
                  { layer: 'L3', desc: '远端语义召回', token: '~3K' },
                  { layer: 'L4', desc: '伏笔/人物状态', token: '~2K' },
                  { layer: 'L5', desc: '人物动态扩展', token: '~2.6K' },
                ].map((l) => (
                  <div key={l.layer} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-accent w-6">{l.layer}</span>
                      <span className="text-ink-2">{l.desc}</span>
                    </div>
                    <span className="font-mono text-faint">{l.token}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <span className="font-mono text-xs text-accent tracking-widest">QUALITY</span>
              <h3 className="font-display text-xl text-ink font-semibold mt-2 mb-4">
                双Agent对抗
              </h3>
              <p className="text-sm text-muted leading-relaxed mb-4">
                内容Agent生成正文后，审查Agent从5个维度评分并检测AI腔。
                内容Agent根据反馈重新输出，直到通过6道质量关卡。
              </p>
              <div className="flex flex-wrap gap-2">
                {['句式检测', '词汇密度', '对话自然度', '叙事节奏', '感官描写', '情感深度'].map((t) => (
                  <span key={t} className="text-[10px] font-mono text-muted nf-glass rounded-full px-2.5 py-1">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* === CTA === */}
      <section className="relative z-10 px-6 lg:px-12 pb-24">
        <div className="max-w-[800px] mx-auto text-center nf-glass rounded-2xl p-12 relative overflow-hidden">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse at center, oklch(68% 0.18 285 / 0.08) 0%, transparent 70%)',
            }}
          />
          <div className="relative z-10">
            <h2 className="font-display text-2xl lg:text-3xl text-ink font-semibold mb-4">
              你的下一部小说，从一个念头开始
            </h2>
            <p className="text-muted text-sm mb-8">免费版每天 5,000 字 · 无需信用卡</p>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl font-medium text-sm
                bg-gradient-to-r from-accent to-accent-2 text-paper-2
                transition-all duration-300
                hover:shadow-[0_8px_40px_-8px_oklch(68%_0.18_285_/_0.6)]
                active:scale-[0.97]"
            >
              立即开始
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* === Footer === */}
      <footer className="relative z-10 border-t border-rule px-6 lg:px-12 py-8">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Feather className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
            <span className="font-mono text-xs text-faint tracking-widest">NOVELFORGE</span>
          </div>
          <span className="text-xs text-faint">AI 网文创作引擎</span>
        </div>
      </footer>
    </div>
  )
}
