'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export type ActionState = {
  status: 'idle' | 'success' | 'error'
  message: string
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const OTP_REGEX = /^\d{6}$/

function mapAuthError(message: string) {
  const normalized = message.toLowerCase()

  if (normalized.includes('rate limit') || normalized.includes('over_email_send_rate_limit')) {
    return 'Too many attempts. Please wait a minute and try again.'
  }

  if (
    normalized.includes('otp') ||
    normalized.includes('token') ||
    normalized.includes('expired') ||
    normalized.includes('invalid')
  ) {
    return 'The verification code is invalid or expired. Request a new code and try again.'
  }

  return 'Something went wrong. Please try again.'
}

export async function sendOtpAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()

  if (!EMAIL_REGEX.test(email)) {
    return {
      status: 'error',
      message: 'Enter a valid email address.',
    }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
    },
  })

  if (error) {
    return {
      status: 'error',
      message: mapAuthError(error.message),
    }
  }

  redirect(`/login?email=${encodeURIComponent(email)}&sent=1`)
}

export async function verifyOtpAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const token = String(formData.get('token') ?? '').replace(/\D/g, '')

  if (!EMAIL_REGEX.test(email)) {
    return {
      status: 'error',
      message: 'Enter a valid email address before verifying.',
    }
  }

  if (!OTP_REGEX.test(token)) {
    return {
      status: 'error',
      message: 'Enter the 6-digit verification code.',
    }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: 'email',
  })

  if (error) {
    return {
      status: 'error',
      message: mapAuthError(error.message),
    }
  }

  redirect('/')
}

export async function signOutAction() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/intro')
}
