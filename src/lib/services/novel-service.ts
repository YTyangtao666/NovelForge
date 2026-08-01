import { prisma } from '@/lib/db/prisma'

export interface CreateNovelInput {
  title: string
  genre?: string
  worldSetting?: any
  mainPlot?: any
  targetChapters?: number
  targetWords?: number
  writingPov?: string
}

export interface UpdateNovelInput {
  title?: string
  genre?: string
  status?: string
  currentChapter?: number
  targetChapters?: number
  targetWords?: number
  writingPov?: string
  worldSetting?: any
  mainPlot?: any
  styleProfileId?: string | null
}

export async function createNovel(userId: string, input: CreateNovelInput) {
  if (!input.title || input.title.trim().length === 0) {
    throw new Error('标题不能为空')
  }

  return prisma.novel.create({
    data: {
      userId,
      title: input.title.trim(),
      genre: input.genre || '玄幻',
      worldSetting: input.worldSetting || {},
      mainPlot: input.mainPlot || {},
      targetChapters: input.targetChapters ?? 30,
      targetWords: input.targetWords ?? 3000,
      writingPov: input.writingPov || '第三人称限知',
    },
  })
}

export async function getNovelsByUser(userId: string) {
  return prisma.novel.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
  })
}

export async function getNovelById(id: string, userId: string) {
  return prisma.novel.findFirst({
    where: { id, userId },
  })
}

export async function updateNovel(id: string, userId: string, input: UpdateNovelInput) {
  const novel = await getNovelById(id, userId)
  if (!novel) throw new Error('小说不存在')

  return prisma.novel.update({
    where: { id },
    data: input,
  })
}

export async function deleteNovel(id: string, userId: string) {
  const novel = await getNovelById(id, userId)
  if (!novel) throw new Error('小说不存在')

  return prisma.novel.delete({ where: { id } })
}
