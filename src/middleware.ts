import { auth } from '@/lib/auth/config'

export default auth

export const config = {
  matcher: [
    '/((?!api/auth|login|register|_next/static|_next/image|favicon.ico).*)',
  ],
}
