import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/',
  // API routes check the session themselves so they can answer 401 as JSON.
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
