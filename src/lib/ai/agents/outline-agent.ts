import { prisma } from '@/lib/db/prisma'
import { generateJSONLLM } from '@/lib/ai/llm-client'
import { getVolumeContext } from '@/lib/ai/memory/volume-context'

export interface OutlineInput {
  storyType: string
  chapterCount: number
  targetWords: number
  writingStyle: string
  writingPOV: string
  storySynopsis: string
}

// ==================== 完整小说策划案 ====================
export interface NovelSetting {
  title: string
  blurb: string                              // 营销简介（有情绪、有金句、有悬念）
  logline: string                            // 一句话简介

  worldSetting: {
    background: string                       // 世界观详细背景
    geography: {                             // 地理（结构化，精确到城市/区域）
      overview: string                       // 总览
      locations: { name: string; desc: string; significance: string }[]  // 具体地点
    }
    power_system: {                          // 力量体系（结构化）
      overview: string                       // 总述
      levels: { level: string; name: string; desc: string }[]  // 每个境界/等级
    }
    factions: {                              // 势力（带职责）
      name: string
      type: string                           // 类型：军队/宗门/组织/家族
      desc: string
      responsibility: string                 // 职责/职能
      relation_to_mc: string                 // 与主角关系
    }[]
    rules: string                            // 世界核心规则
    special_systems: { name: string; desc: string }[]  // 特殊系统（如放贷系统、签到系统等）
  }

  characters: {
    protagonist: {
      name: string
      personality: string
      background: string
      motivation: string
      abilities: string[]                    // 天赋/金手指（可能有多个）
      growth_path: string                    // 成长路线概述
    }
    heroines: {                              // 女主（可以有多个）
      name: string
      personality: string
      ability: string
      relation: string                       // 与主角关系/感情线
    }[]
    supporting: {
      name: string
      role: string
      personality: string
      ability: string
      relation: string
    }[]
    antagonists: {                           // 反派（可以有多个）
      name: string
      personality: string
      motivation: string
      ability: string
      threat_level: string                   // 威胁等级
    }[]
  }

  plot_walkthrough: string                   // 完整主线剧情（从头到尾的详细走查，500字以上）

  key_items: {                               // 关键物品/序列（如饮血战刀、序列列表）
    name: string
    desc: string
    progression: string                      // 进化/获取路线
  }[]

  volumes: {
    volumeNum: number
    volumeTitle: string
    chapters: string
    plot_summary: string
    key_events: string[]
    climax: string
    volume_hook: string
  }[]
}

export interface OutlineResult {
  setting: NovelSetting
  chapters: { num: number; title: string; outline: string; volumeNum: number }[]
}

