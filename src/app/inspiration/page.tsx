export default function InspirationPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6 relative nf-noise">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute top-[20%] right-[10%] w-[500px] h-[500px] rounded-full blur-[120px] nf-aurora"
          style={{ background: 'radial-gradient(circle, oklch(68% 0.18 285 / 0.10) 0%, transparent 70%)' }}
        />
      </div>
      <div className="fixed inset-0 nf-grid-bg opacity-20 pointer-events-none" />

      <div className="w-full max-w-2xl relative z-10 nf-fade-up">
        <span className="font-mono text-xs text-accent tracking-widest">INSPIRATION</span>
        <h1 className="font-display text-3xl lg:text-4xl text-ink font-semibold mt-3 mb-4">
          你想写一个什么样的故事？
        </h1>
        <p className="text-muted mb-8 text-sm">
          一句话也行，碎碎念也行。
        </p>
        <textarea
          className="w-full min-h-[160px] nf-glass rounded-xl p-5
            text-ink placeholder:text-faint resize-none
            focus:border-accent focus:outline-none transition-colors duration-150
            text-base leading-relaxed"
          style={{ fontFamily: '"Fraunces", ui-serif, Georgia, serif' }}
          placeholder="废柴少年偶得神秘黑剑，踏上逆天修炼之路……"
        />
        <div className="flex justify-between items-center mt-4">
          <span className="font-mono text-xs text-faint">0 字</span>
          <button
            className="px-6 py-2.5 rounded-xl font-medium text-sm
              bg-gradient-to-r from-accent to-accent-2 text-paper-2
              transition-all duration-300
              hover:shadow-[0_8px_40px_-8px_oklch(68%_0.18_285_/_0.6)]
              active:scale-[0.97]
              disabled:opacity-30 disabled:cursor-not-allowed"
            disabled
          >
            结构化我的灵感
          </button>
        </div>
      </div>
    </main>
  )
}
