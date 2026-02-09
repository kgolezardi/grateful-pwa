import { type NextRequest, NextResponse } from 'next/server'
// import { updateSession } from '@/lib/supabase/proxy'

export async function proxy(_request: NextRequest) {
  // TODO: Uncomment this in Phase 2 when Supabase credentials are configured
  // return await updateSession(request)

  // For Phase 1, just pass through all requests
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
