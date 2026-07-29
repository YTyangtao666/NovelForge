// AI Taste Detection — 6 Gates

const AI_PHRASES: { phrase: string; replacement: string }[] = [
  { phrase: '宛如', replacement: '好像/像是' },
  { phrase: '犹如', replacement: '好像/仿佛' },
  { phrase: '不禁', replacement: '忍不住' },
  { phrase: '不由自主', replacement: '忍不住/下意识' },
  { phrase: '若有所思', replacement: '想了想' },
  { phrase: '意味深长', replacement: '（具体描写）' },
  { phrase: '微微一笑', replacement: '笑了笑' },
  { phrase: '缓缓说道', replacement: '说' },
  { phrase: '淡淡地说道', replacement: '说' },
  { phrase: '淡淡的说', replacement: '说' },
  { phrase: '沉声道', replacement: '低声说' },
  { phrase: '瞳孔微缩', replacement: '一愣' },
  { phrase: '嘴角微微上扬', replacement: '笑了' },
  { phrase: '嘴角勾起一抹弧度', replacement: '笑了' },
  { phrase: '眸中闪过', replacement: '眼里露出' },
  { phrase: '眼中闪过一丝', replacement: '（具体动作）' },
  { phrase: '心中暗道', replacement: '（直接写想法）' },
  { phrase: '一道身影', replacement: '（具体人物）' },
  { phrase: '在这一刻', replacement: '（删除）' },
  { phrase: '空气中弥漫着', replacement: '（具体感官）' },
  { phrase: '时间仿佛静止', replacement: '（删除）' },
  { phrase: '竟然', replacement: '（改写）' },
  { phrase: '居然', replacement: '（改写）' },
  { phrase: '不得不说', replacement: '（删除）' },
  { phrase: '与此同时', replacement: '这时' },
  { phrase: '正因如此', replacement: '所以' },
  { phrase: '尽管如此', replacement: '不过' },
  { phrase: '毫无疑问', replacement: '（删除）' },
  { phrase: '毫不犹豫', replacement: '直接' },
  { phrase: '缓缓', replacement: '（删除或具体化）' },
  { phrase: '徐徐', replacement: '慢慢' },
  { phrase: '悄然', replacement: '悄悄' },
  { phrase: '旋即', replacement: '接着' },
  { phrase: '说时迟那时快', replacement: '（删除）' },
]

export function countAIPhrases(text: string): { count: number; phrases: { phrase: string; position: number }[] } {
  const found: { phrase: string; position: number }[] = []

  for (const { phrase } of AI_PHRASES) {
    let idx = text.indexOf(phrase)
    while (idx !== -1) {
      found.push({ phrase, position: idx })
      idx = text.indexOf(phrase, idx + phrase.length)
    }
  }

  return { count: found.length, phrases: found }
}

export function checkAISta(text: string): { passed: boolean; issues: string[] } {
  const issues: string[] = []
  const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 10)

  if (paragraphs.length < 2) return { passed: true, issues: [] }

  const lengths = paragraphs.map(p => p.trim().length)
  const avg = lengths.reduce((a, b) => a + b, 0) / lengths.length
  const variance = lengths.reduce((sum, l) => sum + Math.pow(l - avg, 2), 0) / lengths.length
  const stdev = Math.sqrt(variance)
  const cv = avg > 0 ? stdev / avg : 0

  if (cv < 0.2 && paragraphs.length >= 3) {
    issues.push('段落长度过于均匀，缺乏节奏变化')
  }

  let consecNameStart = 0
  for (const p of paragraphs) {
    const firstChar = p.trim()[0]
    if (firstChar && /[\u4e00-\u9fa5]/.test(firstChar)) {
      consecNameStart++
    } else {
      consecNameStart = 0
    }
    if (consecNameStart >= 3) {
      issues.push('连续3段以人名/中文开头，缺乏变化')
      break
    }
  }

  return { passed: issues.length === 0, issues }
}

export function checkDialogue(text: string): { passed: boolean; issues: string[] } {
  const issues: string[] = []
  const dialoguePattern = /[""]([^""]+)[""]([\u4e00-\u9fa5]*)/g
  const matches = [...text.matchAll(dialoguePattern)]

  if (matches.length < 2) return { passed: true, issues: [] }

  const attributions = matches.map(m => m[2]).filter(a => a.length > 0)
  if (attributions.length === matches.length && matches.length >= 3) {
    const allHave说or道 = attributions.every(a => a.includes('说') || a.includes('道') || a.includes('问'))
    if (allHave说or道) {
      issues.push('每句对话都有"说/道"提示语，过于书面化')
    }
  }

  return { passed: issues.length === 0, issues }
}

