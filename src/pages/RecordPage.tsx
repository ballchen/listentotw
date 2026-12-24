import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router'
import { player } from '../audio/player'
import { PlayerBar } from '../components/PlayerBar'
import { VerticalLines } from '../components/VerticalLines'
import { photoUrl, soundAfter, type Sound } from '../data/sounds'
import { INNER_RADIUS, secondsForDrag, wrapAngle } from '../stage/groove'
import { isCompact, prefersCalm } from '../environment'
import { storyFrame } from '../stage/Stage'
import { useStage } from '../stage/useStage'
import { applyTheme } from '../theme'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const CHAPTER_STARTS = [0.9, 3.2, 5.4]
const LIDS_START = 7.7
const STORY_END = 9.6
const SCROLL_OPENS_EYES = 40

type Phase = 'turntable' | 'story' | 'closed'

export function RecordPage({ sound }: { sound: Sound }) {
  const stage = useStage()
  const root = useRef<HTMLElement>(null)
  const lenis = useRef<Lenis | null>(null)
  const listenButton = useRef<HTMLButtonElement>(null)
  const [phase, setPhase] = useState<Phase>('turntable')
  const [listening, setListening] = useState(false)
  const next = soundAfter(sound)

  useEffect(() => {
    document.title = `${sound.name}｜聽見，福爾摩沙`
    applyTheme(sound)
    player.setLoop(true)
    void player.load(sound, player.getState().unlocked)
    stage?.show('record', sound)
    void stage?.putOn(sound)
  }, [sound, stage])

  useEffect(() => {
    window.scrollTo(0, 0)
    if (prefersCalm()) return
    const smooth = new Lenis({ lerp: 0.11 })
    lenis.current = smooth
    smooth.on('scroll', ScrollTrigger.update)
    const step = (time: number) => smooth.raf(time * 1000)
    gsap.ticker.add(step)
    return () => {
      gsap.ticker.remove(step)
      smooth.destroy()
      lenis.current = null
    }
  }, [])

  useGSAP(
    () => {
      const calm = prefersCalm()
      const story = stage?.story ?? { flatten: 0, open: 0, close: 0 }
      Object.assign(story, { flatten: 0, open: 0, close: 0 })

      gsap.from('.hero .lines__column, .hero__title', {
        clipPath: 'inset(0% -20% 100% -20%)',
        duration: calm ? 0 : 1,
        stagger: calm ? 0 : 0.12,
        delay: calm ? 0 : 0.5,
        ease: 'power2.inOut',
      })

      const timeline = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: '.record__scroll',
          start: 'top top',
          end: 'bottom bottom',
          scrub: calm ? true : 0.4,
          invalidateOnRefresh: true,
          onUpdate: ({ progress }) => {
            const at = progress * STORY_END
            setPhase(at > LIDS_START + 0.6 ? 'closed' : at > 0.45 ? 'story' : 'turntable')
          },
        },
      })

      timeline
        .to('.hero', { autoAlpha: 0, duration: 0.5 }, 0)
        .to(story, { flatten: 1, duration: 0.85, ease: 'power2.inOut' }, 0)

      const photos = gsap.utils.toArray<HTMLElement>('.photo')
      const signs = gsap.utils.toArray<HTMLElement>('.sign')
      const fromBelow = isCompact()

      photos.forEach((photo, i) => {
        const at = CHAPTER_STARTS[i]
        const image = photo.querySelector('img')!
        const box = () => photo.getBoundingClientRect()
        const reach = () => Math.hypot(box().width, box().height) / 2 + 4
        const labelRadius = () => storyFrame().labelRadius
        const fromLabel = i === 0

        timeline
          .set(photo, { autoAlpha: 1 }, at)
          .fromTo(
            photo,
            { clipPath: () => `circle(${fromLabel ? labelRadius() : 0}px at 50% 50%)` },
            { clipPath: () => `circle(${reach()}px at 50% 50%)`, duration: 0.95, ease: 'power2.in' },
            at,
          )
          .fromTo(
            image,
            {
              scale: () => {
                if (!fromLabel) return 1.25
                const covered = Math.max(box().height, box().width / 1.5)
                return (labelRadius() * 2) / covered
              },
            },
            { scale: 1, duration: fromLabel ? 0.75 : 0.95, ease: fromLabel ? 'power1.inOut' : 'power1.out' },
            at,
          )

        const sign = signs[i]
        const outside = fromBelow ? { yPercent: 101 } : { xPercent: sound.chapters[i].panel === 'right' ? 101 : -101 }
        const leaves = i < 2 ? CHAPTER_STARTS[i + 1] - 0.1 : LIDS_START - 0.2
        timeline
          .fromTo(sign, { autoAlpha: 1, ...outside }, { xPercent: 0, yPercent: 0, duration: 0.45, ease: 'power3.out' }, at + 0.7)
          .fromTo(
            sign.querySelectorAll('.lines__column'),
            { clipPath: 'inset(0% -20% 100% -20%)' },
            { clipPath: 'inset(0% -20% 0% -20%)', duration: 0.45, stagger: 0.09, ease: 'power1.inOut' },
            at + 0.85,
          )
          .to(sign, { ...outside, duration: 0.35, ease: 'power3.in' }, leaves)
      })

      timeline
        .to(story, { open: 1, duration: 0.95, ease: 'power2.in' }, CHAPTER_STARTS[0])
        .set('.lid', { autoAlpha: 1 }, LIDS_START)
        .fromTo('.lid--upper', { yPercent: -101 }, { yPercent: 0, duration: 0.9, ease: 'power2.in' }, LIDS_START)
        .fromTo('.lid--lower', { yPercent: 101 }, { yPercent: 0, duration: 0.9, ease: 'power2.in' }, LIDS_START)
        .to(story, { close: 1, duration: 1, ease: 'power2.inOut' }, LIDS_START + 0.1)
        .set('.closing .lines', { autoAlpha: 1 }, LIDS_START + 0.94)
        .fromTo(
          '.closing .lines__column',
          { clipPath: 'inset(0% -20% 100% -20%)' },
          { clipPath: 'inset(0% -20% 0% -20%)', duration: 0.4, stagger: 0.12 },
          LIDS_START + 0.95,
        )
        .fromTo('.closing__actions', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, STORY_END - 0.25)
        .to({}, { duration: 0.05 }, STORY_END - 0.05)

      return () => void Object.assign(story, { flatten: 0, open: 0, close: 0 })
    },
    { scope: root, dependencies: [stage, sound] },
  )

  useEffect(() => {
    if (!listening) return
    const startedAt = window.scrollY
    const openEyes = () => setListening(false)
    const onScroll = () => Math.abs(window.scrollY - startedAt) > SCROLL_OPENS_EYES && openEyes()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && openEyes()
    const stopWaiting = player.onEnded(openEyes)
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      stopWaiting()
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll)
      player.setLoop(true)
      listenButton.current?.focus({ preventScroll: true })
    }
  }, [listening])

  const listenWithEyesClosed = () => {
    player.restart({ loop: false })
    setListening(true)
  }

  const readStory = () => {
    const scroll = root.current!.querySelector('.record__scroll')!
    const distance = scroll.clientHeight - window.innerHeight
    const target = ((CHAPTER_STARTS[0] + 2) / STORY_END) * distance
    if (lenis.current) lenis.current.scrollTo(target, { duration: 3.2 })
    else window.scrollTo(0, target)
  }

  return (
    <main ref={root} className="record" data-phase={phase} data-listening={listening}>
      <div className="record__scroll" style={{ height: `${STORY_END * 68 + 100}vh` }} />

      <div className="photos">
        {sound.chapters.map(({ alt }, i) => (
          <div key={alt} className="photo">
            <img
              src={photoUrl(sound, i)}
              srcSet={`${photoUrl(sound, i, true)} 750w, ${photoUrl(sound, i)} 1350w`}
              sizes="(max-width: 820px) 85vh, 100vw"
              alt={alt}
            />
          </div>
        ))}
      </div>
      <div className="lids" aria-hidden="true">
        <div className="lid lid--upper" />
        <div className="lid lid--lower" />
      </div>

      <section className="hero">
        <Turntable sound={sound} />
        <VerticalLines className="hero__opening" lines={sound.opening} />
        <div className="hero__name">
          <h1 className="hero__title">{sound.name}</h1>
          <span className="plate plate--vertical">{sound.place}</span>
        </div>
        <button className="hero__story" type="button" onClick={readStory}>
          往下捲，看它的故事
        </button>
      </section>

      {sound.chapters.map(({ lines, panel }) => (
        <section key={lines[0]} className="sign" data-side={panel}>
          <VerticalLines lines={lines} />
        </section>
      ))}

      <section className="closing" inert={listening}>
        <VerticalLines lines={['請閉上眼睛', '聽聽看', '這是屬於台灣、', `屬於${sound.belongsTo}的聲音`]} />
        <div className="closing__actions">
          <button ref={listenButton} className="button" type="button" onClick={listenWithEyesClosed}>
            閉上眼睛，從頭聽一次
          </button>
          <Link className="button button--quiet" to={`/sound/${next.slug}`}>
            下一張：{next.name}
          </Link>
          <Link className="button button--quiet" to="/">
            回到島上
          </Link>
        </div>
      </section>

      {listening && (
        <button
          className="open-eyes"
          type="button"
          autoFocus
          onClick={() => setListening(false)}
        >
          <span>睜開眼睛</span>
        </button>
      )}

      <PlayerBar sound={sound} compact={phase !== 'turntable'} hidden={listening} />
    </main>
  )
}

