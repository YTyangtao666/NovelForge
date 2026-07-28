import Link from 'next/link'

export default function LandingPage() {
  return (
    <main className="min-h-screen flex">
      {/* Left: Brand */}
      <section className="flex-1 flex flex-col justify-center px-12 lg:px-20 py-16">
        <div className="font-mono text-xs text-accent tracking-widest mb-8">
          NOVELFORGE
        </div>

        <h1 className="font-display text-4xl lg:text-5xl leading-tight text-ink mb-6 max-w-xl">
          写一部让人停不下来的小说
        </h1>

        <p className="text-ink-2 text-lg mb-10 max-w-md leading-relaxed">
          AI网文创作引擎。
          <br />
          五层记忆，场景级生成，文风指纹克隆，双Agent质量对抗。
        </p>

        <div className="flex items-center gap-6">
          <Link
            href="/inspiration"
            className="inline-flex items-center px-8 py-3 bg-accent text-paper font-medium rounded-md
              transition-all duration-150 ease-out
              hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]
              focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            开始创作
          </Link>
          <span className="font-mono text-xs text-faint">
            100章不失忆
          </span>
        </div>
      </section>

      {/* Right: Preview (placeholder for product screenshot) */}
      <section className="hidden lg:flex flex-1 items-center justify-center bg-paper-2">
        <div className="w-[480px] aspect-[3/4] bg-paper-3 rounded-lg border border-rule p-8 shadow-2xl">
          <div className="font-display text-lg text-ink mb-4">第十五章 暗流涌动</div>
          <div className="space-y-3 text-sm text-ink-2 leading-loose">
            <p>雨声从窗外渗进来的时候，林墨正坐在黑暗中。</p>
            <p>他没有开灯，只有手机屏幕的微光映着他的脸。</p>
            <p className="text-muted">"……又来了。"他低声说，声音里没有波澜。</p>
            <div className="h-px bg-rule my-4" />
            <div className="font-mono text-xs text-faint">
              场景 2/4 · 审查 88分 · 2,340字
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
