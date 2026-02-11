import Image from 'next/image'
import { ResearchScreenshotCard } from '@/app/components/intro/research-screenshot-card'
import type { IntroSlideId } from '@/app/components/intro/intro-experience'

const PUBMED_ABSTRACT =
  'The effect of a grateful outlook on psychological and physical well-being was examined. In Studies 1 and 2, participants were randomly assigned to 1 of 3 experimental conditions (hassles, gratitude listing, and either neutral life events or social comparison); they then kept weekly (Study 1) or daily (Study 2) records of their moods, coping behaviors, health behaviors, physical symptoms, and overall life appraisals. In a 3rd study, persons with neuromuscular disease were randomly assigned to either the gratitude condition or to a control condition. The gratitude-outlook groups exhibited heightened well-being across several, though not all, of the outcome measures across the 3 studies, relative to the comparison groups. The effect on positive affect appeared to be the most robust finding. Results suggest that a conscious focus on blessings may have emotional and interpersonal benefits.'

const CLINICAL_ABSTRACT =
  'The current work replicated a landmark study conducted by Seligman and colleagues (2005) that demonstrated the long-term benefits of positive psychology exercises (PPEs). In the original study, two exercises administered over 1 week ("Three Good Things" and "Using your Signature Strengths in a New Way") were found to have long-lasting effects on depression and happiness (Seligman, Steen, Park, & Peterson, 2005). These exercises were tested here using the same methodology except for improvements to the control condition, and the addition of a second "positive placebo" to isolate the common factor of accessing positive, self-relevant constructs. This component control design was meant to assess the effect of expectancies for success (expectancy control), as well the cognitive access of positive information about the self (positive placebo).'

type IntroSlidesProps = {
  activeSlide: IntroSlideId
  onComplete: () => void
}

export function IntroSlides({ activeSlide, onComplete }: IntroSlidesProps) {
  return (
    <div
      className="intro-slide-track h-screen transition-transform duration-500 ease-[cubic-bezier(0.2,0.75,0.15,1)]"
      style={{ transform: `translateY(-${activeSlide * 100}vh)` }}
    >
      <section className="intro-slide intro-slide-one relative flex min-h-screen flex-col pb-8 pl-7 pr-7 pt-32 text-white">
        <div className="absolute left-7 right-7 top-[40%] -translate-y-1/2">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/70">Grateful</p>
          <h1 className="mt-5 text-5xl font-black leading-[1.02]">
            The most proven technique for increasing long term happiness.
          </h1>
        </div>
        <div className="absolute bottom-[calc(env(safe-area-inset-bottom)+18px)] left-1/2 -translate-x-1/2">
          <div className="intro-swipe-nudge flex flex-col items-center gap-1 text-white/90">
            <span className="text-xs uppercase tracking-[0.18em]">Swipe up</span>
            <span className="text-2xl leading-none" aria-hidden="true">
              ↑
            </span>
          </div>
        </div>
      </section>

      <section className="intro-slide intro-slide-two flex min-h-screen flex-col justify-end pb-0 pl-5 pr-5 pt-20 text-neutral-900">
        <h2 className="mb-8 max-w-sm text-3xl font-extrabold leading-tight text-neutral-900">This technique has been proven again…</h2>
        <div className="translate-y-6 flex items-end">
          <ResearchScreenshotCard
            source="pubmed"
            sourceLabel="journal of personality and social psychology"
            metadata="Feb 2003; DOI: 10.1037//0022-3514.84.2.377"
            title="Counting blessings versus burdens: an experimental investigation of gratitude and subjective well-being in daily life"
            authors="Robert A Emmons, Michael E McCullough"
            abstract={PUBMED_ABSTRACT}
          />
        </div>
      </section>

      <section className="intro-slide intro-slide-three flex min-h-screen flex-col justify-end pb-24 pl-6 pr-6 pt-20 text-neutral-900">
        <div>
          <h2 className="mb-8 max-w-sm text-4xl font-extrabold leading-tight">… and again…</h2>
        </div>
        <div className="translate-y-6 flex items-end">
          <div className="mx-auto w-full max-w-xs">
          <div className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-2xl">
            <Image
              src="/the-happiness-advantage.jpg"
              alt="The Happiness Advantage book cover"
              width={640}
              height={1024}
              className="h-auto w-full"
              priority
            />
          </div>
          </div>
        </div>
      </section>

      <section className="intro-slide intro-slide-four flex min-h-screen flex-col justify-end pb-0 pl-5 pr-5 pt-20 text-neutral-900">
        <h2 className="mb-8 max-w-sm text-4xl font-extrabold leading-tight">… and again…</h2>
        <div className="translate-y-4 flex items-end">
          <ResearchScreenshotCard
            source="journal"
            metadata="27 March 2012 https://doi.org/10.1002/jclp.21839"
            title="Do Positive Psychology Exercises Work? A Replication of Seligman et al."
            authors="Myriam Mongrain, Tracy Anselmo-Matthews"
            abstract={CLINICAL_ABSTRACT}
          />
        </div>
      </section>

      <section className="intro-slide intro-slide-five flex min-h-screen flex-col justify-center pb-12 pl-6 pr-6 pt-32 text-neutral-900">
        <p className="mb-4 max-w-sm text-xl font-bold leading-relaxed text-neutral-900">
          Here it is, explained by its originator, University of Pennsylvania professor Martin Seligman:
        </p>
        <div className="intro-quote-card relative rounded-3xl bg-white/88 px-6 pb-6 pt-12 shadow-2xl ring-1 ring-amber-200/80">
          <span className="intro-quote-mark" aria-hidden="true">
            “
          </span>
          <span className="intro-quote-mark-opposite" aria-hidden="true">
            ”
          </span>
          <p className="text-lg leading-relaxed text-neutral-900">
            Every night for the next week, set aside ten minutes before you go to sleep. Write down three things
            that went well today and why they went well. You may use a journal or your computer to write about the
            events, but it is important that you have a physical record of what you wrote. The three things need not
            be earthshaking in importance (“My husband picked up my favorite ice cream for dessert on the way home
            from work today”), but they can be important (“My sister just gave birth to a healthy baby boy”).
          </p>
        </div>
      </section>

      <section className="intro-slide intro-slide-six flex min-h-screen flex-col justify-center pb-12 pl-6 pr-6 pt-32 text-neutral-900">
        <div className="intro-quote-card relative rounded-3xl bg-white/88 px-6 pb-6 pt-12 shadow-2xl ring-1 ring-amber-200/80">
          <span className="intro-quote-mark" aria-hidden="true">
            “
          </span>
          <span className="intro-quote-mark-opposite" aria-hidden="true">
            ”
          </span>
          <p className="mt-4 text-xl leading-relaxed text-neutral-900">
            Writing about why the positive events in your life happened may seem awkward at first, but please stick
            with it for one week. It will get easier. The odds are that you will be less depressed, happier, and
            addicted to this exercise six months from now.
          </p>
        </div>
        <button
          type="button"
          onClick={onComplete}
          className="mt-6 rounded-xl bg-gradient-to-r from-orange-600/92 to-orange-500/92 px-5 py-3 text-base font-semibold text-white ring-1 ring-orange-300/70 shadow-[0_14px_30px_rgba(234,88,12,0.5)] backdrop-blur-xl transition hover:from-orange-600 hover:to-orange-500"
        >
          Let&apos;s Try This Out
        </button>
      </section>
    </div>
  )
}
