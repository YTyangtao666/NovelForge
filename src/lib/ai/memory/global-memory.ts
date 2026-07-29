import { prisma } from '@/lib/db/prisma'

export async function getGlobalMemory(novelId: string): Promise<string> {
  const novel = await prisma.novel.findUnique({
    where: { id: novelId },
    select: {
      title: true,
      genre: true,
      writingPov: true,
      worldSetting: true,
      mainPlot: true,
      targetChapters: true,
      targetWords: true,
      currentChapter: true,
      status: true,
    },
  })

  if (!novel) throw new Error('小说不存在')

  const world = novel.worldSetting as any
  const plot = novel.mainPlot as any

  let out = `【世界观设定】\n`
  if (world?.era) out += `时代：${world.era}\n`
  if (world?.power_system) {
    out += `力量体系：${world.power_system.name}（${world.power_system.levels?.join('→') || ''}）\n`
    if (world.power_system.description) out += world.power_system.description + '\n'
  }
  if (world?.geography) out += `地理：${world.geography}\n`
  if (world?.special_rules) out += `特殊规则：${world.special_rules}\n`

  out += `\n【主线剧情】\n`
  if (plot?.premise) out += `核心前提：${plot.premise}\n`
  if (plot?.core_conflict) out += `核心冲突：${plot.core_conflict}\n`
  if (plot?.ending_direction) out += `结局方向：${plot.ending_direction}\n`

  out += `\n【全书信息】\n`
  out += `书名：${novel.title}\n`
  out += `题材：${novel.genre}\n`
  out += `叙述视角：${novel.writingPov}\n`
  out += `目标章节：${novel.targetChapters}章 × ${novel.targetWords}字\n`
  out += `当前进度：第${novel.currentChapter}章\n`

  // Characters static DNA
  const characters = await prisma.character.findMany({
    where: { novelId },
    select: { cardData: true },
  })

  if (characters.length > 0) {
    out += `\n【核心人物】\n`
    for (const c of characters) {
      const card = c.cardData as any
      out += `\n${card.name}（${card.role || '角色'}）：\n`
      if (card.baseProfile) {
        const bp = card.baseProfile
        if (bp.personality) out += `  性格：${bp.personality}\n`
        if (bp.speechPattern) out += `  说话方式：${bp.speechPattern}\n`
        if (bp.background) out += `  背景：${bp.background}\n`
        if (bp.motivation) out += `  动机：${bp.motivation}\n`
        if (bp.flaw) out += `  缺陷：${bp.flaw}\n`
      }
    }
  }

  return out
}
