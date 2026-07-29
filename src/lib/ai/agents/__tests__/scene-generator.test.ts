import { describe, it, expect, vi } from 'vitest'
import { splitIntoScenes, generateScenePrompt } from '@/lib/ai/agents/scene-generator'

describe('scene generator', () => {
  it('splits chapter outline into scenes', () => {
    const outline = {
      scenes: [
        { sequence: 1, type: 'setup', location: '练功房', characters: ['张三'], event: '修炼', mood: '平静', targetWords: 500 },
        { sequence: 2, type: 'conflict', location: '外院', characters: ['张三', '王五'], event: '挑衅', mood: '压抑', targetWords: 800 },
        { sequence: 3, type: 'climax', location: '广场', characters: ['张三', '王五'], event: '爆发', mood: '激烈', targetWords: 700 },
      ],
      targetWordCount: 2000,
    }

    const scenes = splitIntoScenes(outline)
    expect(scenes).toHaveLength(3)
    expect(scenes[0].targetWords).toBe(500)
    expect(scenes[1].location).toBe('外院')
  })

  it('builds scene prompt with context', () => {
    const scene = {
      sequence: 1,
      type: 'setup',
      location: '练功房',
      characters: ['张三'],
      event: '修炼',
      mood: '平静',
      targetWords: 500,
    }

    const prompt = generateScenePrompt(scene, {
      novelTitle: '剑破苍穹',
      chapterNum: 1,
      chapterTitle: '初入修仙',
      previousScenesText: '',
    })

    expect(prompt).toContain('练功房')
    expect(prompt).toContain('张三')
    expect(prompt).toContain('修炼')
    expect(prompt).toContain('500')
  })

  it('includes previous scene text in prompt', () => {
    const scene = {
      sequence: 2,
      type: 'conflict',
      location: '外院',
      characters: ['张三', '王五'],
      event: '挑衅',
      mood: '压抑',
      targetWords: 800,
    }

    const prompt = generateScenePrompt(scene, {
      novelTitle: '剑破苍穹',
      chapterNum: 1,
      chapterTitle: '初入修仙',
      previousScenesText: '张三在练功房修炼完毕。',
    })

    expect(prompt).toContain('张三在练功房修炼完毕')
  })
})
