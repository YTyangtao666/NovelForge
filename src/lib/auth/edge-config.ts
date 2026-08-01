import type { NextAuthConfig } from 'next-auth'

export const authConfig = {
  trustHost: true,
  session: { strategy: 'jwt' as const },
  pages: {
    signIn: '/login',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub!
      }
      return session
    },
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user
      const isPublicPath = request.nextUrl.pathname.startsWith('/login') ||
                          request.nextUrl.pathname.startsWith('/register')
      if (isPublicPath) {
        if (isLoggedIn) {
          return Response.redirect(new URL('/', request.nextUrl))
        }
        return true
      }
      return isLoggedIn
    },
  },
  providers: [],
} satisfies NextAuthConfig
