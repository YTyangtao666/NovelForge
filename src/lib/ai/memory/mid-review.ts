import { prisma } from '@/lib/db/prisma'

export async function getMidReviewMemory(novelId: string, chapterNum: number): Promise<string> {
  // N-6 to N-20: medium summaries
  const start = chapterNum - 20
  const end = chapterNum - 6

  if (end < 1) return ''

  const summaries = await prisma.chapterSummary.findMany({
    where: {
      novelId,
      chapterNumber: { gte: Math.max(1, start), lte: end },
    },
    orderBy: { chapterNumber: 'desc' },
    select: { chapterNumber: true, mediumSummary: true, detailedSummary: true },
  })

  if (summaries.length === 0) return ''

  let out = '【中期回顾】\n'
  for (const s of summaries) {
    const text = s.mediumSummary || s.detailedSummary || ''
    if (text) {
      out += `第${s.chapterNumber}章：${text}\n`
    }
  }

  return out
}
