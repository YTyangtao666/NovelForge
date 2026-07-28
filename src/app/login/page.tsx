'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    })

    if (result?.error) {
      setError('邮箱或密码错误')
      setLoading(false)
    } else {
      router.push('/novels')
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="font-mono text-xs text-accent tracking-widest mb-8">
          NOVELFORGE
        </div>

        <h1 className="font-display text-2xl text-ink mb-2">
          登录
        </h1>
        <p className="text-muted text-sm mb-8">
          回到你的故事世界
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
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
          </div>
          <div>
            <input
              type="password"
              placeholder="密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-paper-2 border border-rule rounded-md px-4 py-3
                text-ink placeholder:text-faint text-sm
                focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent
                transition-colors duration-150"
            />
          </div>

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
            {loading ? '登录中...' : '登录'}
          </button>
        </form>

        <p className="text-muted text-xs mt-6 text-center">
          还没有账号？
          <Link href="/register" className="text-accent ml-1 hover:underline">
            注册
          </Link>
        </p>
      </div>
    </main>
  )
}
