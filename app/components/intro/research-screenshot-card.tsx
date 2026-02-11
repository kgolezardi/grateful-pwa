type ResearchScreenshotCardProps = {
  source: 'pubmed' | 'journal'
  sourceLabel?: string
  title: string
  metadata: string
  authors: string
  abstract: string
}

export function ResearchScreenshotCard({
  source,
  sourceLabel,
  title,
  metadata,
  authors,
  abstract,
}: ResearchScreenshotCardProps) {
  const isPubMed = source === 'pubmed'

  return (
    <article
      className={`intro-paper-card relative w-full overflow-hidden rounded-2xl border bg-white text-neutral-900 shadow-2xl ${
        isPubMed ? 'border-blue-200' : 'border-amber-200'
      }`}
      aria-label={isPubMed ? 'PubMed article preview' : 'Journal of Clinical Psychology article preview'}
    >
      <header className={`border-b px-4 py-3 ${isPubMed ? 'bg-blue-50 border-blue-100' : 'bg-amber-50 border-amber-100'}`}>
        <div className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
          {sourceLabel ?? (isPubMed ? 'PubMed' : 'Journal of Clinical Psychology')}
        </div>
        <p className="mt-1 text-xs text-neutral-600">{metadata}</p>
      </header>

      <div className="space-y-3 px-4 py-4">
        <h3 className="text-xl font-bold leading-tight text-neutral-900">{title}</h3>
        <p className="text-sm font-medium text-blue-700">{authors}</p>
        <h4 className="pt-1 text-lg font-semibold text-neutral-900">Abstract</h4>
        <div className="intro-abstract-fade relative max-h-[17.5rem] overflow-hidden">
          <p className="text-sm leading-relaxed text-neutral-700">{abstract}</p>
        </div>
      </div>
    </article>
  )
}
