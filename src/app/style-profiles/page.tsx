import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'
import { StyleProfileClient } from './style-client'

export default async function StyleProfilesPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const profiles = await prisma.styleProfile.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
  })

  return <StyleProfileClient profiles={JSON.parse(JSON.stringify(profiles))} />
}
