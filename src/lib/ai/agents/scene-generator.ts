import { streamLLM, stripReasoning, generateLLM } from '@/lib/ai/llm-client'


/**
 * Post-process LLM output to extract pure fiction text.
 * Strips meta-text patterns that kimi-k2.6 leaks into output:
 * - Preamble: "用户要求撰写", "关键约束", "场景信息", etc.
 * - Mid-text: "让我构思", "让我写", "我需要承接", "具体细节"
 * - Trailing: "检查字数", "检查禁用词", "情绪检查", "钩子", "爽点结构"
 */
export function extractNovelText(text: string): string {
  if (!text || !text.trim()) return text

  const lines = text.split('\n')
  const result: string[] = []

  // Meta-text line patterns — if a line matches, it and surrounding analysis blocks are skipped
  const metaPatterns: RegExp[] = [
    /^(用户要求|用户说|用户提供|但用户|等等|我需要|让我|请撰写|关键约束|场景信息|场景内容|写作策略|前文回顾|前文记忆|前文状态|多视角处理|爽点结构|具体细节|构思|检查|字数|情绪检查|钩子|让我构思|让我写|我需要承接|所以场景|根据用户|让我重新梳理|林渊视角|陈炎视角|视角)/,
    /^[-\d]\s*(严格遵守|保持与前文|多用具体的|人物对话|章节结尾|全书叙述|不要使用|只输出|避免使用|每\d|章首必须|场景\d|目标字数|第一句话|绝对禁止|地点|出场人物|核心事件|情绪基调|场景类型)/,
    /^(-\s*)?(宛如|不禁|微微一笑|缓缓说道|嘴角|眼中闪过).*[:：].*(无|有)/,
    /^[\d]+\s*[.、）)]/,
    /^(情绪|基调|人物状态|状态)/,
  ]

  // Indicators that real fiction is starting
  const isFictionLine = (line: string): boolean => {
    const trimmed = line.trim()
    if (!trimmed) return false
    // Skip empty-ish lines
    if (trimmed.length < 2) return false
    // Check against meta patterns
    for (const p of metaPatterns) {
      if (p.test(trimmed)) return false
    }
    // Lines that are just "无" or "有" (from checklists)
    if (/^(无|有|符合要求)$/.test(trimmed)) return false
    // Lines starting with markdown markers
    if (/^[#*>`-]\s/.test(trimmed) && trimmed.length < 50) return false
    return true
  }

  // Find the first fiction line, collect from there
  let fictionStarted = false
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!fictionStarted) {
      if (isFictionLine(trimmed)) {
        fictionStarted = true
        result.push(line)
      }
      // Skip meta-text lines before fiction starts
    } else {
      // Fiction has started — but check for trailing meta-text blocks
      // If we hit a meta block after fiction, stop (trailing commentary)
      let isMeta = false
      for (const p of metaPatterns) {
        if (p.test(trimmed)) {
          isMeta = true
          break
        }
      }
      if (isMeta) {
        // Look ahead up to 10 lines to see if fiction resumes
        let fictionResumes = false
        let metaCount = 0
        for (let j = i + 1; j < Math.min(lines.length, i + 10); j++) {
          const nextTrimmed = lines[j].trim()
          if (!nextTrimmed) continue
          if (isFictionLine(nextTrimmed)) {
            fictionResumes = true
            break
          }
          metaCount++
        }
        if (!fictionResumes || metaCount >= 8) {
          // Trailing meta block — stop collecting
          break
        }
        // Mid-text meta block — skip it and continue
        continue
      }
      result.push(line)
    }
  }

  const cleaned = result.join('\n').trim()

  // If nothing survived (all meta-text), return original as fallback
  // to avoid empty content
  if (!cleaned) return text.trim()

  return cleaned
}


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
  let prompt = `[任务] 你正在写一部长篇网文。现在直接续写第${ctx.chapterNum}章${ctx.chapterTitle ? '《' + ctx.chapterTitle + '》' : ''}的场景${scene.sequence}。

[场景设定]
地点：${scene.location}
人物：${scene.characters.join('、')}
核心事件：${scene.event}
情绪基调：${scene.mood}
场景类型：${scene.type}
目标字数：${scene.targetWords}字

`

  if (ctx.previousScenesText) {
    prompt += `[本章前文]\n${ctx.previousScenesText}\n\n[要求] 自然承接前文，不要复述。\n\n`
  }

  prompt += `[要求]
直接输出小说正文。第一句话必须是小说叙事，不要任何前言、分析、构思或说明。
禁止输出思考过程、场景分析、写作策略、字数统计、禁用词检查。
你就是作者，直接写故事。`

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

    // Stream ended — strip reasoning then extract pure fiction
    const afterReasoning = stripReasoning(buffer)
    const cleaned = extractNovelText(afterReasoning)
    if (cleaned !== afterReasoning || cleaned !== buffer) {
      // Meta-text or reasoning was stripped — yield corrected full text
      yield { chunk: cleaned, done: true, replace: true }
    } else {
      yield { chunk: '', done: true }
    }
  } catch (e: any) {
    // If streaming fails mid-way, try to get whatever we have
    if (buffer) {
      const cleaned = extractNovelText(stripReasoning(buffer))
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
  const cleanText = extractNovelText(stripReasoning(fullText))

  return {
    text: cleanText,
  }
}
