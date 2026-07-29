import { generateJSONLLM } from '@/lib/ai/llm-client'
import { analyzeText } from './anti-ai-agent'
import type { ReviewReport } from '@/lib/types'

export interface ReviewInput {
  chapterBrief: string
  recentMemory: string
  characterStates: string
}

export async function reviewChapter(chapterContent: string, input: ReviewInput): Promise<ReviewReport> {
  const prompt = `你是一位资深网文编辑，负责审查章节质量。请从以下5个维度检测。

【待审查内容】
${chapterContent.slice(0, 5000)}

【章纲】
${input.chapterBrief.slice(0, 1000)}

【前文记忆】
${input.recentMemory.slice(0, 1000)}

【角色状态】
${input.characterStates.slice(0, 500)}

审查维度: 剧情一致性/叙事质量/人物刻画/文风一致性/爽感检查

请以JSON格式返回:
{
  "overallScore": 0-100,
  "passed": true/false,
  "dimensions": {
    "consistency": {"score": 0-100, "issues": []},
    "narrative": {"score": 0-100, "issues": []},
    "character": {"score": 0-100, "issues": []},
    "style": {"score": 0-100, "issues": []},
    "shuanggan": {"score": 0-100, "issues": []}
  },
  "criticalIssues": [
    {"severity": "HIGH/MEDIUM/LOW", "category": "", "location": "", "description": "", "suggestion": ""}
  ],
  "strengths": [],
  "rewriteInstructions": ""
}`

  const result = await generateJSONLLM<ReviewReport>(prompt, undefined, {
    temperature: 0.3,
    maxTokens: 4000,
  })

  // Merge with local AI taste analysis
  const aiReport = analyzeText(chapterContent)
  if (aiReport.detectedIssues.length > 0) {
    result.criticalIssues = [
      ...(result.criticalIssues || []),
      ...aiReport.detectedIssues.slice(0, 5).map(d => ({
        severity: 'MEDIUM' as const,
        category: 'AI味',
        location: d.location,
        description: d.pattern,
        suggestion: d.suggestion,
      })),
    ]
  }

  return result
}
