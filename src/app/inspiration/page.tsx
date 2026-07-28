export default function InspirationPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-2xl">
        <h1 className="font-display text-3xl text-ink mb-3">
          你想写一个什么样的故事？
        </h1>
        <p className="text-muted mb-8">
          一句话也行，碎碎念也行。
        </p>
        <textarea
          className="w-full h-40 bg-paper-2 border border-rule rounded-lg p-4
            text-ink placeholder:text-faint resize-none
            focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent
            transition-colors duration-150"
          placeholder="废柴少年偶得神秘黑剑，踏上逆天修炼之路……"
        />
        <div className="flex justify-between items-center mt-4">
          <span className="font-mono text-xs text-faint">0 字</span>
          <button
            className="px-6 py-2 bg-accent text-paper rounded-md
              transition-all duration-150 ease-out
              hover:-translate-y-0.5 active:translate-y-0
              disabled:opacity-40 disabled:cursor-not-allowed"
            disabled
          >
            结构化我的灵感
          </button>
        </div>
      </div>
    </main>
  )
}
