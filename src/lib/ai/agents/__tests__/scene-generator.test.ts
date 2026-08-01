import { describe, it, expect, vi } from 'vitest'
import { splitIntoScenes, generateScenePrompt, generateSceneStream } from '@/lib/ai/agents/scene-generator'

// Mock the LLM client
vi.mock('@/lib/ai/llm-client', () => ({
  streamLLM: vi.fn(),
  stripReasoning: vi.fn((text: string) => {
    // Simulate the real stripReasoning behavior
    let result = text
    result = result.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
    const thinkEnd = result.indexOf('</think>')
    if (thinkEnd >= 0) {
      result = result.substring(thinkEnd + 8).trim()
    }
    return result
  }),
  generateLLM: vi.fn(),
}))

import { streamLLM } from '@/lib/ai/llm-client'

/**
 * Helper: create a mock ReadableStream from an array of text chunks.
 * Simulates what the Vercel AI SDK's textStream yields.
 */
function makeMockStream(chunks: string[]) {
  return {
    async *[Symbol.asyncIterator]() {
      for (const chunk of chunks) {
        yield chunk
      }
    },
  }
}

/**
 * Helper: create a mock streamLLM result that exposes textStream
 */
function makeMockResult(chunks: string[]) {
  return {
    textStream: makeMockStream(chunks),
    get text() {
      return Promise.resolve(chunks.join(''))
    },
  }
}

describe('generateSceneStream — reasoning filter', () => {
  it('does NOT leak kimi reasoning text before </think>', async () => {
    // kimi-k2.6 pattern: reasoning text arrives WITHOUT opening <think> tag,
    // followed by </think>, then the actual content
    const reasoningText = '用户要求撰写第1章的场景1。让我分析一下场景设定：地点是雪街，人物是林渊。我需要写一个压抑到爆发的开场。'
    const actualContent = '风雪像刀子一样割在脸上。林渊的后背重重撞在石狮基座上。'
    
    // Simulate chunked streaming: reasoning arrives in small chunks, then </think>, then content
    const chunks = [
      reasoningText.substring(0, 30),
      reasoningText.substring(30, 60),
      reasoningText.substring(60),
      '</think>',
      actualContent.substring(0, 10),
      actualContent.substring(10),
    ]

    vi.mocked(streamLLM).mockResolvedValueOnce(makeMockResult(chunks) as any)

    const scene = {
      sequence: 1, type: 'setup', location: '雪街',
      characters: ['林渊'], event: '觉醒', mood: '压抑',
      targetWords: 600,
    }
    const ctx = { novelTitle: '测试', chapterNum: 1, chapterTitle: '第1章', previousScenesText: '' }

    const yieldedChunks: string[] = []
    for await (const { chunk, done } of generateSceneStream(scene, ctx, '', '')) {
      if (chunk) yieldedChunks.push(chunk)
    }

    const fullOutput = yieldedChunks.join('')

    // The reasoning text MUST NOT appear in the output
    expect(fullOutput).not.toContain('用户要求撰写')
    expect(fullOutput).not.toContain('让我分析')
    expect(fullOutput).not.toContain('我需要写一个')

    // The actual content SHOULD appear
    expect(fullOutput).toContain('风雪像刀子一样割在脸上')
  })

  it('does NOT flush reasoning when buffer > 200 chars but no </think> yet', async () => {
    // This is the core bug: old code flushed at 200 chars if it didn't match reasoning prefixes.
    // Create reasoning text that is > 200 chars, does NOT start with known prefixes,
    // and does NOT contain </think> early.
    const longReasoning = '风雪交加的夜晚，一个少年蜷缩在墙角。这是场景的开场画面。'.repeat(10) // ~400 chars
    const actualContent = '真正的正文内容开始 here。'

    const chunks = [
      longReasoning.substring(0, 200),
      longReasoning.substring(200),
      '</think>',
      actualContent,
    ]

    vi.mocked(streamLLM).mockResolvedValueOnce(makeMockResult(chunks) as any)

    const scene = {
      sequence: 1, type: 'setup', location: 'test',
      characters: ['test'], event: 'test', mood: 'test',
      targetWords: 600,
    }
    const ctx = { novelTitle: 't', chapterNum: 1, chapterTitle: '', previousScenesText: '' }

    const yieldedChunks: string[] = []
    for await (const { chunk } of generateSceneStream(scene, ctx, '', '')) {
      if (chunk) yieldedChunks.push(chunk)
    }

    const fullOutput = yieldedChunks.join('')

    // The reasoning (which is >200 chars and doesn't start with known prefixes) must NOT leak
    expect(fullOutput).not.toContain('风雪交加的夜晚')
    expect(fullOutput).not.toContain('这是场景的开场画面')
    // Real content should appear
    expect(fullOutput).toContain('真正的正文内容开始')
  })

  it('flushes content for non-reasoning models after safety threshold', async () => {
    // A non-reasoning model sends content directly without </think>
    // After 5000 chars without </think>, should flush as real content
    const directContent = 'A'.repeat(5500) // >5000 threshold, no </think>

    vi.mocked(streamLLM).mockResolvedValueOnce(makeMockResult([directContent]) as any)

    const scene = {
      sequence: 1, type: 'setup', location: 'test',
      characters: ['t'], event: 't', mood: 't',
      targetWords: 5000,
    }
    const ctx = { novelTitle: 't', chapterNum: 1, chapterTitle: '', previousScenesText: '' }

    const yieldedChunks: string[] = []
    for await (const { chunk } of generateSceneStream(scene, ctx, '', '')) {
      if (chunk) yieldedChunks.push(chunk)
    }

    const fullOutput = yieldedChunks.join('')
    // Content should be flushed (non-reasoning model)
    expect(fullOutput.length).toBeGreaterThan(0)
  })
})
