export default function Loading() {
  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div
          className="h-12 w-12 rounded-full border-4 border-neutral-200 border-t-primary-500 animate-spin"
          role="status"
          aria-label="Loading content"
        />
        <p className="text-sm text-neutral-600 animate-pulse">Loading...</p>
      </div>
    </div>
  )
}