export async function generateOutline(
  novelId: string,
  input: OutlineInput,
  onProgress?: (message: string) => void,
): Promise<OutlineResult> {
  // Phase 1: 生成完整策划案
  console.log('[outline] Phase 1: generating full novel bible...')
  onProgress?.('Phase 1: 生成世界观、人物设定、分卷剧情...')
  const settingPrompt = buildSettingPrompt(input)
  const setting = await generateJSONLLM<NovelSetting>(settingPrompt, undefined, {
    temperature: 0.8,
    maxTokens: 16000,
  })

  console.log('[outline] Phase 1 done. Volumes:', setting.volumes?.length)
  onProgress?.(`Phase 1 完成: ${(setting.volumes?.length || 0)}卷设定已生成`)

  // 保存设定
  await prisma.novel.update({
    where: { id: novelId },
    data: {
      title: setting.title,
      worldSetting: setting.worldSetting || {},
      mainPlot: {
        blurb: setting.blurb || '',
        logline: setting.logline || '',
        characters: setting.characters || {},
        plot_walkthrough: setting.plot_walkthrough || '',
        key_items: setting.key_items || [],
        volumes: setting.volumes || [],
      },
      status: 'outlining',
    },
  })

  // 创建空章节记录（只有编号，不含详细章纲）
  // 章纲在用户进入编辑器后通过"章纲卡片"功能逐章生成
  const allChapters: { num: number; title: string; outline: string; volumeNum: number }[] = []
  const totalChapters = input.chapterCount

  for (let i = 1; i <= totalChapters; i++) {
    // Determine which volume this chapter belongs to
    let volNum = 1
    for (const v of (setting.volumes || [])) {
      const rangeMatch = v.chapters?.match(/(\d+)\s*[-~]\s*(\d+)/)
      if (rangeMatch) {
        const s = parseInt(rangeMatch[1])
        const e = parseInt(rangeMatch[2])
        if (i >= s && i <= e) { volNum = v.volumeNum; break }
      }
    }

    await prisma.chapter.upsert({
      where: { novelId_chapterNumber: { novelId, chapterNumber: i } },
      create: {
        novelId,
        chapterNumber: i,
        title: `第${i}章`,
        outline: { volumeNum: volNum },
        status: 'pending',
      },
      update: {
        outline: { volumeNum: volNum },
      },
    })
    allChapters.push({ num: i, title: `第${i}章`, outline: '', volumeNum: volNum })
  }
  onProgress?.(`已创建${totalChapters}个空章节`)

  // Save characters
  if (setting.characters?.protagonist?.name) {
    const chars: Array<Record<string, any>> = []
    const prot = setting.characters.protagonist
    chars.push({ name: prot.name, role: '主角', personality: prot.personality, background: prot.background, motivation: prot.motivation, ability: (prot.abilities || []).join('、'), growth_path: prot.growth_path || '' })
    for (const h of (setting.characters.heroines || [])) {
      chars.push({ name: h.name, role: '女主', personality: h.personality, ability: h.ability, relation: h.relation })
    }
    for (const s of (setting.characters.supporting || [])) {
      chars.push({ name: s.name, role: s.role || '配角', personality: s.personality, ability: s.ability, relation: s.relation })
    }
    for (const a of (setting.characters.antagonists || [])) {
      chars.push({ name: a.name, role: '反派', personality: a.personality, motivation: a.motivation, ability: a.ability, threat_level: a.threat_level })
    }
    await prisma.character.deleteMany({ where: { novelId } })
    for (const c of chars) {
      await prisma.character.create({ data: { novelId, cardData: c } })
    }
    console.log('[outline] Characters saved:', chars.length)
  }

  console.log('[outline] Done. Setting + empty chapters:', allChapters.length)
  onProgress?.('大纲策划案生成完成')
  return { setting, chapters: allChapters }
}

// ==================== 章纲卡片 ====================
export async function generateChapterBriefCards(novelId: string, chapterNum: number) {
  const novel = await prisma.novel.findUnique({ where: { id: novelId } })
  if (!novel) throw new Error('小说不存在')

  const chapter = await prisma.chapter.findUnique({
    where: { novelId_chapterNumber: { novelId, chapterNumber: chapterNum } },
  })

  const worldSetting = novel.worldSetting as any
  const mainPlot = novel.mainPlot as any

  // Get volume context for this chapter
  const volumeContext = await getVolumeContext(novelId, chapterNum)

  // Get previous chapter summary (progressive disclosure)
  let prevSummary = ''
  const prevChapter = await prisma.chapter.findUnique({
    where: { novelId_chapterNumber: { novelId, chapterNumber: chapterNum - 1 } },
    select: { title: true, content: true },
  })
  if (prevChapter?.content) {
    prevSummary = prevChapter.content.substring(0, 300) + '...'
  }

  const prompt = `你是一位资深网文编辑。请为《${novel.title}》第${chapterNum}章生成3个不同方向的章纲方案。

${volumeContext}

【世界观】力量体系：${worldSetting?.power_system?.levels?.map((l: any) => l.name).join('→') || ''}
【主线梗概】${mainPlot?.plot_walkthrough?.substring(0, 400) || ''}
${prevSummary ? `\n【前一章结尾】\n${prevSummary}\n` : ''}
【本章大纲】${JSON.stringify(chapter?.outline || {})}

生成3个方案，确保方向不同：
- 方案A：主线推进（忠实执行大纲）
- 方案B：意外转折（增加意外元素）
- 方案C：情感深挖（侧重角色内心）

每个方案JSON格式：
{
  "title": "章节标题",
  "scenes": [{"sequence":1,"type":"setup","location":"地点","characters":["人物"],"event":"事件","mood":"情绪","targetWords":500}],
  "chapter_goal": "本章目标",
  "end_hook": "章尾钩子",
  "target_word_count": ${novel.targetWords}
}

输出3个方案的JSON数组。不要使用省略号，所有字段必须填写真实内容。`

  const result = await generateJSONLLM<any[]>(prompt, undefined, {
    temperature: 0.9,
    maxTokens: 8000,
  })

  if (chapter) {
    await prisma.chapterBriefCard.upsert({
      where: { chapterId: chapter.id },
      create: {
        novelId, chapterId: chapter.id, chapterNumber: chapterNum,
        cardA: result[0], cardB: result[1], cardC: result[2],
      },
      update: { cardA: result[0], cardB: result[1], cardC: result[2] },
    })
  }

  return result
}

