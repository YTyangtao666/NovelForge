import { createOpenAI } from '@ai-sdk/openai'
import { streamText, generateText } from 'ai'

export const rundaocloud = createOpenAI({
  baseURL: process.env.LLM_BASE_URL || 'https://chat.rundaocloud.com/v1',
  apiKey: process.env.LLM_API_KEY!,
})

export const llmModel = rundaocloud.chat(process.env.LLM_MODEL || 'public/kimi-k2.6')

function stripReasoning(text: string): string {
  let result = text
  result = result.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
  const thinkEnd = result.indexOf('</think>')
  if (thinkEnd >= 0) {
    result = result.substring(thinkEnd + 8).trim()
  }
  if (result.match(/^(用户|我需要|让我|分析|首先|好的|这是一个)/)) {
    const thinkEnd2 = result.lastIndexOf('</think>')
    if (thinkEnd2 >= 0) {
      result = result.substring(thinkEnd2 + 8).trim()
    }
  }
  result = result.replace(/^```(?:json|text)?\s*/i, '').replace(/\s*```\s*$/i, '').trim()
  return result
}

function extractJSON(text: string): string {
  let cleaned = text
  const thinkEnd = cleaned.indexOf('</think>')
  if (thinkEnd >= 0) {
    cleaned = cleaned.substring(thinkEnd + 8).trim()
  }
  cleaned = cleaned.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim()

  const objStart = cleaned.indexOf('{')
  const arrStart = cleaned.indexOf('[')
  let startIdx = -1
  let openChar = '{'
  let closeChar = '}'

  if (objStart >= 0 && arrStart >= 0) {
    if (objStart < arrStart) { startIdx = objStart }
    else { startIdx = arrStart; openChar = '['; closeChar = ']' }
  } else if (objStart >= 0) {
    startIdx = objStart
  } else if (arrStart >= 0) {
    startIdx = arrStart; openChar = '['; closeChar = ']'
  }

  if (startIdx < 0) return cleaned

  let depth = 0, inString = false, escaped = false
  for (let i = startIdx; i < cleaned.length; i++) {
    const char = cleaned[i]
    if (escaped) { escaped = false; continue }
    if (char === '\\') { escaped = true; continue }
    if (char === '"') { inString = !inString; continue }
    if (inString) continue
    if (char === openChar) depth++
    else if (char === closeChar) {
      depth--
      if (depth === 0) return cleaned.substring(startIdx, i + 1)
    }
  }

  // Truncated JSON — attempt to repair
  return repairTruncatedJSON(cleaned.substring(startIdx), openChar, closeChar)
}

/**
 * Attempt to repair truncated JSON by closing open strings, arrays, and objects.
 */
function repairTruncatedJSON(text: string, openChar: string, closeChar: string): string {
  let result = text.trim()

  // Remove trailing comma if present
  result = result.replace(/,\s*$/, '')

  // Check if we're inside a string (unterminated)
  let inString = false
  let escaped = false
  let depth = 0

  for (let i = 0; i < result.length; i++) {
    const char = result[i]
    if (escaped) { escaped = false; continue }
    if (char === '\\') { escaped = true; continue }
    if (char === '"') { inString = !inString; continue }
    if (inString) continue
    if (char === openChar) depth++
    else if (char === closeChar) depth--
  }

  // If still inside a string, close it
  if (inString) {
    result += '"'
  }

  // Remove trailing comma again after closing string
  result = result.replace(/,\s*$/, '')

  // Close all open brackets/braces
  // Re-count depth after repairs
  depth = 0
  inString = false
  escaped = false
  for (let i = 0; i < result.length; i++) {
    const char = result[i]
    if (escaped) { escaped = false; continue }
    if (char === '\\') { escaped = true; continue }
    if (char === '"') { inString = !inString; continue }
    if (inString) continue
    if (char === '{' || char === '[') depth++
    else if (char === '}' || char === ']') depth--
  }

  // Close remaining open structures
  // Walk backwards to determine what to close
  const closers: string[] = []
  const openers: string[] = []
  inString = false
  escaped = false
  for (let i = 0; i < result.length; i++) {
    const char = result[i]
    if (escaped) { escaped = false; continue }
    if (char === '\\') { escaped = true; continue }
    if (char === '"') { inString = !inString; continue }
    if (inString) continue
    if (char === '{') openers.push('}')
    else if (char === '[') openers.push(']')
    else if ((char === '}' || char === ']') && openers.length > 0) {
      openers.pop()
    }
  }

  // Append missing closers in reverse order
  while (openers.length > 0) {
    result += openers.pop()
  }

  console.log('[LLM] repaired truncated JSON, added closers')
  return result
}

export async function streamLLM(prompt: string, systemPrompt?: string, options?: {
  temperature?: number
  maxTokens?: number
  abortSignal?: AbortSignal
}) {
  const result = await streamText({
    model: llmModel,
    system: systemPrompt,
    prompt,
    temperature: options?.temperature ?? 0.8,
    maxOutputTokens: options?.maxTokens ?? 4096,
    abortSignal: options?.abortSignal,
  })
  return result
}

export async function generateLLM(prompt: string, systemPrompt?: string, options?: {
  temperature?: number
  maxTokens?: number
}) {
  try {
    const result = await generateText({
      model: llmModel,
      system: systemPrompt,
      prompt,
      temperature: options?.temperature ?? 0.8,
      maxOutputTokens: options?.maxTokens ?? 4096,
    })
    return stripReasoning(result.text)
  } catch (e: any) {
    console.error('[LLM] generateLLM error:', e?.message)
    throw e
  }
}

export async function generateJSONLLM<T>(prompt: string, systemPrompt?: string, options?: {
  temperature?: number
  maxTokens?: number
}): Promise<T> {
  const sysMsg = systemPrompt ||
    '你是JSON生成器。直接输出有效JSON，禁止省略号(...)，禁止思考过程(<think>)，禁止markdown标记。所有字段必须填充完整真实内容。内容要精简，避免过长的描述。'

  // Use higher token limit to prevent truncation
  const maxTokens = options?.maxTokens ?? 16384

  try {
    const result = await generateText({
      model: llmModel,
      system: sysMsg,
      prompt,
      temperature: options?.temperature ?? 0.5,
      maxOutputTokens: maxTokens,
    })

    console.log('[LLM] raw response:', result.text.length, 'chars, finishReason:', result.finishReason)

    const cleaned = extractJSON(result.text)

    // If finishReason is 'length' (truncated), warn
    if (result.finishReason === 'length') {
      console.warn('[LLM] response was truncated (finishReason=length), attempting repair')
    }

    return JSON.parse(cleaned) as T
  } catch (e: any) {
    console.error('[LLM] JSON generation error:', e?.message)
    throw new Error(`LLM JSON生成失败: ${e?.message || String(e)}`)
  }
}

export { stripReasoning }