function Turntable({ sound }: { sound: Sound }) {
  const stage = useStage()
  const lastAngle = useRef<number | null>(null)
  const [overRecord, setOverRecord] = useState(false)
  const [held, setHeld] = useState(false)

  const angleAt = ({ clientX, clientY }: PointerEvent) => {
    const point = stage?.discPointAt(clientX, clientY)
    if (!point) return null
    const radius = Math.hypot(point.x, point.y)
    return { angle: Math.atan2(point.y, point.x), onGrooves: radius > INNER_RADIUS * 0.6 && radius < 1.03 }
  }

  const release = () => {
    lastAngle.current = null
    setHeld(false)
  }

  return (
    <div
      className="turntable"
      data-grab={overRecord}
      data-held={held}
      onPointerDown={(event) => {
        const at = angleAt(event)
        if (!at?.onGrooves) return
        event.currentTarget.setPointerCapture(event.pointerId)
        lastAngle.current = at.angle
        setHeld(true)
      }}
      onPointerMove={(event) => {
        const at = angleAt(event)
        setOverRecord(at?.onGrooves ?? false)
        if (!at || lastAngle.current === null) return
        const delta = wrapAngle(at.angle - lastAngle.current)
        lastAngle.current = at.angle
        player.seek(player.time + secondsForDrag(delta, sound.turns, sound.duration))
      }}
      onPointerUp={release}
      onPointerCancel={release}
    />
  )
}
