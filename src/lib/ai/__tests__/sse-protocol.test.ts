import { describe, it, expect } from 'vitest'

/**
 * SSE event type — mirrors what the API (generate/route.ts) sends.
 * This is the contract between backend and frontend.
 */
interface SSEEvent {
  type: string
  [key: string]: any
}

/**
 * Process a single SSE event and return state updates.
 * This mirrors the logic that SHOULD be in workspace.tsx's handleGenerateContent.
 *
 * Current bug: workspace reads evt.sceneIdx/evt.totalScenes
 * but API sends evt.scene/evt.total → NaN/undefined.
 *
 * This function uses the CORRECT field names from the API.
 */
function processSSEEvent(
  evt: SSEEvent,
  state: {
    sceneTexts: Record<number, string>
    fullText: string
    progress: string
    sceneIdx: number
    sceneTotal: number
    done: boolean
    error: string | null
    wordCount: number | null
  }
): typeof state {
  const newState = { ...state }

  switch (evt.type) {
    case 'context_assembled':
      newState.progress = `上下文就绪，${evt.scenes}个场景准备生成…`
      newState.sceneTotal = evt.scenes
      break

    case 'scene_start':
      // API sends: { scene: N, total: M, location: string }
      newState.sceneIdx = evt.scene - 1  // 0-based for progress bar
      newState.sceneTotal = evt.total
      newState.progress = `场景 ${evt.scene}/${evt.total} 生成中…`
      break

    case 'scene_text':
      // API sends: { scene: N, text: chunk }
      newState.sceneTexts = { ...state.sceneTexts }
      newState.sceneTexts[evt.scene] = (newState.sceneTexts[evt.scene] || '') + (evt.text || '')
      newState.fullText = Object.keys(newState.sceneTexts)
        .sort((a, b) => Number(a) - Number(b))
        .map(k => newState.sceneTexts[Number(k)])
        .join('\n\n')
      break

    case 'scene_replace':
      // API sends: { scene: N, content: fullSceneText }
      newState.sceneTexts = { ...state.sceneTexts }
      newState.sceneTexts[evt.scene] = evt.content || ''
      newState.fullText = Object.keys(newState.sceneTexts)
        .sort((a, b) => Number(a) - Number(b))
        .map(k => newState.sceneTexts[Number(k)])
        .join('\n\n')
      break

    case 'scene_done':
      // API sends: { scene: N, wordCount: number }
      // Ensure separator between scenes
      if (!newState.fullText.endsWith('\n\n')) {
        newState.fullText += '\n\n'
      }
      break

    case 'chapter_done':
      // API sends: { wordCount: number }
      newState.done = true
      newState.wordCount = evt.wordCount
      newState.progress = '生成完成'
      break

    case 'error':
      newState.error = evt.message || '生成失败'
      newState.progress = `错误: ${newState.error}`
      break
  }

  return newState
}

/** Parse SSE line → event object */
function parseSSELine(line: string): SSEEvent | null {
  if (!line.startsWith('data: ')) return null
  try {
    return JSON.parse(line.slice(6))
  } catch {
    return null
  }
}

describe('SSE event protocol — API ↔ Frontend contract', () => {
  const initialState = {
    sceneTexts: {} as Record<number, string>,
    fullText: '',
    progress: '',
    sceneIdx: 0,
    sceneTotal: 0,
    done: false,
    error: null as string | null,
    wordCount: null as number | null,
  }

  it('parses context_assembled event with scene count', () => {
    const evt = parseSSELine('data: {"type":"context_assembled","tokenCount":5200,"scenes":3}')
    expect(evt).toBeTruthy()
    expect(evt!.scenes).toBe(3)

    const result = processSSEEvent(evt!, { ...initialState })
    expect(result.sceneTotal).toBe(3)
    expect(result.progress).toContain('3')
  })

  it('parses scene_start with CORRECT field names (scene, total)', () => {
    // API sends: { scene: 1, total: 3 }  — NOT sceneIdx/totalScenes
    const evt = parseSSELine('data: {"type":"scene_start","scene":1,"total":3,"location":"雪街"}')
    expect(evt).toBeTruthy()
    expect(evt!.scene).toBe(1)
    expect(evt!.total).toBe(3)

    const result = processSSEEvent(evt!, { ...initialState })
    expect(result.sceneIdx).toBe(0)   // 0-based
    expect(result.sceneTotal).toBe(3)
    expect(result.progress).toContain('1/3')
  })

  it('accumulates scene_text chunks per-scene', () => {
    let state = { ...initialState }

    // Scene 1, chunk 1
    state = processSSEEvent(
      { type: 'scene_text', scene: 1, text: '风雪像刀子' },
      state
    )
    // Scene 1, chunk 2
    state = processSSEEvent(
      { type: 'scene_text', scene: 1, text: '一样割在脸上。' },
      state
    )

    expect(state.sceneTexts[1]).toBe('风雪像刀子一样割在脸上。')
    expect(state.fullText).toBe('风雪像刀子一样割在脸上。')
  })

  it('separates multiple scenes with double newline', () => {
    let state = { ...initialState }

    state = processSSEEvent({ type: 'scene_text', scene: 1, text: '场景一内容' }, state)
    state = processSSEEvent({ type: 'scene_done', scene: 1, wordCount: 5 }, state)
    state = processSSEEvent({ type: 'scene_start', scene: 2, total: 3, location: '室内' }, state)
    state = processSSEEvent({ type: 'scene_text', scene: 2, text: '场景二内容' }, state)

    expect(state.fullText).toContain('场景一内容')
    expect(state.fullText).toContain('场景二内容')
    expect(state.fullText).toContain('\n\n')
  })

  it('handles scene_replace to fix reasoning leak', () => {
    let state = { ...initialState }

    // First, reasoning text leaks into scene 1
    state = processSSEEvent(
      { type: 'scene_text', scene: 1, text: '用户要求撰写...这是思考过程' },
      state
    )
    expect(state.fullText).toContain('思考过程')

    // Then scene_replace corrects it
    state = processSSEEvent(
      { type: 'scene_replace', scene: 1, content: '真正的正文内容' },
      state
    )

    expect(state.sceneTexts[1]).toBe('真正的正文内容')
    expect(state.fullText).not.toContain('思考过程')
    expect(state.fullText).toBe('真正的正文内容')
  })

  it('parses chapter_done with word count', () => {
    const evt = parseSSELine('data: {"type":"chapter_done","wordCount":8326}')
    const result = processSSEEvent(evt!, { ...initialState })
    expect(result.done).toBe(true)
    expect(result.wordCount).toBe(8326)
  })

  it('parses error event', () => {
    const evt = parseSSELine('data: {"type":"error","message":"LLM调用超时"}')
    const result = processSSEEvent(evt!, { ...initialState })
    expect(result.error).toBe('LLM调用超时')
    expect(result.progress).toContain('LLM调用超时')
  })
})
