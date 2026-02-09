export type SettingsActionState = {
  status: 'idle' | 'success' | 'error'
  message: string
}

export const initialSettingsState: SettingsActionState = {
  status: 'idle',
  message: '',
}