// ==================== Prompt Builders ====================

function buildSettingPrompt(input: OutlineInput): string {
  const totalChapters = input.chapterCount
  let volumeCount = 1
  if (totalChapters <= 10) volumeCount = 1
  else if (totalChapters <= 30) volumeCount = 2
  else if (totalChapters <= 60) volumeCount = 3
  else if (totalChapters <= 100) volumeCount = 4
  else volumeCount = 5

  const chaptersPerVolume = Math.ceil(totalChapters / volumeCount)
  const volumeRanges: string[] = []
  for (let i = 0; i < volumeCount; i++) {
    const start = i * chaptersPerVolume + 1
    const end = Math.min((i + 1) * chaptersPerVolume, totalChapters)
    volumeRanges.push(`第${i + 1}卷: 第${start}-${end}章`)
  }

  return `你是一位顶尖网文策划大师，精通起点、番茄、飞卢等平台的爆款创作，擅长构建宏大世界观、复杂势力关系和令人血脉贲张的爽文节奏。

现在需要根据以下灵感，设计一份完整的「小说策划圣经」——包含简介、世界观、人物、势力、主线、分卷。

【故事类型】${input.storyType}
【总章节数】${input.chapterCount}章
【每章字数】${input.targetWords}字
【叙述视角】${input.writingPOV}
【故事灵感】${input.storySynopsis}
【分卷规划】${volumeCount}卷
${volumeRanges.map((v) => '  ' + v).join('\n')}

请直接输出以下JSON（禁止markdown，禁止省略号，禁止思考过程）：

{
  "title": "小说标题（有吸引力，符合网文命名风格）",
  "blurb": "营销简介。要有情绪张力、有金句、有悬念。参考格式：用短句铺陈主角实力和遭遇，中间用'然...'转折，结尾用一句霸气宣言收束。200-400字。",
  "logline": "一句话简介，30字以内",

  "worldSetting": {
    "background": "世界观详细背景。这个世界的起源、现状、核心矛盾。150字以上。",
    "geography": {
      "overview": "世界地理总览（如：蓝星分为龙国和西方，中间是万象森林...）",
      "locations": [
        {"name": "地点名（如：京城/广城/万象森林）", "desc": "地点描述", "significance": "对剧情的重要性"}
      ]
    },
    "power_system": {
      "overview": "力量体系总述（修炼方式、核心资源、瓶颈等）",
      "levels": [
        {"level": "1", "name": "境界名（如：炼体/一境修气血）", "desc": "该境界的能力和特点"}
      ]
    },
    "factions": [
      {"name": "势力名", "type": "军队/宗门/组织/家族/商会", "desc": "势力简介", "responsibility": "主要职责", "relation_to_mc": "与主角的关系（敌对/中立/盟友/从属）"}
    ],
    "rules": "世界核心规则（限制条件、禁忌、因果法则等），100字以上",
    "special_systems": [
      {"name": "系统/机制名（如：万界放贷系统/签到系统/血神面板）", "desc": "系统功能详解"}
    ]
  },

  "characters": {
    "protagonist": {
      "name": "主角名",
      "personality": "性格特点，要有层次感（外在 vs 内在），50字以上",
      "background": "身世背景，100字以上",
      "motivation": "核心驱动力/终极目标",
      "abilities": ["天赋1（如：SSS级血神）", "天赋2（如：上帝之眼）", "金手指描述"],
      "growth_path": "成长路线概述（从弱到强的关键节点）"
    },
    "heroines": [
      {"name": "女主名", "personality": "性格", "ability": "天赋/能力", "relation": "与主角的感情线发展"}
    ],
    "supporting": [
      {"name": "配角名", "role": "角色定位（导师/兄弟/下属）", "personality": "性格", "ability": "能力", "relation": "与主角的关系"}
    ],
    "antagonists": [
      {"name": "反派名", "personality": "性格（不能脸谱化，要有动机）", "motivation": "反派行为动机", "ability": "实力/手段", "threat_level": "威胁等级（如：阶段性BOSS/终极反派）"}
    ]
  },

  "plot_walkthrough": "完整主线剧情走查。从开头写到结局，涵盖所有重要转折点、伏笔、高潮。用流畅的叙事语言写，不是列大纲而是讲故事梗概。500字以上。",

  "key_items": [
    {"name": "关键物品/武器名（如：饮血战刀/万界放贷系统）", "desc": "物品描述", "progression": "获取和进化路线"}
  ],

  "volumes": [
    {
      "volumeNum": 1,
      "volumeTitle": "卷标题（如：第一卷 蛰伏觉醒）",
      "chapters": "章节范围，如 1-${chaptersPerVolume}",
      "plot_summary": "本卷完整剧情，150字以上，包含起承转合",
      "key_events": ["关键事件1", "关键事件2", "关键事件3"],
      "climax": "本卷高潮场景",
      "volume_hook": "引入下一卷的悬念"
    }
  ]
}

严格要求：
1. 简介blurb必须有情绪张力——不是平铺直叙，而是有高潮有转折有金句
2. 地理locations至少5个具体地点，每个都要有剧情意义
3. 境界levels至少5个等级，从低到高排列
4. 势力factions至少4个，每个有明确职责
5. 主角可能有多个天赋/金手指，全部写入abilities数组
6. 反派不能是脸谱化的坏人，要有合理的动机
7. plot_walkthrough必须500字以上，覆盖从开头到结局的完整故事线
8. 每卷plot_summary至少150字
9. 必须生成完整的${volumeCount}卷
10. 绝对禁止省略号"..."`
}

