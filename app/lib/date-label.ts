const DATE_LABEL_FORMATTER = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

export function shiftIsoDate(dateIso: string, dayOffset: number) {
  const date = new Date(`${dateIso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + dayOffset)
  return date.toISOString().slice(0, 10)
}

export function formatDateLabel(dateIso: string, todayIso: string) {
  if (dateIso === todayIso) {
    return 'Today'
  }

  if (dateIso === shiftIsoDate(todayIso, -1)) {
    return 'Yesterday'
  }

  return DATE_LABEL_FORMATTER.format(new Date(`${dateIso}T00:00:00Z`))
}
