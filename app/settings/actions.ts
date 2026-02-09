'use server'

import { createClient } from '@/lib/supabase/server'
import type { SettingsActionState } from './state'

type UsageMode = 'individual' | 'add_partner'

function parseUsageMode(value: string): UsageMode | null {
  return value === 'individual' || value === 'add_partner' ? value : null
}

function validateDisplayName(value: string) {
  const trimmed = value.trim()

  if (trimmed.length < 2) {
    return 'Display name must be at least 2 characters.'
  }

  if (trimmed.length > 50) {
    return 'Display name must be 50 characters or fewer.'
  }

  return null
}

function mapProfileUpdateError(message: string) {
  const normalized = message.toLowerCase()

  if (
    normalized.includes('onboarding_completed') ||
    normalized.includes('usage_mode') ||
    normalized.includes('profile_usage_mode') ||
    normalized.includes('column')
  ) {
    return 'Your database is missing Phase 3 profile fields. Run `npm run db:push` and try again.'
  }

  return 'Unable to update your profile. Please try again.'
}

export async function updateProfileAction(
  _prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return {
      status: 'error',
      message: 'You are signed out. Please sign in again.',
    }
  }

  const displayName = String(formData.get('displayName') ?? '')
  const usageModeValue = String(formData.get('usageMode') ?? '')
  const avatarUrlValue = String(formData.get('avatarUrl') ?? '').trim()

  const displayNameError = validateDisplayName(displayName)
  if (displayNameError) {
    return {
      status: 'error',
      message: displayNameError,
    }
  }

  const usageMode = parseUsageMode(usageModeValue)
  if (!usageMode) {
    return {
      status: 'error',
      message: 'Please choose a valid usage mode.',
    }
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      display_name: displayName.trim(),
      avatar_url: avatarUrlValue || null,
      usage_mode: usageMode,
      onboarding_completed: true,
    })
    .eq('id', user.id)

  if (error) {
    const devDetails =
      process.env.NODE_ENV === 'development'
        ? ` [${error.code ?? 'no-code'}] ${error.message}${error.details ? ` | ${error.details}` : ''}${error.hint ? ` | hint: ${error.hint}` : ''}`
        : ''

    return {
      status: 'error',
      message: `${mapProfileUpdateError(error.message)}${devDetails}`,
    }
  }

  return {
    status: 'success',
    message: 'Profile updated.',
  }
}
