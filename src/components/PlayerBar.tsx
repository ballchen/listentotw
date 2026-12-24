import { useEffect, useMemo, useRef, useState } from 'react'
import { player, usePlayer } from '../audio/player'
import { loadEnvelope, type Sound } from '../data/sounds'

const BARS = 88
const KEY_SEEK_SECONDS: Record<string, number> = { ArrowRight: 2, ArrowUp: 2, ArrowLeft: -2, ArrowDown: -2 }

const clockText = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

function useBars(sound: Sound) {
  const [envelope, setEnvelope] = useState<Uint8Array | null>(null)
  useEffect(() => {
    let current = true
    loadEnvelope(sound).then(
      (data) => current && setEnvelope(data),
      () => {},
    )
    return () => void (current = false)
  }, [sound])

  return useMemo(() => {
    if (!envelope) return ''
    const span = envelope.length / BARS
    return Array.from({ length: BARS }, (_, i) => {
      const slice = envelope.subarray(Math.floor(i * span), Math.floor((i + 1) * span))
      const height = 2 + (slice.reduce((sum, value) => sum + value, 0) / slice.length / 255) * 30
      return `M${i * 3 + 1.5} ${16 - height / 2}v${height.toFixed(1)}`
    }).join('')
  }, [envelope])
}

export function PlayerBar({ sound, compact, hidden }: { sound: Sound; compact: boolean; hidden: boolean }) {
  const { playing, failed } = usePlayer()
  const bars = useBars(sound)
  const range = useRef<HTMLInputElement>(null)
  const played = useRef<SVGRectElement>(null)
  const time = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let frame = 0
    const follow = () => {
      const now = Math.min(player.time, sound.duration)
      played.current?.setAttribute('width', String((now / sound.duration) * BARS * 3))
      if (range.current) range.current.value = String(now)
      if (time.current) time.current.textContent = clockText(sound.duration - now)
      frame = requestAnimationFrame(follow)
    }
    follow()
    return () => cancelAnimationFrame(frame)
  }, [sound])

  const label = failed ? '重新載入聲音' : playing ? '暫停' : '播放'

  return (
    <div className="player" data-compact={compact} inert={hidden}>
      <button className="player__toggle" type="button" aria-label={label} onClick={() => player.toggle()}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {playing ? <path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.600z" /> : <path d="M8 4.500v15l12-7.500z" />}
        </svg>
      </button>
      {failed ? (
        <p className="player__error" role="alert">
          聲音沒有載入，請檢查網路後再按一次。
        </p>
      ) : (
        <div className="player__scrub" inert={compact}>
          <svg viewBox={`0 0 ${BARS * 3} 32`} preserveAspectRatio="none" aria-hidden="true">
            <clipPath id="played">
              <rect ref={played} height="32" width="0" />
            </clipPath>
            <path className="player__wave" d={bars} />
            <path className="player__wave player__wave--played" d={bars} clipPath="url(#played)" />
          </svg>
          <input
            ref={range}
            type="range"
            min={0}
            max={sound.duration}
            step={0.1}
            defaultValue={0}
            aria-label={`${sound.name}的播放位置`}
            onKeyDown={(event) => {
              const step = KEY_SEEK_SECONDS[event.key]
              if (!step) return
              event.preventDefault()
              player.seek(player.time + step)
            }}
            onInput={(event) => player.seek(Number(event.currentTarget.value))}
          />
          <span ref={time} className="player__time" />
        </div>
      )}
    </div>
  )
}
