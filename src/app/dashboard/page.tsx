import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth/config'
import { getQuotaStatus } from '@/lib/quota/quota-service'
import { DashboardClient } from './dashboard-client'

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const status = await getQuotaStatus(session.user.id)

  return <DashboardClient status={JSON.parse(JSON.stringify(status))} />
}
