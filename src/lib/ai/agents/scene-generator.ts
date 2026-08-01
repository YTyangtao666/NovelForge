import { streamLLM, stripReasoning, generateLLM } from '@/lib/ai/llm-client'

export interface SceneOutline {
  sequence: number
  type: string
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
    prompt += `【本章前文】\n${ctx.previousScenesText}\n\n请自然承接前文。`
  }

  prompt += `\n\n直接写正文，不要标题或说明文字。不要输出思考过程。不要使用Markdown格式。
绝对禁止在正文中复述本提示的内容，禁止出现"用户要求""我需要""关键信息""场景信息"等元描述词汇。第一句话必须直接是小说叙事。`

  return prompt
}

/**
 * Generate a scene with TRUE streaming — yields text chunks as they arrive.
 * The caller is responsible for collecting the full text.
 */
export async function* generateSceneStream(
  scene: SceneOutline,
  ctx: SceneGenContext,
  systemPrompt: string,
  assembledMemory: string,
  abortSignal?: AbortSignal,
): AsyncGenerator<{ chunk: string; done: boolean; replace?: boolean }> {
  const userPrompt = `${assembledMemory}\n\n---\n\n${generateScenePrompt(scene, ctx)}`

  const result = await streamLLM(userPrompt, systemPrompt, {
    temperature: 0.8,
    maxTokens: scene.targetWords * 3,
    abortSignal,
  })

  // Access the AI SDK's stream — Vercel AI SDK v4 exposes result.textStream
  const stream = (result as any).textStream || (result as any).fullStream
  if (!stream) {
    // Fallback: no streaming available, get full text
    const fullText = stripReasoning(await result.text)
    yield { chunk: fullText, done: true }
    return
  }

  let buffer = ''
  let reasoningDone = false   // kimi-k2.6 outputs reasoning before </think>
  let pendingText = ''        // text accumulated before we know if reasoning is done

  try {
    for await (const part of stream) {
      let textChunk = ''
      if (typeof part === 'string') {
        textChunk = part
      } else if (part?.type === 'text-delta' && part?.textDelta) {
        textChunk = part.textDelta
      } else if (part?.type === 'text' && part?.text) {
        textChunk = part.text
      }

      if (textChunk) {
        buffer += textChunk

        if (!reasoningDone) {
          const thinkEnd = buffer.indexOf('</think>')
          if (thinkEnd >= 0) {
            reasoningDone = true
            const afterThink = buffer.substring(thinkEnd + 8)
            if (afterThink.trim()) {
              yield { chunk: afterThink, done: false }
            }
          } else if (buffer.length > 5000) {
            // Safety valve: non-reasoning model with no </think> after 5K chars
            reasoningDone = true
            yield { chunk: buffer, done: false }
            buffer = ''
          }
          // Otherwise: keep buffering until </think> or 5K threshold
        } else {
          // Normal streaming after reasoning is done
          yield { chunk: textChunk, done: false }
        }
      }
    }

    // Stream ended — apply stripReasoning to buffer and yield the difference
    const cleaned = stripReasoning(buffer)
    if (cleaned !== buffer) {
      // Reasoning was stripped — yield a correction
      // The difference is complex, so we yield a special "replace" marker
      yield { chunk: cleaned, done: true, replace: true }
    } else {
      yield { chunk: '', done: true }
    }
  } catch (e: any) {
    // If streaming fails mid-way, try to get whatever we have
    if (buffer) {
      const cleaned = stripReasoning(buffer)
      yield { chunk: cleaned, done: true, replace: true }
    } else {
      throw e
    }
  }
}

// Legacy non-streaming version (kept for backward compat)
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

  const fullText = await result.text
  const cleanText = stripReasoning(fullText)

  return {
    text: cleanText,
  }
}
