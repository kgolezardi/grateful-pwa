import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

type OnboardingRow = {
  onboarding_completed: boolean
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // IMPORTANT: Always use getUser(), never getSession() on the server.
  // getUser() sends a request to Supabase Auth to revalidate the token.
  // getSession() does NOT revalidate and is not safe for server-side checks.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname
  const isPublicAssetPath =
    pathname === '/manifest.webmanifest' ||
    pathname === '/sw.js' ||
    pathname === '/favicon.ico' ||
    pathname.startsWith('/_next/static') ||
    pathname.startsWith('/_next/image') ||
    /\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|css|js|map|txt|xml|woff|woff2|ttf|otf)$/i.test(
      pathname
    )

  if (isPublicAssetPath) {
    return supabaseResponse
  }

  const isLoginPath = pathname.startsWith('/login')
  const isAuthPath = pathname.startsWith('/auth')
  const isIntroPath = pathname.startsWith('/intro')
  const isOnboardingPath = pathname.startsWith('/onboarding')
  const source = request.nextUrl.searchParams.get('src')
  const hasEmailQuery = request.nextUrl.searchParams.has('email')
  const isAllowedLoginSource = source === 'intro-cta' || source === 'intro-end'
  const canViewLoginWhileSignedOut = hasEmailQuery || isAllowedLoginSource

  if (!user && isLoginPath && !canViewLoginWhileSignedOut) {
    const url = request.nextUrl.clone()
    url.pathname = '/intro'
    return NextResponse.redirect(url)
  }

  if (!user && !isIntroPath && !isAuthPath && !isLoginPath) {
    const url = request.nextUrl.clone()
    url.pathname = '/intro'
    return NextResponse.redirect(url)
  }

  if (!user) {
    return supabaseResponse
  }

  if (isLoginPath || isIntroPath) {
    const url = request.nextUrl.clone()
    url.pathname = '/'
    return NextResponse.redirect(url)
  }

  if (isAuthPath) {
    return supabaseResponse
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('onboarding_completed')
    .eq('id', user.id)
    .maybeSingle<OnboardingRow>()

  const onboardingCompleted = !error && Boolean(profile?.onboarding_completed)

  if (!onboardingCompleted && !isOnboardingPath) {
    const url = request.nextUrl.clone()
    url.pathname = '/onboarding'
    return NextResponse.redirect(url)
  }

  if (onboardingCompleted && isOnboardingPath) {
    const url = request.nextUrl.clone()
    url.pathname = '/'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
