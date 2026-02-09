export default function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-warm-200 border-t-warm-500 rounded-full animate-spin" />
        <p className="text-sm text-warm-600">Loading...</p>
      </div>
    </div>
  )
}
