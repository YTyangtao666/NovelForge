import { createOpenAI } from '@ai-sdk/openai'
import { streamText, generateText, generateObject } from 'ai'

export const rundaocloud = createOpenAI({
  baseURL: process.env.LLM_BASE_URL || 'https://chat.rundaocloud.com/v1',
  apiKey: process.env.LLM_API_KEY!,
})

export const llmModel = rundaocloud(process.env.LLM_MODEL || 'public/kimi-k2.6')

// Streaming text generation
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
    maxTokens: options?.maxTokens ?? 4096,
    abortSignal: options?.abortSignal,
  })
  return result
}

// Non-streaming text generation
export async function generateLLM(prompt: string, systemPrompt?: string, options?: {
  temperature?: number
  maxTokens?: number
}) {
  const result = await generateText({
    model: llmModel,
    system: systemPrompt,
    prompt,
    temperature: options?.temperature ?? 0.8,
    maxTokens: options?.maxTokens ?? 4096,
  })
  return result.text
}

// JSON object generation (with retry for reasoning models)
export async function generateJSONLLM<T>(prompt: string, systemPrompt?: string, options?: {
  temperature?: number
  maxTokens?: number
}): Promise<T> {
  const result = await generateText({
    model: llmModel,
    system: systemPrompt || '请严格以JSON格式输出，不要输出任何其他文字。',
    prompt,
    temperature: options?.temperature ?? 0.5,
    maxTokens: options?.maxTokens ?? 4096,
  })
  
  // kimi-k2.6 may wrap JSON in markdown fences
  let text = result.text.trim()
  text = text.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim()
  
  return JSON.parse(text) as T
}
