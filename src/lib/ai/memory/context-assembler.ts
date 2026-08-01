import { prisma } from '@/lib/db/prisma'
import { getGlobalMemory } from './global-memory'
import { getChapterBrief } from './chapter-brief'
import { getRecentMemory } from './recent-window'
import { getMidReviewMemory } from './mid-review'
import { getRemoteRecallMemory } from './remote-recall'
import { getCharacterStates, getForeshadowingReminders } from './extensions'
import { getVolumeContext } from './volume-context'

export interface AssembledContext {
  systemPrompt: string
  globalMemory: string
  chapterBrief: string
  recentMemory: string
  midReview: string
  remoteRecall: string
  characterStates: string
  foreshadowingReminders: string
  volumeContext: string
  toPrompt: () => string
}

export async function assembleContext(novelId: string, chapterNum: number): Promise<AssembledContext> {
  const novel = await prisma.novel.findUnique({
    where: { id: novelId },
    select: { title: true, genre: true, writingPov: true, targetWords: true },
  })

  if (!novel) throw new Error('小说不存在')

  const [
    globalMemory,
    brief,
    recentMemory,
    midReview,
    remoteRecall,
    characterStates,
    foreshadowingReminders,
    volumeContext,
  ] = await Promise.all([
    getGlobalMemory(novelId),
    getChapterBrief(novelId, chapterNum),
    getRecentMemory(novelId, chapterNum),
    getMidReviewMemory(novelId, chapterNum),
    getRemoteRecallMemory(novelId, chapterNum),
    getCharacterStates(novelId, chapterNum),
    getForeshadowingReminders(novelId, chapterNum),
    getVolumeContext(novelId, chapterNum),
  ])

  const systemPrompt = `你是一位顶级网文作家，擅长写让人停不下来的爆款小说。你正在创作一部${novel.genre}题材的长篇网文《${novel.title}》。

创作要求：
1. 严格遵守世界观设定和角色性格，不得OOC
2. 保持与前文的情节连贯性，严格承接上一章结尾的场景、时间和情绪
3. 多用具体的动作、感官细节和对话推进情节，少用抽象总结性叙述
4. 人物对话要符合各自性格，避免所有角色说话腔调雷同
5. 章节结尾留出自然的悬念或情绪钩子
6. 全书叙述视角严格统一：${novel.writingPov}
7. 不要使用任何Markdown格式符号
8. 只输出小说正文，禁止出现章节标题、章节号等元信息
9. 避免使用"宛如""不禁""微微一笑""缓缓说道""嘴角微微上扬""眼中闪过一丝"等AI高频套话

网文爽感规则：
- 每2000-3000字至少1个小爽点（主角小胜/打脸/展示能力）
- 爽点前必须有等量铺垫（压抑→爆发→震惊→后果）
- 章首必须用钩子开场（悬念/动作/对话/反差/感官/时间/情绪）
- 章尾必须留钩子`

  // Wrap brief with section label
  const chapterBrief = brief.current
    ? `【章纲】\n${brief.current}${brief.next ? '\n' + brief.next : ''}`
    : ''

  return {
    systemPrompt,
    globalMemory,
    chapterBrief,
    recentMemory,
    midReview,
    remoteRecall,
    characterStates,
    foreshadowingReminders,
    volumeContext,
    toPrompt() {
      let parts: string[] = []

      if (globalMemory) parts.push(globalMemory)
      if (volumeContext) parts.push(volumeContext)
      if (chapterBrief) parts.push(chapterBrief)
      if (recentMemory) {
        parts.push('【前文记忆】\n' + recentMemory)
      }
      if (midReview) parts.push(midReview)
      if (remoteRecall) parts.push(remoteRecall)
      if (characterStates) parts.push(characterStates)
      if (foreshadowingReminders) parts.push(foreshadowingReminders)

      return parts.join('\n\n---\n\n')
    },
  }
}
