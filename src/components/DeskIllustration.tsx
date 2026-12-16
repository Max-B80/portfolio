import { useEffect, useMemo, useState } from 'react'
import deskTraceUrl from '../assets/desk-sketch-trace.svg?url'

export interface DeskIllustrationProps {
  animated: boolean
  durationMs: number
  replayKey: number
}

interface StreamTiming {
  delayMs: number
  budgetMs: number
}

function createStreamTimings(
  traceMarkup: string,
  replayKey: number,
  durationMs: number,
) {
  const streams = [...traceMarkup.matchAll(
    /<g class="desk-trace__stream" data-stream="(\d+)" data-zone="(\w+)" data-launch="([\d.]+)">/g,
  )].map(([, id, zone, launch]) => ({
    id: Number(id),
    zone,
    launch: Number(launch),
  }))
  const timings = new Map<number, StreamTiming>()
  let seed = (replayKey + 1) * 0x45d9f3b
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 0x100000000
  }

  for (const zone of [
    'outer',
    'middle',
    'inner',
    'detail',
    'outerLate',
    'detailLate',
  ]) {
    const members = streams.filter((stream) => stream.zone === zone)
    const launchSlots = members.map((stream) => stream.launch)

    for (let index = launchSlots.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1))
      ;[launchSlots[index], launchSlots[swapIndex]] = [
        launchSlots[swapIndex],
        launchSlots[index],
      ]
    }

    members.forEach((stream, index) => {
      const launch = launchSlots[index] ?? stream.launch
      timings.set(stream.id, {
        delayMs: Math.round(durationMs * launch),
        budgetMs: Math.round(durationMs * (0.96 - launch)),
      })
    })
  }

  return timings
}

function DeskIllustration({
  animated,
  durationMs,
  replayKey,
}: DeskIllustrationProps) {
  const [traceMarkup, setTraceMarkup] = useState('')

  useEffect(() => {
    let active = true

    void fetch(deskTraceUrl)
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load the desk sketch trace')
        return response.text()
      })
      .then((markup) => {
        if (active) setTraceMarkup(markup)
      })

    return () => {
      active = false
    }
  }, [])

  const timedTrace = useMemo(() => {
    if (!traceMarkup) return ''

    const timings = createStreamTimings(traceMarkup, replayKey, durationMs)
    const withStreamTiming = traceMarkup.replace(
      /<g class="desk-trace__stream" data-stream="(\d+)" data-zone="(\w+)" data-launch="([\d.]+)">/g,
      (match, id: string) => {
        const timing = timings.get(Number(id))
        if (!timing) return match
        return match.replace(
          /data-launch="[\d.]+">$/,
          `data-launch="0" style="--stream-delay:${timing.delayMs}ms">`,
        )
      },
    )

    return withStreamTiming.replace(
      /<path class="desk-trace__stroke" pathLength="1" data-stream="(\d+)" data-start="([\d.]+)" data-draw="([\d.]+)" d="([^"]+)"\/>/g,
      (_match, id: string, start: string, draw: string, path: string) => {
        const budgetMs = timings.get(Number(id))?.budgetMs ?? durationMs
        const delayMs = Math.round(budgetMs * Number(start))
        const strokeDurationMs = Math.max(
          12,
          Math.round(budgetMs * Number(draw)),
        )
        return `<path class="desk-trace__stroke" pathLength="1" d="${path}" style="--stroke-delay:${delayMs}ms;--stroke-duration:${strokeDurationMs}ms"/>`
      },
    )
  }, [durationMs, replayKey, traceMarkup])

  return (
    <div
      className="desk-illustration"
      data-animated={animated}
      role="img"
      aria-label="Hand-drawn desk sketch of a laptop, mouse, pen, notebook, picture cards, and round piece"
      dangerouslySetInnerHTML={{ __html: timedTrace }}
    />
  )
}

export default DeskIllustration
