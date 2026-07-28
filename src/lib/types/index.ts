// Shared types (前后端通用)

export interface NovelBrief {
  premise: string
  theme: string
  tone: string
  genre: string
  estimatedLength: string
  targetAudience: string
  inspirations: string[]
  referenceWorks: string[]
}

export interface CharacterCard {
  id: string
  novelId: string
  name: string
  aliases: string[]
  role: string // protagonist/antagonist/supporting/minor
  baseProfile: {
    appearance: string
    personality: string
    mbti?: string
    speechPattern: string
    catchphrase?: string
    background: string
    motivation: string
    flaw: string
    arc: {
      type: string // GROWTH/REDEMPTION/FALL/TRANSFORMATION/FLAT
      start: string
      mid: string
      end: string
      currentStage: string // START/MID/END
    }
    forbiddenActions: string[]
    voiceReference?: string
  }
  currentState: {
    snapshotChapter: number
    location: string
    emotionalState: string
    physicalCondition: string
    knowledgeState: string[]
    currentGoal: string
    activeConflicts: string[]
    inventory: string[]
  }
  growthTimeline: { chapter: number; event: string; emotion: string }[]
  relationshipHistory: {
    target: string
    changes: { chapter: number; change: string }[]
  }[]
  writingConstraints: {
    mustNotDo: string[]
    mustDo: string[]
  }
}

export interface ChapterOutline {
  chapterNumber: number
  title: string
  scenes: SceneOutline[]
  chapterGoal: string
  foreshadowing: {
    plant: string[]
    callback: string[]
  }
  endHook: string
  shuangDian: string
  pacing: string // fast/medium/slow
  targetWordCount: number
}

export interface SceneOutline {
  sequence: number
  type: string // setup/conflict/climax/hook
  location: string
  characters: string[]
  event: string
  mood: string
  targetWords: number
}

export interface ForeshadowingData {
  id: string
  novelId: string
  title: string
  description: string
  plantedChapter: number
  plantedDetail: string
  expectedCallback: string
  status: string // draft/planted/progressing/resolved/alert/abandoned
  priority: string
  progressLog: { chapter: number; action: string; note: string }[]
  linkedCharacters: string[]
  linkedMemories: string[]
}

export interface StyleFingerprint {
  sentenceTraits: {
    avgLength: number
    lengthVariation: string
    structurePreference: string
    rhythmPattern: string
    specialSyntax: string[]
  }
  vocabularyTraits: {
    richness: string
    register: string
    preferredWords: string[]
    avoidedWords: string[]
    metaphorType: string
  }
  narrativeTraits: {
    pov: string
    tense: string
    descriptionRatio: string
    dialogueStyle: string
    pacing: string
    showVsTell: string
  }
  toneTraits: {
    overallTone: string
    darkness: number
    warmth: number
  }
  signatureTechniques: string[]
  representativeSamples: string[]
  instruction: string
}

export interface ReviewReport {
  overallScore: number
  passed: boolean
  dimensions: {
    consistency: { score: number; issues: string[] }
    narrative: { score: number; issues: string[] }
    character: { score: number; issues: string[] }
    style: { score: number; issues: string[] }
    shuanggan: { score: number; issues: string[] }
  }
  criticalIssues: {
    severity: string // HIGH/MEDIUM/LOW
    category: string
    location: string
    description: string
    suggestion: string
  }[]
  strengths: string[]
  rewriteInstructions: string
}
