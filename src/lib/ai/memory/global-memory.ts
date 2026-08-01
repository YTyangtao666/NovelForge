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

  let out = '【世界观设定】\n'

  // v2: background
  if (world?.background) out += `世界背景：${world.background}\n`

  // v2: power_system { overview, levels: [{level,name,desc}] }
  if (world?.power_system) {
    const ps = world.power_system
    out += `\n力量体系：${ps.overview || ''}\n`
    if (ps.levels && Array.isArray(ps.levels)) {
      out += '境界划分：'
      out += ps.levels.map((lv: any) => `${lv.name}(${lv.desc})`).join(' → ')
      out += '\n'
    }
  }

  // v2: geography { overview, locations: [{name,desc,significance}] }
  if (world?.geography) {
    const geo = world.geography
    out += `\n地理环境：${geo.overview || ''}\n`
    if (geo.locations && Array.isArray(geo.locations)) {
      const locs = geo.locations.slice(0, 5).map((l: any) => `${l.name}(${l.significance || l.desc || ''})`).join('、')
      out += `关键地点：${locs}\n`
    }
  }

  // v2: factions [{name,type,desc,responsibility,relation_to_mc}]
  if (world?.factions && Array.isArray(world.factions) && world.factions.length > 0) {
    out += '\n主要势力：\n'
    for (const f of world.factions.slice(0, 6)) {
      out += `  ${f.name}(${f.type || ''}，与主角：${f.relation_to_mc || '中立'})：${f.desc || ''}\n`
    }
  }

  // v2: rules
  if (world?.rules) out += `\n世界规则：${world.rules}\n`

  // v2: special_systems [{name,desc}]
  if (world?.special_systems && Array.isArray(world.special_systems) && world.special_systems.length > 0) {
    out += '\n特殊系统：\n'
    for (const s of world.special_systems) {
      out += `  ${s.name}：${s.desc || ''}\n`
    }
  }

  // v2: mainPlot
  out += '\n【主线剧情】\n'
  if (plot?.logline) out += `一句话简介：${plot.logline}\n`
  if (plot?.blurb) out += `简介：${plot.blurb.substring(0, 300)}\n`
  if (plot?.plot_walkthrough) {
    out += `\n主线梗概：${plot.plot_walkthrough.substring(0, 800)}\n`
  }

  // v2: key_items [{name,desc,progression}]
  if (plot?.key_items && Array.isArray(plot.key_items) && plot.key_items.length > 0) {
    out += '\n关键物品：\n'
    for (const item of plot.key_items.slice(0, 5)) {
      out += `  ${item.name}：${item.desc || ''}\n`
    }
  }

  // Novel meta
  out += `\n【全书信息】\n`
  out += `书名：${novel.title}\n`
  out += `题材：${novel.genre}\n`
  out += `叙述视角：${novel.writingPov}\n`
  out += `目标：${novel.targetChapters}章 × ${novel.targetWords}字\n`
  out += `当前进度：第${novel.currentChapter}章\n`

  // Characters (from characters table, cardData stores flat v2 format)
  const characters = await prisma.character.findMany({
    where: { novelId },
    select: { cardData: true },
  })

  if (characters.length > 0) {
    out += '\n【核心人物】\n'
    for (const c of characters) {
      const card = c.cardData as any
      out += `\n${card.name}（${card.role || '角色'}）：\n`
      if (card.personality) out += `  性格：${card.personality}\n`
      if (card.background) out += `  背景：${card.background}\n`
      if (card.motivation) out += `  动机：${card.motivation}\n`
      if (card.ability) out += `  能力：${card.ability}\n`
      if (card.growth_path) out += `  成长：${card.growth_path}\n`
    }
  }

  return out
}
