export type OnboardingActionState = {
  status:
    | 'idle'
    | 'error'
    | 'success_individual'
    | 'success_pending_partner'
    | 'success_matched'
  message: string
  connectionId?: string
  partnerEmail?: string
  partnerName?: string
}

export const initialOnboardingState: OnboardingActionState = {
  status: 'idle',
  message: '',
}
