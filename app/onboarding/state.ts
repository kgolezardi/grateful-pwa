export type OnboardingActionState = {
  status: 'idle' | 'error'
  message: string
}

export const initialOnboardingState: OnboardingActionState = {
  status: 'idle',
  message: '',
}
