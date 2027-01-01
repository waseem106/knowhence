import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/',
  '/settings',
  // Guests can open their own searches. The page checks who owns them.
  '/search(.*)',
  // API routes check the visitor themselves so they can answer with JSON.
  '/api(.*)',
])

export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    await auth.protect()
  }
})

export const config = {
  matcher: [
    // Every page, but not Next.js internals or static files
    '/((?!_next|.*\\..*).*)',
    // Every API route, so auth() works inside them
    '/(api|trpc)(.*)',
  ],
}
