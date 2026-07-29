import { prisma } from '@/lib/db/prisma'

export async function getChapterBrief(novelId: string, chapterNum: number): Promise<{
  current: string
  next: string
}> {
  const current = await prisma.chapter.findUnique({
    where: { novelId_chapterNumber: { novelId, chapterNumber: chapterNum } },
    select: { title: true, outline: true, status: true },
  })

  const next = await prisma.chapter.findUnique({
    where: { novelId_chapterNumber: { novelId, chapterNumber: chapterNum + 1 } },
    select: { title: true, outline: true },
  })

  let currentStr = ''
  if (current) {
    currentStr = `【第${chapterNum}章大纲${current.title ? '：' + current.title : ''}】\n`
    const outline = current.outline as any
    if (outline?.scenes) {
      for (const scene of outline.scenes) {
        currentStr += `场景${scene.sequence}[${scene.type}]：${scene.location} · ${scene.characters?.join(', ') || ''} · ${scene.event}（${scene.mood}）\n`
      }
    }
    if (outline?.chapterGoal) currentStr += `本章目标：${outline.chapterGoal}\n`
    if (outline?.foreshadowing?.plant?.length) currentStr += `需要埋设：${outline.foreshadowing.plant.join('; ')}\n`
    if (outline?.foreshadowing?.callback?.length) currentStr += `需要推进/回收：${outline.foreshadowing.callback.join('; ')}\n`
    if (outline?.endHook) currentStr += `章尾钩子：${outline.endHook}\n`
    if (outline?.targetWordCount) currentStr += `目标字数：${outline.targetWordCount}字\n`
  }

  let nextStr = ''
  if (next) {
    nextStr = `\n【第${chapterNum + 1}章预览${next.title ? '：' + next.title : ''}】\n`
    const nOutline = next.outline as any
    if (nOutline?.chapterGoal) nextStr += `方向：${nOutline.chapterGoal}\n`
    else if (nOutline?.scenes) nextStr += `方向：${nOutline.scenes[0]?.event || ''}\n`
  }

  return { current: currentStr, next: nextStr }
}
