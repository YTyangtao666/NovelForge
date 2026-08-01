import { describe, it, expect } from 'vitest'
import { extractNovelText } from '@/lib/ai/agents/scene-generator'

describe('extractNovelText — post-process LLM output to pure fiction', () => {
  it('strips "用户要求撰写" meta-preamble and keeps only fiction', () => {
    const leaked = `用户要求撰写《万界放贷》第1章的场景1正文。

关键约束：
1. 严格遵守世界观设定
2. 保持与前文的情节连贯性
3. 多用具体的动作、感官细节

场景内容：
- 地点：林家柴房与雪街
- 核心事件：大雪夜，林渊被踢出柴房

雪粒子砸在林渊脸上，像无数根烧红的针被寒风卷着刺进皮肉。

柴房的门板在他后背撞碎，腐朽的木刺刮破单衣，血珠刚渗出就被冻成暗红色的冰渣。`

    const result = extractNovelText(leaked)

    // Meta-text must be gone
    expect(result).not.toContain('用户要求')
    expect(result).not.toContain('关键约束')
    expect(result).not.toContain('场景内容')
    expect(result).not.toContain('严格遵守')

    // Fiction text must be preserved
    expect(result).toContain('雪粒子砸在林渊脸上')
    expect(result).toContain('柴房的门板在他后背撞碎')
  })

  it('strips trailing meta-commentary (检查/字数/构思)', () => {
    const leaked = `风雪像刀子一样割在脸上。林渊的后背重重撞在石狮基座上。

检查字数：大约450-500字左右，符合要求。
情绪检查：震惊、酸楚、希望。
钩子：远处雪街尽头的金色气运光柱。
多视角处理：主要是林渊的感受。
爽点结构：压抑→爆发→震惊→后果。`

    const result = extractNovelText(leaked)

    expect(result).toContain('风雪像刀子一样割在脸上')
    expect(result).not.toContain('检查字数')
    expect(result).not.toContain('情绪检查')
    expect(result).not.toContain('钩子')
    expect(result).not.toContain('多视角处理')
    expect(result).not.toContain('爽点结构')
  })

  it('handles mid-text meta-blocks (让我构思/让我写/具体细节)', () => {
    const leaked = `林渊蜷缩在雪地中。

让我构思具体细节：
- 雪夜，寒风像刀子
- 林渊被从柴房踢出来

让我写：

雪粒子砸在林渊脸上。柴房的门板在他后背撞碎。`

    const result = extractNovelText(leaked)

    expect(result).not.toContain('让我构思')
    expect(result).not.toContain('让我写')
    expect(result).toContain('雪粒子砸在林渊脸上')
  })

  it('handles "我需要承接" planning blocks', () => {
    const leaked = `我需要承接这个结尾，写场景2。

构思：
- 林渊在雪街角落，系统觉醒
- 因果之眼开启
- 具体细节：金光在脑海中炸开

金光不是在眼前炸开，而是在颅骨内侧冰冷地铺开。`

    const result = extractNovelText(leaked)

    expect(result).not.toContain('我需要承接')
    expect(result).not.toContain('构思')
    expect(result).toContain('金光不是在眼前炸开')
  })

  it('handles "前文回顾" blocks', () => {
    const leaked = `前文回顾（场景1结尾）：
林渊蜷进墙根的暗影里。

远处雪街的尽头，传来一声微弱的啼哭。`

    const result = extractNovelText(leaked)

    expect(result).not.toContain('前文回顾')
    // Should keep the actual narrative
    expect(result).toContain('远处雪街的尽头')
  })

  it('returns clean fiction unchanged (no false positives)', () => {
    const cleanFiction = `雪粒子砸在林渊脸上，像无数根烧红的针被寒风卷着刺进皮肉。

柴房的门板在他后背撞碎，腐朽的木刺刮破单衣，血珠刚渗出就被冻成暗红色的冰渣。林管家提着灯笼站在台阶上，光晕里浮动的尘埃都透着一股嫌恶。

"家主念旧，养了你五年，养出条不知感恩的野狗。"`

    const result = extractNovelText(cleanFiction)

    // Clean fiction should pass through unchanged
    expect(result).toBe(cleanFiction)
  })

  it('handles "检查禁用词" checklist blocks', () => {
    const leaked = `林渊低头看着掌心。

检查禁用词：
- 宛如：无
- 不禁：无
- 微微一笑：无

字数检查：大约480字。`

    const result = extractNovelText(leaked)

    expect(result).toContain('林渊低头看着掌心')
    expect(result).not.toContain('检查禁用词')
    expect(result).not.toContain('字数检查')
    expect(result).not.toContain('宛如：无')
  })

  it('handles "前文记忆/前文状态" analysis blocks (real E2E leak)', () => {
    const leaked = `前文状态（根据用户提供的场景2和场景4信息，以及章纲）：

等等，用户提供的任务信息有点混乱。让我重新梳理：

根据用户提供的章纲：

所以场景3发生在场景2之后。

林渊循着那道烫穿风雪的金色气运光柱，穿过三条长街。`

    const result = extractNovelText(leaked)

    expect(result).not.toContain('前文状态')
    expect(result).not.toContain('等等')
    expect(result).not.toContain('让我重新梳理')
    expect(result).not.toContain('根据用户')
    expect(result).toContain('林渊循着')
  })

  it('handles "视角" analysis blocks', () => {
    const leaked = `林渊视角：冷静、算计
陈炎视角：痛苦、警惕

风雪中的破庙里，林渊蹲下身。`

    const result = extractNovelText(leaked)

    expect(result).not.toContain('林渊视角')
    expect(result).not.toContain('陈炎视角')
    expect(result).toContain('风雪中的破庙')
  })

})