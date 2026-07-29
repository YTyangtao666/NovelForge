import { prisma } from '@/lib/db/prisma'

export async function getRemoteRecallMemory(novelId: string, chapterNum: number): Promise<string> {
  // Chapters 1 to N-21: brief summaries, only relevant ones
  const cutoff = chapterNum - 21
  if (cutoff < 1) return ''

  // Get all brief summaries
  const summaries = await prisma.chapterSummary.findMany({
    where: {
      novelId,
      chapterNumber: { lte: cutoff },
    },
    orderBy: { chapterNumber: 'asc' },
    select: { chapterNumber: true, briefSummary: true, mediumSummary: true, detailedSummary: true },
  })

  if (summaries.length === 0) return ''

  // Without vector search for now (pgvector needs raw query),
  // return a compact index of all distant chapters
  let out = '【远期记忆索引】\n'
  for (const s of summaries) {
    const text = s.briefSummary || s.mediumSummary || s.detailedSummary || ''
    if (text) {
      out += `第${s.chapterNumber}章：${text}\n`
    }
  }

  // Active foreshadowing overview
  const foreshadowings = await prisma.foreshadowing.findMany({
    where: {
      novelId,
      status: { in: ['planted', 'progressing', 'alert'] },
    },
    select: { title: true, plantedChapter: true, expectedCallback: true, status: true },
  })

  if (foreshadowings.length > 0) {
    out += '\n【活跃伏笔总览】\n'
    for (const f of foreshadowings) {
      out += `${f.title}（第${f.plantedChapter}章埋设，预计${f.expectedCallback || '未定'}回收）[${f.status}]\n`
    }
  }

  return out
}
