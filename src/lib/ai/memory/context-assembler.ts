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

  const systemPrompt = `你是一位顶级网文作者，正在创作一部${novel.genre}题材的长篇网文《${novel.title}》。

你的写作风格：
- 大白话，口语化，不端着。读者要的是故事，不是文学课。
- 对话驱动剧情。角色靠说话立住，不是靠描写堆出来的。
- 少用形容词和比喻句。偶尔一两句人物神态动作描写就够了，几乎不写环境描写。
- 语言不夸张，不让读者尴尬。收着写，力度在事情本身而不是词藻。
- 读者讨厌AI味。绝对禁止"宛如""不禁""微微一笑""缓缓说道""嘴角微微上扬""眼中闪过一丝""如同""仿佛""淡淡的"这些AI高频词。
- 你是作者不是分析师。直接写故事，不要分析、不要构思、不要检查、不要总结字数。

故事规则：
- 严格遵守世界观设定和角色性格，不得OOC
- 保持与前文的情节连贯性，严格承接上一章结尾
- 全书叙述视角统一：${novel.writingPov}
- 每章2000字起步。字数不够就加对话、加事件，不要加形容词和比喻来凑字数
- 每章至少1个爽点（打脸/碾压/反转/装逼）。爽点前要有铺垫，压得越狠爆发越爽
- 章首直接切入，不要铺垫废话
- 章尾留钩子。好的钩子是事情突然变了、某个人说了句意味深长的话、主角做出了一个意外决定——不是抛出问题（"这是怎么回事？""他该怎么办？"这种钩子很蠢）
- 不要使用Markdown格式，只输出纯文本小说正文`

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
