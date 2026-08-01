import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth/config'
import { getNovelById } from '@/lib/services/novel-service'
import { prisma } from '@/lib/db/prisma'
import { ChapterWorkspace } from './workspace'

export default async function EditorPage({
  params,
}: {
  params: Promise<{ id: string; num: string }>
}) {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const { id, num } = await params
  const novel = await getNovelById(id, session.user.id)
  if (!novel) redirect('/novels')

  const chapterNum = parseInt(num)
  const chapter = await prisma.chapter.findUnique({
    where: { novelId_chapterNumber: { novelId: id, chapterNumber: chapterNum } },
  })

  const allChapters = await prisma.chapter.findMany({
    where: { novelId: id },
    orderBy: { chapterNumber: 'asc' },
    select: { chapterNumber: true, title: true, status: true, wordCount: true, outline: true },
  })

  return (
    <ChapterWorkspace
      novel={JSON.parse(JSON.stringify(novel))}
      chapter={chapter ? JSON.parse(JSON.stringify(chapter)) : null}
      chapterNum={chapterNum}
      allChapters={JSON.parse(JSON.stringify(allChapters))}
    />
  )
}
