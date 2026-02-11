'use client'

import { useSearchParams } from 'next/navigation'
import { LoginScreen, type LoginEntrySource } from '@/app/components/login-screen'

function parseSource(value: string | null): LoginEntrySource {
  if (value === 'intro-cta' || value === 'intro-end') {
    return value
  }

  return 'default'
}

export default function LoginPage() {
  const searchParams = useSearchParams()
  const source = parseSource(searchParams.get('src'))
  const headingVariant = source === 'intro-end' ? 'welcome-new' : 'welcome-back'

  return <LoginScreen headingVariant={headingVariant} source={source} />
}