export interface AITasteReport {
  aiTasteScore: number
  passed: boolean
  gates: {
    gate1_cliche: { passed: boolean; count: number; issues: string[] }
    gate2_structure: { passed: boolean; issues: string[] }
    gate3_emotion: { passed: boolean; issues: string[] }
    gate4_dialogue: { passed: boolean; issues: string[] }
    gate5_description: { passed: boolean; issues: string[] }
    gate6_style: { passed: boolean; issues: string[] }
  }
  detectedIssues: { gate: number; pattern: string; location: string; suggestion: string }[]
  summary: string
}

export function analyzeText(text: string): AITasteReport {
  const detectedIssues: { gate: number; pattern: string; location: string; suggestion: string }[] = []

  // Gate 1: AI phrase count — score by density AND count
  const phraseResult = countAIPhrases(text)
  for (const p of phraseResult.phrases) {
    const rule = AI_PHRASES.find(r => r.phrase === p.phrase)
    detectedIssues.push({
      gate: 1,
      pattern: p.phrase,
      location: `位置${p.position}`,
      suggestion: rule ? `改为"${rule.replacement}"` : '改写',
    })
  }

  // Density: phrases per 100 chars — high density = high AI taste
  const phrasesPer100 = text.length > 0 ? (phraseResult.count / text.length) * 100 : 0
  // Score: each phrase adds 10, density above 3/100 adds bonus
  let phraseScore = phraseResult.count * 10
  if (phrasesPer100 > 3) phraseScore += 20
  if (phrasesPer100 > 5) phraseScore += 15
  const gate1Passed = phraseScore < 30

  // Gate 2: Structure
  const structResult = checkAISta(text)
  for (const issue of structResult.issues) {
    detectedIssues.push({ gate: 2, pattern: issue, location: '全文', suggestion: '增加段落长短变化' })
  }

  // Gate 3: Emotion
  const emotionPatterns = ['感到悲伤', '感到愤怒', '感到恐惧', '感到高兴', '十分感动', '内心深处']
  const emotionFound = emotionPatterns.filter(p => text.includes(p))
  for (const e of emotionFound) {
    detectedIssues.push({ gate: 3, pattern: e, location: '全文', suggestion: '用动作和细节展示情绪' })
  }

  // Gate 4: Dialogue
  const dialogueResult = checkDialogue(text)
  for (const issue of dialogueResult.issues) {
    detectedIssues.push({ gate: 4, pattern: issue, location: '对话', suggestion: '减少提示语' })
  }

  // Gate 5: Empty descriptions
  const emptyAdj = ['美丽的', '强大的', '神秘的', '伟大的', '震撼的', '无与伦比的']
  const emptyFound = emptyAdj.filter(a => text.includes(a))
  for (const a of emptyFound) {
    detectedIssues.push({ gate: 5, pattern: a, location: '全文', suggestion: '用具体细节代替' })
  }

  // Gate 6: Style
  const gate6Passed = true

  const aiTasteScore = Math.min(100, phraseScore +
    (!structResult.passed ? 15 : 0) +
    (emotionFound.length * 15) +
    (!dialogueResult.passed ? 15 : 0) +
    (emptyFound.length * 10))
  const passed = aiTasteScore < 30

  return {
    aiTasteScore,
    passed,
    gates: {
      gate1_cliche: { passed: gate1Passed, count: phraseResult.count, issues: detectedIssues.filter(d => d.gate === 1).map(d => d.pattern) },
      gate2_structure: { passed: structResult.passed, issues: structResult.issues },
      gate3_emotion: { passed: emotionFound.length === 0, issues: emotionFound },
      gate4_dialogue: { passed: dialogueResult.passed, issues: dialogueResult.issues },
      gate5_description: { passed: emptyFound.length === 0, issues: emptyFound },
      gate6_style: { passed: gate6Passed, issues: [] },
    },
    detectedIssues,
    summary: `检测到${detectedIssues.length}处问题，AI味指数${aiTasteScore}`,
  }
}
