import { useEffect, useState, type CSSProperties } from 'react'
import DeskIllustration from './DeskIllustration'
import './DeskHero.css'

type IntroState = 'intro' | 'settled'

export interface DeskHeroProps {
  /** Duration reserved for the intro reveal, in milliseconds. */
  durationMs?: number
  onIntroComplete?: () => void
}

const DEFAULT_DURATION_MS = 4200
function DeskHero({
  durationMs = DEFAULT_DURATION_MS,
  onIntroComplete,
}: DeskHeroProps) {
  const [introState, setIntroState] = useState<IntroState>(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'settled'
      : 'intro',
  )
  const [replayKey, setReplayKey] = useState(0)

  useEffect(() => {
    if (introState === 'settled') return

    const timeoutId = window.setTimeout(() => {
      setIntroState('settled')
      onIntroComplete?.()
    }, durationMs)

    return () => window.clearTimeout(timeoutId)
  }, [durationMs, introState, onIntroComplete, replayKey])

  function replayIntro() {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    setIntroState(prefersReducedMotion ? 'settled' : 'intro')
    setReplayKey((key) => key + 1)
  }

  function skipIntro() {
    setIntroState('settled')
    onIntroComplete?.()
  }

  return (
    <section
      className="desk-hero"
      data-intro-state={introState}
      aria-label="Desk sketch"
    >
      <div
        className="desk-hero__artwork"
        key={replayKey}
        style={{ '--intro-duration': `${durationMs}ms` } as CSSProperties}
      >
        <DeskIllustration
          animated={introState === 'intro'}
          durationMs={durationMs}
          replayKey={replayKey}
        />
      </div>
      <div className="desk-hero__controls" aria-label="Intro controls">
        <button type="button" onClick={replayIntro}>
          Replay
        </button>
        {introState === 'intro' && (
          <button type="button" onClick={skipIntro}>
            Skip
          </button>
        )}
      </div>
    </section>
  )
}

export default DeskHero
