import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth/config'
import { getNovelsByUser } from '@/lib/services/novel-service'
import { NovelListClient } from './novel-list-client'

export default async function NovelsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const novels = await getNovelsByUser(session.user.id)

  return (
    <NovelListClient
      novels={JSON.parse(JSON.stringify(novels))}
      userName={session.user.name || '作者'}
    />
  )
}
