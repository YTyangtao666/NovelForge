'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function RegisterPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const resp = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, username }),
      })

      const data = await resp.json()

      if (!resp.ok) {
        setError(data.error || '注册失败')
        setLoading(false)
        return
      }

      // Auto-redirect to login
      router.push('/login')
    } catch {
      setError('网络错误，请重试')
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="font-mono text-xs text-accent tracking-widest mb-8">
          NOVELFORGE
        </div>

        <h1 className="font-display text-2xl text-ink mb-2">
          创建账号
        </h1>
        <p className="text-muted text-sm mb-8">
          开始你的第一部作品
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            placeholder="用户名"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="w-full bg-paper-2 border border-rule rounded-md px-4 py-3
              text-ink placeholder:text-faint text-sm
              focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent
              transition-colors duration-150"
          />
          <input
            type="email"
            placeholder="邮箱"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full bg-paper-2 border border-rule rounded-md px-4 py-3
              text-ink placeholder:text-faint text-sm
              focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent
              transition-colors duration-150"
          />
          <input
            type="password"
            placeholder="密码（至少6位）"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="w-full bg-paper-2 border border-rule rounded-md px-4 py-3
              text-ink placeholder:text-faint text-sm
              focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent
              transition-colors duration-150"
          />

          {error && (
            <p className="text-error text-xs">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-accent text-paper rounded-md font-medium text-sm
              transition-all duration-150 ease-out
              hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]
              disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading ? '创建中...' : '注册'}
          </button>
        </form>

        <p className="text-muted text-xs mt-6 text-center">
          已有账号？
          <Link href="/login" className="text-accent ml-1 hover:underline">
            登录
          </Link>
        </p>
      </div>
    </main>
  )
}
