'use server'

import { createOrMatchPartnerConnectionAction } from '@/app/actions/partner'
import { createClient } from '@/lib/supabase/server'
import type { OnboardingActionState } from './state'

type OnboardingIntent = 'individual' | 'add_partner'

function parseOnboardingIntent(value: string): OnboardingIntent | null {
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
    normalized.includes('onboarding_completed') || normalized.includes('column')
  ) {
    return 'Your database schema appears outdated. Run `npm run db:push` and try again.'
  }

  return 'Unable to save onboarding details. Please try again.'
}

export async function completeOnboardingAction(
  _prevState: OnboardingActionState,
  formData: FormData
): Promise<OnboardingActionState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return {
      status: 'error',
      message: 'Please sign in again.',
    }
  }

  const displayName = String(formData.get('displayName') ?? '')
  const onboardingIntentValue = String(formData.get('onboardingIntent') ?? '')
  const partnerEmailValue = String(formData.get('partnerEmail') ?? '').trim().toLowerCase()
  const requesterVisibilityValue = String(formData.get('requesterVisibility') ?? 'all')
  const avatarUrlValue = String(formData.get('avatarUrl') ?? '').trim()

  const displayNameError = validateDisplayName(displayName)
  if (displayNameError) {
    return {
      status: 'error',
      message: displayNameError,
    }
  }

  const onboardingIntent = parseOnboardingIntent(onboardingIntentValue)
  if (!onboardingIntent) {
    return {
      status: 'error',
      message: 'Please choose how you want to use the app for now.',
    }
  }

  if (onboardingIntent === 'add_partner') {
    if (!/\S+@\S+\.\S+/.test(partnerEmailValue)) {
      return {
        status: 'error',
        message: 'Please enter a valid partner email to send the request.',
      }
    }

    if (partnerEmailValue === user.email?.toLowerCase()) {
      return {
        status: 'error',
        message: "That email is yours. Please use your partner's email.",
      }
    }
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      display_name: displayName.trim(),
      avatar_url: avatarUrlValue || null,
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

  if (onboardingIntent === 'add_partner') {
    const requestFormData = new FormData()
    requestFormData.set('partnerEmail', partnerEmailValue)
    requestFormData.set(
      'requesterVisibility',
      requesterVisibilityValue === 'since_connection' ? 'since_connection' : 'all'
    )
    const requestResult = await createOrMatchPartnerConnectionAction(requestFormData)

    if (requestResult.status === 'error') {
      return {
        status: 'error',
        message: requestResult.message,
      }
    }

    if (requestResult.status === 'matched') {
      return {
        status: 'success_matched',
        message: "It's a match.",
        connectionId: requestResult.connectionId,
        partnerEmail: requestResult.partnerEmail,
        partnerName: requestResult.partnerName,
      }
    }

    return {
      status: 'success_pending_partner',
      message: "If your partner has the app installed, we'll inform them.",
      partnerEmail: requestResult.partnerEmail,
      partnerName: requestResult.partnerName,
    }
  }

  return {
    status: 'success_individual',
    message: 'You are all set to enjoy the app individually.',
  }
}