function buildChapterPrompt(
  setting: NovelSetting,
  vol: NovelSetting['volumes'][0],
  chapterStart: number,
  chapterEnd: number,
  writingPOV: string,
): string {
  const chapterCount = chapterEnd - chapterStart + 1
  const protName = setting.characters?.protagonist?.name || '主角'

  return `你是一位资深网文编辑，现在需要将分卷大纲展开为具体的逐章大纲。

【小说】《${setting.title}》
【世界观】${JSON.stringify(setting.worldSetting).substring(0, 600)}
【主角】${protName} - ${setting.characters?.protagonist?.abilities?.join('、') || ''}
【主线梗概】${setting.plot_walkthrough?.substring(0, 400) || ''}
【叙述视角】${writingPOV}

【本卷信息】
卷号：第${vol.volumeNum}卷
卷名：${vol.volumeTitle}
章节范围：第${chapterStart}-${chapterEnd}章（共${chapterCount}章）
本卷剧情：${vol.plot_summary}
关键事件：${vol.key_events?.join('、')}
本卷高潮：${vol.climax}
${vol.volume_hook ? '下卷钩子：' + vol.volume_hook : ''}

请为第${chapterStart}到第${chapterEnd}章生成逐章详细大纲。直接输出JSON：
{
  "chapters": [
    {
      "num": ${chapterStart},
      "title": "章节标题（要有吸引力和爽点暗示）",
      "outline": "本章详细大纲（80-150字）。包含：开场场景、核心事件、关键冲突、章末钩子。"
    }
  ]
}

严格要求：
1. 必须生成完整的${chapterCount}章
2. 前三章必须是"黄金三章"节奏
3. 每章结尾必须有钩子
4. 本卷关键事件必须合理分配到各章节
5. 禁止省略号"..."`
}

function buildFlatChapterPrompt(
  setting: NovelSetting,
  totalChapters: number,
  writingPOV: string,
): string {
  return `你是一位资深网文编辑，请为以下小说生成完整的逐章大纲。

【小说】《${setting.title}》
【世界观】${JSON.stringify(setting.worldSetting).substring(0, 400)}
【主角】${setting.characters?.protagonist?.name || '主角'}
【主线】${setting.plot_walkthrough?.substring(0, 400) || ''}
【叙述视角】${writingPOV}

请为第1章到第${totalChapters}章生成逐章大纲。直接输出JSON：
{"chapters": [{"num": 1, "title": "章节标题", "outline": "本章详细大纲（80-150字）"}]}

必须生成完整的${totalChapters}章。禁止省略号。`
}
