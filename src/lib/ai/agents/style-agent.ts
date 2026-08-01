import { generateJSONLLM, generateLLM } from '@/lib/ai/llm-client'

export interface StyleFingerprint {
  sentenceLength: '短句为主' | '长短交替' | '长句为主'
  vocabulary: string[]
  rhetoric: string[]
  tone: string
  pacing: string
  dialogueStyle: string
  descriptionStyle: string
  narrativeVoice: string
  keywords: string[]
}

export interface AnalyzeStyleInput {
  name: string
  samples: string[]
}

export async function analyzeStyle(input: AnalyzeStyleInput): Promise<{
  fingerprint: StyleFingerprint
  instruction: string
}> {
  const combinedSamples = input.samples.join('\n\n---\n\n').slice(0, 8000)
  
  const prompt = `你是一位专业的文学风格分析师。请分析以下文段的写作风格特征，提取文风指纹。

【文段样本】
${combinedSamples}

请以JSON格式输出文风分析结果：
{
  "fingerprint": {
    "sentenceLength": "短句为主/长短交替/长句为主",
    "vocabulary": ["高频特色词汇1", "词汇2", "..."],
    "rhetoric": ["修辞手法1", "手法2"],
    "tone": "整体语调（如冷峻/热烈/幽默/沉郁）",
    "pacing": "节奏特征（如快节奏推进/慢镜头细描）",
    "dialogueStyle": "对话特点",
    "descriptionStyle": "描写特点",
    "narrativeVoice": "叙事声音（如全知/限知/第一人称）",
    "keywords": ["最能代表此风格的3-5个关键词"]
  },
  "instruction": "一段200字以内的写作风格指令，告诉AI写手如何模仿这种风格。包含具体的句式建议、用词倾向、节奏控制方法。"
}

不要输出思考过程，直接输出JSON。`

  const result = await generateJSONLLM<{ fingerprint: StyleFingerprint; instruction: string }>(prompt, undefined, {
    temperature: 0.4,
    maxTokens: 2000,
  })

  return result
}

// Apply style to scene generation prompt
export function applyStylePrompt(
  basePrompt: string,
  styleInstruction?: string | null,
): string {
  if (!styleInstruction) return basePrompt
  
  return `${basePrompt}

【文风要求】
请严格模仿以下文风特征进行写作：
${styleInstruction}

记住：文风模仿不是抄袭内容，而是学习句式节奏、用词习惯和描写方式。`
}
