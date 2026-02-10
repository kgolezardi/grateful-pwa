'use client'

type OutgoingRequestSheetProps = {
  open: boolean
  targetEmail: string
  isBusy: boolean
  onClose: () => void
  onWithdraw: () => void
}

export function OutgoingRequestSheet({
  open,
  targetEmail,
  isBusy,
  onClose,
  onWithdraw,
}: OutgoingRequestSheetProps) {
  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center bg-neutral-900/40 px-4 pb-4 transition-opacity duration-200 ease-out ${
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      role="dialog"
      aria-modal="true"
      aria-hidden={!open}
      onClick={(event) => {
        if (open && event.target === event.currentTarget && !isBusy) {
          onClose()
        }
      }}
    >
      <div
        className={`w-full max-w-screen-sm rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-neutral-200 transition-all duration-200 ease-out ${
          open ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
        }`}
      >
        <h2 className="text-lg font-bold text-neutral-900">Still waiting for your person</h2>
        <p className="mt-2 text-sm text-neutral-600">
          Your request to <span className="font-semibold text-neutral-800">{targetEmail}</span> is still in line. We&apos;ll keep the door open quietly.
        </p>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            className="btn-secondary min-h-11 flex-1"
          >
            Keep waiting
          </button>
          <button
            type="button"
            onClick={onWithdraw}
            disabled={isBusy}
            className="min-h-11 flex-1 rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
          >
            {isBusy ? 'Withdrawing...' : 'Withdraw'}
          </button>
        </div>
      </div>
    </div>
  )
}
