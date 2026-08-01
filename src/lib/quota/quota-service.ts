import { prisma } from '@/lib/db/prisma'

// Plan limits
export const PLAN_LIMITS = {
  free: { dailyWords: 5000, monthlyWords: 50000, maxNovels: 3, maxChapters: 30 },
  pro: { dailyWords: 50000, monthlyWords: 500000, maxNovels: 20, maxChapters: 500 },
  unlimited: { dailyWords: 999999, monthlyWords: 999999, maxNovels: 999, maxChapters: 9999 },
} as const

export type Plan = keyof typeof PLAN_LIMITS

export async function getUserPlan(userId: string): Promise<Plan> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true },
  })
  return (user?.plan as Plan) || 'free'
}

// In-memory quota tracking (Redis not always available)
const dailyUsage = new Map<string, { date: string; words: number }>()
const monthlyUsage = new Map<string, { month: string; words: number }>()

function getToday() { return new Date().toISOString().slice(0, 10) }
function getMonth() { return new Date().toISOString().slice(0, 7) }

export async function checkQuota(userId: string, estimatedWords: number): Promise<{
  allowed: boolean
  reason?: string
  dailyUsed: number
  dailyLimit: number
}> {
  const plan = await getUserPlan(userId)
  const limits = PLAN_LIMITS[plan]

  const today = getToday()
  const daily = dailyUsage.get(userId)
  const dailyUsed = (daily?.date === today) ? daily.words : 0

  if (dailyUsed + estimatedWords > limits.dailyWords) {
    return {
      allowed: false,
      reason: `今日配额已用尽（${dailyUsed}/${limits.dailyWords}字）`,
      dailyUsed,
      dailyLimit: limits.dailyWords,
    }
  }

  return { allowed: true, dailyUsed, dailyLimit: limits.dailyWords }
}

export async function recordUsage(userId: string, wordsGenerated: number): Promise<void> {
  const today = getToday()
  const month = getMonth()

  const daily = dailyUsage.get(userId)
  if (daily?.date === today) {
    daily.words += wordsGenerated
  } else {
    dailyUsage.set(userId, { date: today, words: wordsGenerated })
  }

  const monthly = monthlyUsage.get(userId)
  if (monthly?.month === month) {
    monthly.words += wordsGenerated
  } else {
    monthlyUsage.set(userId, { month, words: wordsGenerated })
  }
}

export async function getQuotaStatus(userId: string): Promise<{
  plan: Plan
  dailyUsed: number
  dailyLimit: number
  monthlyUsed: number
  monthlyLimit: number
  novels: number
  maxNovels: number
}> {
  const plan = await getUserPlan(userId)
  const limits = PLAN_LIMITS[plan]

  const today = getToday()
  const month = getMonth()
  const daily = dailyUsage.get(userId)
  const monthly = monthlyUsage.get(userId)
  const dailyUsed = (daily?.date === today) ? daily.words : 0
  const monthlyUsed = (monthly?.month === month) ? monthly.words : 0

  const novels = await prisma.novel.count({ where: { userId } })

  return {
    plan,
    dailyUsed,
    dailyLimit: limits.dailyWords,
    monthlyUsed,
    monthlyLimit: limits.monthlyWords,
    novels,
    maxNovels: limits.maxNovels,
  }
}
