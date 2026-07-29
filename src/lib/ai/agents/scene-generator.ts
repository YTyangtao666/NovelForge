import { generateLLM, streamLLM } from '@/lib/ai/llm-client'

export interface SceneOutline {
  sequence: number
  type: string // setup/conflict/climax/hook
  location: string
  characters: string[]
  event: string
  mood: string
  targetWords: number
}

export interface SceneGenContext {
  novelTitle: string
  chapterNum: number
  chapterTitle: string
  previousScenesText: string
}

export function splitIntoScenes(outline: any): SceneOutline[] {
  if (!outline?.scenes) return []

  return outline.scenes.map((s: any) => ({
    sequence: s.sequence,
    type: s.type,
    location: s.location,
    characters: s.characters || [],
    event: s.event,
    mood: s.mood,
    targetWords: s.targetWords || 500,
  }))
}

export function generateScenePrompt(scene: SceneOutline, ctx: SceneGenContext): string {
  let prompt = `请撰写《${ctx.novelTitle}》第${ctx.chapterNum}章${ctx.chapterTitle ? '《' + ctx.chapterTitle + '》' : ''}的【场景${scene.sequence}】正文。

场景信息：
- 地点：${scene.location}
- 出场人物：${scene.characters.join('、')}
- 核心事件：${scene.event}
- 情绪基调：${scene.mood}
- 场景类型：${scene.type}
- 目标字数：${scene.targetWords}字

`

  if (ctx.previousScenesText) {
    prompt += `【本章前文】
${ctx.previousScenesText}

请自然承接前文。`
  }

  prompt += `

直接写正文，不要标题或说明文字。`

  return prompt
}

export async function generateScene(
  scene: SceneOutline,
  ctx: SceneGenContext,
  systemPrompt: string,
  assembledMemory: string,
  abortSignal?: AbortSignal,
) {
  const userPrompt = `${assembledMemory}\n\n---\n\n${generateScenePrompt(scene, ctx)}`

  const result = await streamLLM(userPrompt, systemPrompt, {
    temperature: 0.8,
    maxTokens: scene.targetWords * 3,
    abortSignal,
  })

  return result
}
