import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: '未登录' }, { status: 401 })

  const { id } = await params
  const format = req.nextUrl.searchParams.get('format') || 'txt'

  const novel = await prisma.novel.findFirst({
    where: { id, userId: session.user.id },
    include: {
      chapters: {
        orderBy: { chapterNumber: 'asc' },
      },
    },
  })
  if (!novel) return NextResponse.json({ error: '小说不存在' }, { status: 404 })

  let content = ''
  let contentType = 'text/plain'
  let filename = `${novel.title}`

  if (format === 'json') {
    content = JSON.stringify({
      title: novel.title,
      genre: novel.genre,
      worldSetting: novel.worldSetting,
      mainPlot: novel.mainPlot,
      writingPov: novel.writingPov,
      chapters: novel.chapters.map(ch => ({
        number: ch.chapterNumber,
        title: ch.title,
        content: ch.content,
        wordCount: ch.wordCount,
        status: ch.status,
      })),
    }, null, 2)
    contentType = 'application/json'
    filename += '.json'
  } else if (format === 'md') {
    content = `# ${novel.title}\n\n> 题材: ${novel.genre} | 视角: ${novel.writingPov}\n\n---\n\n`
    for (const ch of novel.chapters) {
      if (!ch.content) continue
      content += `## 第${ch.chapterNumber}章 ${ch.title || ''}\n\n${ch.content}\n\n---\n\n`
    }
    contentType = 'text/markdown'
    filename += '.md'
  } else {
    // TXT format
    content = `${novel.title}\n${'='.repeat(40)}\n题材: ${novel.genre}\n\n`
    for (const ch of novel.chapters) {
      if (!ch.content) continue
      content += `\n第${ch.chapterNumber}章 ${ch.title || ''}\n${'-'.repeat(40)}\n\n${ch.content}\n\n`
    }
    contentType = 'text/plain'
    filename += '.txt'
  }

  return new Response(content, {
    headers: {
      'Content-Type': `${contentType}; charset=utf-8`,
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
    },
  })
}
