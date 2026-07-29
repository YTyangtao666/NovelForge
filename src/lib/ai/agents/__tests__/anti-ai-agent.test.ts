import { describe, it, expect } from 'vitest'
import { countAIPhrases, checkAISta, checkDialogue, analyzeText } from '@/lib/ai/agents/anti-ai-agent'

describe('anti-AI agent', () => {
  it('counts AI cliché phrases', () => {
    const text = '宛如一道闪电划过天际。不禁让人感叹。微微一笑。缓缓说道。'
    const result = countAIPhrases(text)
    expect(result.count).toBeGreaterThanOrEqual(4)
    expect(result.phrases.some(p => p.phrase === '宛如')).toBe(true)
    expect(result.phrases.some(p => p.phrase === '不禁')).toBe(true)
    expect(result.phrases.some(p => p.phrase === '微微一笑')).toBe(true)
    expect(result.phrases.some(p => p.phrase === '缓缓说道')).toBe(true)
  })

  it('returns zero for clean text', () => {
    const text = '他拿起剑，走出门。风很大。'
    const result = countAIPhrases(text)
    expect(result.count).toBe(0)
  })

  it('detects uniform paragraph lengths', () => {
    // Three paragraphs of very similar length
    const text = '这是一段长度差不多的文字内容。\n\n这是一段长度差不多的文字内容。\n\n这是一段长度差不多的文字内容。'
    const result = checkAISta(text)
    expect(result.passed).toBe(false)
    expect(result.issues[0]).toContain('段落')
  })

  it('passes varied paragraph lengths', () => {
    const text = '短。\n\n这是一段稍长一些的文字，有更多的描写和细节。\n\n中等长度。\n\n突然！\n\n最后一段比较长，用来收束整个场景。张三深吸一口气，转身离去，留下身后一片寂静。'
    const result = checkAISta(text)
    expect(result.passed).toBe(true)
  })

  it('detects dialogue without speaker variety (all have 说/道)', () => {
    const text = '"你好。"他说。\n\n"最近怎样？"他道。\n\n"还行。"他说。'
    const result = checkDialogue(text)
    // Should detect uniform dialogue attribution
    expect(result.passed).toBe(false)
  })

  it('passes clean dialogue', () => {
    const text = '"你好。"\n\n张三点了点头。\n\n"最近怎样？"\n\n林墨没有回答。'
    const result = checkDialogue(text)
    expect(result.passed).toBe(true)
  })

  it('analyzes full text and returns score', () => {
    const text = '宛如一道闪电。不禁微微一笑。缓缓说道，嘴角微微上扬。'
    const result = analyzeText(text)
    expect(result.aiTasteScore).toBeGreaterThan(30)
    expect(result.passed).toBe(false)
    expect(result.gates).toBeDefined()
    expect(result.detectedIssues.length).toBeGreaterThan(0)
  })

  it('analyzes clean text and passes', () => {
    const text = '他猛地推开大门，冷风灌进来。桌上放着一封信，墨迹还没干透。'
    const result = analyzeText(text)
    expect(result.aiTasteScore).toBeLessThan(30)
    expect(result.passed).toBe(true)
  })
})
