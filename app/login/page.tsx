'use client'

import { useActionState, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useFormStatus } from 'react-dom'
import { sendOtpAction, verifyOtpAction, type ActionState } from './actions'

const initialActionState: ActionState = {
  status: 'idle',
  message: '',
}

const OTP_LENGTH = 6

function SubmitButton({
  idleLabel,
  pendingLabel,
  disabled = false,
}: {
  idleLabel: string
  pendingLabel: string
  disabled?: boolean
}) {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      className="w-full rounded-lg bg-warm-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-warm-700 disabled:cursor-not-allowed disabled:bg-warm-400"
      disabled={pending || disabled}
    >
      {pending ? pendingLabel : idleLabel}
    </button>
  )
}

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const emailFromQuery = searchParams.get('email')?.trim().toLowerCase() ?? ''
  const showSentSuccess = searchParams.get('sent') === '1'
  const isVerifyStep = emailFromQuery.length > 0

  const [email, setEmail] = useState(emailFromQuery)
  const [otpDigits, setOtpDigits] = useState<string[]>(Array.from({ length: OTP_LENGTH }, () => ''))
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([])

  const [sendState, sendFormAction] = useActionState(sendOtpAction, initialActionState)
  const [verifyState, verifyFormAction] = useActionState(verifyOtpAction, initialActionState)

  const activeState = isVerifyStep ? verifyState : sendState
  const showMessage =
    activeState.status !== 'idle' || (isVerifyStep && showSentSuccess)

  const messageText =
    activeState.status !== 'idle'
      ? activeState.message
      : 'If that email is valid, we sent a 6-digit verification code.'

  const isError = activeState.status === 'error'
  const isSuccess = activeState.status === 'success' || (isVerifyStep && showSentSuccess)
  const token = otpDigits.join('')

  function handleOtpChange(index: number, value: string) {
    const cleaned = value.replace(/\D/g, '')

    if (!cleaned) {
      setOtpDigits((prev) => {
        const next = [...prev]
        next[index] = ''
        return next
      })
      return
    }

    if (cleaned.length === 1) {
      setOtpDigits((prev) => {
        const next = [...prev]
        next[index] = cleaned
        return next
      })

      if (index < OTP_LENGTH - 1) {
        otpInputRefs.current[index + 1]?.focus()
      }
      return
    }

    setOtpDigits((prev) => {
      const next = [...prev]
      cleaned
        .slice(0, OTP_LENGTH - index)
        .split('')
        .forEach((digit, offset) => {
          next[index + offset] = digit
        })
      return next
    })

    const nextIndex = Math.min(index + cleaned.length, OTP_LENGTH) - 1
    otpInputRefs.current[nextIndex]?.focus()
  }

  function handleOtpKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Backspace') {
      return
    }

    if (otpDigits[index]) {
      setOtpDigits((prev) => {
        const next = [...prev]
        next[index] = ''
        return next
      })
      return
    }

    if (index > 0) {
      setOtpDigits((prev) => {
        const next = [...prev]
        next[index - 1] = ''
        return next
      })
      otpInputRefs.current[index - 1]?.focus()
    }
  }

  function handleOtpPaste(index: number, event: React.ClipboardEvent<HTMLInputElement>) {
    event.preventDefault()
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '')

    if (!pasted) {
      return
    }

    setOtpDigits((prev) => {
      const next = [...prev]
      pasted
        .slice(0, OTP_LENGTH - index)
        .split('')
        .forEach((digit, offset) => {
          next[index + offset] = digit
        })
      return next
    })

    const nextIndex = Math.min(index + pasted.length, OTP_LENGTH) - 1
    otpInputRefs.current[nextIndex]?.focus()
  }

  function resetToEmailStep() {
    setOtpDigits(Array.from({ length: OTP_LENGTH }, () => ''))
    setEmail('')
    router.replace('/login')
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white/80 p-6 shadow-sm ring-1 ring-warm-200 backdrop-blur">
        <h1 className="text-3xl font-bold text-warm-800">Sign in to Grateful</h1>
        <p className="mt-2 text-sm text-sand-700">Use your email to get a 6-digit code. No password needed.</p>

        <div className="mt-6 space-y-4">
          {!isVerifyStep && (
            <form action={sendFormAction} className="space-y-3">
              <label htmlFor="email" className="block text-sm font-medium text-warm-800">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-lg border border-warm-300 bg-white px-3 py-2 text-warm-900 outline-none ring-warm-300 focus:ring-2"
                placeholder="you@example.com"
              />
              <SubmitButton idleLabel="Send code" pendingLabel="Sending code..." />
            </form>
          )}

          {isVerifyStep && (
            <form action={verifyFormAction} className="space-y-3">
              <input type="hidden" name="email" value={emailFromQuery} />
              <input type="hidden" name="token" value={token} />

              <div>
                <p className="text-sm text-sand-700">Code sent to:</p>
                <p className="font-medium text-warm-800">{emailFromQuery}</p>
              </div>

              <label htmlFor="otp-digit-0" className="block text-sm font-medium text-warm-800">
                6-digit code
              </label>
              <div className="flex items-center justify-between gap-2">
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    id={`otp-digit-${index}`}
                    ref={(element) => {
                      otpInputRefs.current[index] = element
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? 'one-time-code' : 'off'}
                    maxLength={OTP_LENGTH}
                    value={digit}
                    onChange={(event) => handleOtpChange(index, event.target.value)}
                    onKeyDown={(event) => handleOtpKeyDown(index, event)}
                    onPaste={(event) => handleOtpPaste(index, event)}
                    onFocus={(event) => event.currentTarget.select()}
                    aria-label={`Digit ${index + 1}`}
                    className="h-12 w-11 rounded-lg border border-warm-300 bg-white text-center text-xl font-semibold text-warm-900 outline-none ring-warm-300 transition focus:border-warm-500 focus:ring-2"
                  />
                ))}
              </div>

              <SubmitButton
                idleLabel="Verify code"
                pendingLabel="Verifying..."
                disabled={token.length !== OTP_LENGTH}
              />

              <button
                type="button"
                onClick={resetToEmailStep}
                className="w-full rounded-lg border border-warm-300 px-4 py-3 text-sm font-medium text-warm-800 transition hover:bg-warm-100"
              >
                Use a different email
              </button>
            </form>
          )}

          {showMessage && (
            <p
              className={`rounded-lg px-3 py-2 text-sm ${
                isError
                  ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
                  : isSuccess
                    ? 'bg-sage-50 text-sage-700 ring-1 ring-sage-200'
                    : 'bg-warm-50 text-warm-700 ring-1 ring-warm-200'
              }`}
              role={isError ? 'alert' : 'status'}
            >
              {messageText}
            </p>
          )}
        </div>
      </div>
    </main>
  )
}
