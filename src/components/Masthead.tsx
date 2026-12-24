import { useRef } from 'react'
import { Link, useLocation } from 'react-router'

export function Masthead() {
  const about = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const atHome = useLocation().pathname === '/'

  const openAbout = () => {
    about.current?.showModal()
    // Otherwise focus lands on the close button and scrolls short screens past the heading.
    heading.current?.focus()
  }

  return (
    <>
      <header className="masthead">
        {!atHome && (
          <Link className="plate masthead__home" to="/">
            聽見，福爾摩沙
          </Link>
        )}
        <button className="masthead__about" type="button" onClick={openAbout}>
          關於
        </button>
      </header>
      <dialog
        ref={about}
        className="about"
        data-lenis-prevent
        aria-labelledby="about-title"
        onClick={(event) => event.target === about.current && about.current?.close()}
      >
        <div className="about__body">
          <h2 ref={heading} id="about-title" tabIndex={-1}>你可曾用心聆聽過這片土地的聲音？</h2>
          <p>每段聲音承載著時代，收納著記憶，是臺灣社會美麗的紋理。</p>
          <p>不同於影像，聽覺有著更深層的刺激與情感連結。透過聲音，能讓你我愛上不一樣的臺灣。</p>
          <img src="/original-logo.webp" width="560" height="554" alt="原版標誌：台灣輪廓疊在一張黑膠唱片上" />
          <p className="about__note">
            照片拍攝於 2012 到 2013 年。文中的年齡、店家與現況都是當時的紀錄，今天可能已經不同。
          </p>
          <button className="button" type="button" onClick={() => about.current?.close()}>
            關閉
          </button>
        </div>
      </dialog>
    </>
  )
}
