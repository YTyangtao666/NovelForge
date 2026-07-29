import { prisma } from '@/lib/db/prisma'

export async function getCharacterStates(novelId: string, chapterNum: number): Promise<string> {
  const characters = await prisma.character.findMany({
    where: { novelId },
    select: { cardData: true },
  })

  if (characters.length === 0) return ''

  let out = '【角色状态（截至上一章）】\n'
  for (const c of characters) {
    const card = c.cardData as any
    const cs = card.currentState

    out += `\n${card.name}（${card.role || '角色'}）：\n`

    // Static DNA key traits
    if (card.baseProfile) {
      const bp = card.baseProfile
      if (bp.personality) out += `  性格：${bp.personality}\n`
      if (bp.speechPattern) out += `  说话方式：${bp.speechPattern}\n`
    }

    if (cs) {
      if (cs.location) out += `  位置：${cs.location}\n`
      if (cs.emotionalState) out += `  情绪：${cs.emotionalState}\n`
      if (cs.physicalCondition) out += `  身体：${cs.physicalCondition}\n`
      if (cs.currentGoal) out += `  目标：${cs.currentGoal}\n`
      if (cs.inventory?.length) out += `  持有：${cs.inventory.join(', ')}\n`
      if (cs.knowledgeState?.length) {
        const known = cs.knowledgeState.filter((k: string) => k.startsWith('已知'))
        if (known.length) out += `  已知：${known.join('; ')}\n`
      }
    }

    // Writing constraints
    const wc = card.writingConstraints
    if (wc?.mustNotDo?.length) {
      out += `  禁止：${wc.mustNotDo.join('; ')}\n`
    }
    if (wc?.mustDo?.length) {
      out += `  要求：${wc.mustDo.join('; ')}\n`
    }
  }

  return out
}

export async function getForeshadowingReminders(novelId: string, chapterNum: number): Promise<string> {
  const foreshadowings = await prisma.foreshadowing.findMany({
    where: {
      novelId,
      plantedChapter: { lte: chapterNum },
    },
  })

  if (foreshadowings.length === 0) return ''

  let out = '【伏笔提醒】\n'
  for (const f of foreshadowings) {
    out += `\n▶ ${f.title}（${f.priority}优先级）\n`
    out += `  描述：${f.description}\n`
    out += `  埋设：第${f.plantedChapter}章 — ${f.plantedDetail}\n`

    if (f.expectedCallback) out += `  预计回收：${f.expectedCallback}\n`
    out += `  状态：${f.status}\n`

    if (f.status === 'alert') {
      out += `  ⚠ 此伏笔已超期，本章应考虑回收\n`
    }

    if (chapterNum === f.plantedChapter) {
      out += `  → 本章需要自然地埋设此伏笔\n`
    }

    // Progress log
    const log = f.progressLog as any[]
    if (log?.length > 0) {
      out += `  推进记录：\n`
      for (const entry of log) {
        out += `    第${entry.chapter}章 [${entry.action}]：${entry.note}\n`
      }
    }
  }

  return out
}
