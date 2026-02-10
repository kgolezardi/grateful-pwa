'use client'

type UnsavedChangesSheetProps = {
  open: boolean
  onKeepEditing: () => void
  onDiscard: () => void
}

export function UnsavedChangesSheet({
  open,
  onKeepEditing,
  onDiscard,
}: UnsavedChangesSheetProps) {
  return (
    <div
      className={`fixed inset-0 z-50 flex items-end bg-black/40 p-4 transition-opacity duration-200 ease-out ${
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      onClick={(event) => {
        if (open && event.target === event.currentTarget) {
          onKeepEditing()
        }
      }}
      aria-hidden={!open}
    >
      <div
        className={`mx-auto w-full max-w-screen-sm rounded-3xl bg-white p-4 shadow-xl transition-all duration-200 ease-out ${
          open ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
        }`}
      >
        <h2 className="text-base font-bold text-neutral-900">Keep your edits?</h2>
        <p className="mt-1 text-sm text-neutral-600">
          You have unsaved changes for this day. If you leave now, those edits will be lost.
        </p>

        <div className="mt-4 grid gap-2">
          <button
            type="button"
            onClick={onKeepEditing}
            className="min-h-11 rounded-xl bg-primary-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-600"
          >
            Keep editing
          </button>
          <button
            type="button"
            onClick={onDiscard}
            className="btn-secondary min-h-11"
          >
            Discard changes
          </button>
        </div>
      </div>
    </div>
  )
}
