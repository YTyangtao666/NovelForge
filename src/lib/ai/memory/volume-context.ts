import { prisma } from '@/lib/db/prisma'

/**
 * Given a novel and chapter number, return the volume context for that chapter.
 * This provides the AI with information about which volume the chapter belongs to,
 * what the volume's plot is about, and what key events should happen.
 */
export async function getVolumeContext(novelId: string, chapterNum: number): Promise<string> {
  const novel = await prisma.novel.findUnique({
    where: { id: novelId },
    select: { mainPlot: true },
  })

  if (!novel) return ''

  const plot = novel.mainPlot as any
  const volumes = plot?.volumes
  if (!volumes || !Array.isArray(volumes) || volumes.length === 0) return ''

  // Try to find the chapter's volume from chapter.outline.volumeNum
  const chapter = await prisma.chapter.findUnique({
    where: { novelId_chapterNumber: { novelId, chapterNumber: chapterNum } },
    select: { outline: true },
  })

  let targetVolume: any = null

  // Method 1: chapter.outline.volumeNum
  const chOutline = chapter?.outline as any
  if (chOutline?.volumeNum) {
    targetVolume = volumes.find((v: any) => v.volumeNum === chOutline.volumeNum)
  }

  // Method 2: match by chapter range in volume.chapters ("1-100")
  if (!targetVolume) {
    for (const v of volumes) {
      const rangeMatch = v.chapters?.match(/(\d+)\s*[-~]\s*(\d+)/)
      if (rangeMatch) {
        const start = parseInt(rangeMatch[1])
        const end = parseInt(rangeMatch[2])
        if (chapterNum >= start && chapterNum <= end) {
          targetVolume = v
          break
        }
      }
    }
  }

  // Method 3: fallback to first volume
  if (!targetVolume) {
    targetVolume = volumes[0]
  }

  if (!targetVolume) return ''

  // Calculate position within the volume
  let chapterPosInVolume = ''
  const rangeMatch = targetVolume.chapters?.match(/(\d+)\s*[-~]\s*(\d+)/)
  if (rangeMatch) {
    const volStart = parseInt(rangeMatch[1])
    const volEnd = parseInt(rangeMatch[2])
    const pos = chapterNum - volStart + 1
    const total = volEnd - volStart + 1
    chapterPosInVolume = `这是本卷第${pos}章（共${total}章）`
  }

  let out = '【当前分卷】\n'
  out += `卷号：第${targetVolume.volumeNum}卷\n`
  out += `卷名：${targetVolume.volumeTitle || '未命名'}\n`
  if (chapterPosInVolume) out += `${chapterPosInVolume}\n`
  out += `\n本卷剧情：${targetVolume.plot_summary || ''}\n`

  if (targetVolume.key_events && Array.isArray(targetVolume.key_events) && targetVolume.key_events.length > 0) {
    out += `\n本卷关键事件：\n`
    targetVolume.key_events.forEach((ev: string, i: number) => {
      out += `  ${i + 1}. ${ev}\n`
    })
  }

  if (targetVolume.climax) {
    out += `\n本卷高潮：${targetVolume.climax}\n`
  }

  if (targetVolume.volume_hook) {
    out += `\n下一卷钩子：${targetVolume.volume_hook}\n`
  }

  return out
}
