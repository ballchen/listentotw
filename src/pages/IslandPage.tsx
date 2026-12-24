import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { player, usePlayer } from '../audio/player'
import { VerticalLines } from '../components/VerticalLines'
import { toDisc } from '../data/geo'
import { SOUNDS, loadEnvelope, type Sound } from '../data/sounds'
import { isCompact, prefersCalm } from '../environment'
import { useStage } from '../stage/useStage'
import { HOME_THEME, applyTheme } from '../theme'

const northToSouth = [...SOUNDS].sort((a, b) => b.site[1] - a.site[1])
const LEAVE_SECONDS = 0.4

export function IslandPage() {
  const stage = useStage()
  const navigate = useNavigate()
  const { unlocked } = usePlayer()
  const root = useRef<HTMLElement>(null)
  const strip = useRef<HTMLUListElement>(null)
  const leaving = useRef(false)
  const [started, setStarted] = useState(unlocked)
  const [active, setActive] = useState<Sound | null>(null)

  useEffect(() => {
    document.title = '聽見，福爾摩沙'
    applyTheme(HOME_THEME)
    window.scrollTo(0, 0)
    player.setLoop(true)
    void player.stop()
  }, [])

  useEffect(() => {
    stage?.show(started ? 'island' : 'intro', HOME_THEME)
    if (!started && stage) void stage.putOn(SOUNDS[3])
  }, [stage, started])

  useEffect(() => {
    if (active) {
      stage?.pingAt(toDisc(active.site), active.pin)
      if (player.getState().unlocked) void player.load(active, true)
      loadEnvelope(active).catch(() => {})
    } else {
      stage?.pingAt(null)
      if (!leaving.current) void player.stop()
    }
  }, [active, stage])

  useEffect(() => () => stage?.pingAt(null), [stage])

  useGSAP(
    () => {
      const calm = prefersCalm()
      if (!started) {
        gsap.from('.intro .lines__column', {
          clipPath: 'inset(0% -20% 100% -20%)',
          duration: calm ? 0 : 1.1,
          stagger: calm ? 0 : 0.18,
          ease: 'power2.inOut',
          delay: 0.3,
        })
        return
      }
      gsap.fromTo('.site', { autoAlpha: 0 }, { autoAlpha: 1, duration: calm ? 0 : 0.5, stagger: calm ? 0 : 0.06, delay: calm ? 0 : 1.1 })
      gsap.fromTo('.leaders', { autoAlpha: 0 }, { autoAlpha: 1, duration: calm ? 0 : 0.8, delay: calm ? 0 : 1.3 })
    },
    { scope: root, dependencies: [started], revertOnUpdate: true },
  )

  useEffect(() => {
    if (!stage || !started) return
    const page = root.current!
    const items = [...page.querySelectorAll<HTMLElement>('.site')].map((element) => {
      const sound = SOUNDS.find((s) => s.slug === element.dataset.slug)!
      return {
        element,
        site: toDisc(sound.site),
        side: sound.labelSide,
        line: page.querySelector<SVGLineElement>(`line[data-slug="${sound.slug}"]`)!,
        pin: page.querySelector<SVGCircleElement>(`circle[data-slug="${sound.slug}"]`)!,
      }
    })
    stage.onFrame = () => {
      for (const { element, site, side, line, pin } of items) {
        const { x, y } = stage.project(site)
        const box = element.getBoundingClientRect()
        pin.setAttribute('cx', String(x))
        pin.setAttribute('cy', String(y))
        line.setAttribute('x1', String(side === 'left' ? box.right + 10 : box.left - 10))
        line.setAttribute('y1', String(box.top + box.height / 2))
        line.setAttribute('x2', String(x))
        line.setAttribute('y2', String(y))
      }
    }
    return () => void (stage.onFrame = null)
  }, [stage, started])

  // On phones the names are a swipeable strip, and whichever one rests in the middle plays.
  useEffect(() => {
    const list = strip.current
    if (!started || !list || !isCompact()) return
    const observer = new IntersectionObserver(
      (entries) => {
        const centered = entries.find((entry) => entry.isIntersecting)?.target as HTMLElement | undefined
        if (centered && !leaving.current) setActive(SOUNDS.find((s) => s.slug === centered.dataset.slug) ?? null)
      },
      { root: list, rootMargin: '0px -49% 0px -49%' },
    )
    list.querySelectorAll('.site').forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [started])

  const start = () => {
    player.unlock()
    gsap.to('.intro', { autoAlpha: 0, duration: prefersCalm() ? 0 : 0.5, onComplete: () => setStarted(true) })
  }

  const open = (sound: Sound) => {
    if (leaving.current) return
    leaving.current = true
    player.unlock()
    void player.load(sound, true)
    applyTheme(sound)
    stage?.show('record', sound)
    gsap.to(root.current, {
      autoAlpha: 0,
      duration: prefersCalm() ? 0 : LEAVE_SECONDS,
      onComplete: () => void navigate(`/sound/${sound.slug}`),
    })
  }

  const release = () => {
    if (!leaving.current && !isCompact()) setActive(null)
  }

  return (
    <main ref={root} className="island" data-active={active !== null}>
      <h1 className="island__title">
        <span>聽見，</span>
        <span>福爾摩沙</span>
      </h1>

      {!started && (
        <section className="intro">
          <VerticalLines lines={['你可曾用心聆聽過', '這片土地的聲音？']} />
          <button className="button button--large" type="button" onClick={start}>
            開始聆聽
          </button>
        </section>
      )}

      {started && (
        <>
          <svg className="leaders" aria-hidden="true">
            {SOUNDS.map(({ slug, pin }) => (
              <g key={slug} data-active={active?.slug === slug} style={{ color: pin }}>
                <line data-slug={slug} />
                <circle data-slug={slug} r="5" />
              </g>
            ))}
          </svg>
          <ul ref={strip} className="sites" onPointerLeave={release}>
            {northToSouth.map((sound) => (
              <li key={sound.slug} className="site" data-slug={sound.slug} data-side={sound.labelSide} data-active={active === sound}>
                <a
                  href={`/sound/${sound.slug}`}
                  onPointerEnter={(event) => event.pointerType !== 'touch' && setActive(sound)}
                  onFocus={(event) => event.currentTarget.matches(':focus-visible') && setActive(sound)}
                  onBlur={release}
                  onClick={(event) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey) return
                    event.preventDefault()
                    open(sound)
                  }}
                >
                  <span className="site__place">{sound.place}</span>
                  <span className="site__name">{sound.name}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="island__hint">
            <span className="for-pointer">停在名字上試聽，點進去放整張唱片。</span>
            <span className="for-touch">左右滑動試聽，點名字放整張唱片。</span>
          </p>
        </>
      )}
    </main>
  )
}
