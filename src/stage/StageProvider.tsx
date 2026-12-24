import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { player } from '../audio/player'
import { Stage } from './Stage'
import { StageContext } from './useStage'

/** The stage normally advances the player's clock on every frame it draws. */
function tickPlayerWithoutStage() {
  let last = performance.now()
  let frame = requestAnimationFrame(function tick(now) {
    player.tick((now - last) / 1000)
    last = now
    frame = requestAnimationFrame(tick)
  })
  return () => cancelAnimationFrame(frame)
}

export function StageProvider({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [stage, setStage] = useState<Stage | null>(null)
  const [ready, setReady] = useState(false)

  useLayoutEffect(() => {
    let created: Stage | null = null
    try {
      created = new Stage(canvas.current!)
    } catch (error) {
      console.warn('WebGL is unavailable, continuing without the record.', error)
    }
    setStage(created)
    setReady(true)
    if (created) return () => created.dispose()
    return tickPlayerWithoutStage()
  }, [])

  return (
    <StageContext value={stage}>
      <canvas ref={canvas} className="stage" aria-hidden="true" />
      {ready && children}
    </StageContext>
  )
}
