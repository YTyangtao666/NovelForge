import { prisma } from '@/lib/db/prisma'

export async function getRecentMemory(novelId: string, chapterNum: number): Promise<string> {
  let out = ''

  // N-1 chapter: full text
  const n1 = await prisma.chapter.findUnique({
    where: { novelId_chapterNumber: { novelId, chapterNumber: chapterNum - 1 } },
    select: { chapterNumber: true, title: true, content: true },
  })

  if (n1?.content) {
    out += `【第${n1.chapterNumber}章正文${n1.title ? '（' + n1.title + '）' : ''}】\n`
    out += n1.content.slice(-3000)  // Last 3000 chars to keep token budget
    out += '\n\n'
  }

  // N-2 chapter: full text
  const n2 = await prisma.chapter.findUnique({
    where: { novelId_chapterNumber: { novelId, chapterNumber: chapterNum - 2 } },
    select: { chapterNumber: true, title: true, content: true },
  })

  if (n2?.content) {
    out += `【第${n2.chapterNumber}章正文${n2.title ? '（' + n2.title + '）' : ''}】\n`
    out += n2.content.slice(-3000)
    out += '\n\n'
  }

  // N-3 to N-5: detailed summaries
  for (let i = 3; i <= 5; i++) {
    const summary = await prisma.chapterSummary.findUnique({
      where: { novelId_chapterNumber: { novelId, chapterNumber: chapterNum - i } },
      select: { chapterNumber: true, detailedSummary: true },
    })

    if (summary?.detailedSummary) {
      out += `【第${summary.chapterNumber}章摘要】\n${summary.detailedSummary}\n\n`
    }
  }

  return out.trim()
}
