'use client'

import { SessionProvider } from 'next-auth/react'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <TooltipProvider>
        {children}
        <Toaster
          position="top-center"
          theme="dark"
          toastOptions={{
            style: {
              background: 'var(--color-paper-2)',
              border: '1px solid var(--color-rule)',
              color: 'var(--color-ink)',
            },
          }}
        />
      </TooltipProvider>
    </SessionProvider>
  )
}
