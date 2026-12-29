import React, { useEffect, useState } from 'react'
import './Loader.css'

const LOGO_URL = 'https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev/assets/booklogo.webp'
const DURATION = 2000 // total time on screen (ms)
const FADE = 400 // fade-out time, included in DURATION

// Resets only on a fresh visit or page refresh, not on route changes
let loaderHasShown = false

const Loader = () => {
  const [visible, setVisible] = useState(() => !loaderHasShown)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (!visible) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const leaveTimer = setTimeout(() => setLeaving(true), DURATION - FADE)
    const hideTimer = setTimeout(() => {
      loaderHasShown = true
      setVisible(false)
    }, DURATION)

    return () => {
      clearTimeout(leaveTimer)
      clearTimeout(hideTimer)
      document.body.style.overflow = previousOverflow
    }
  }, [visible])

  if (!visible) return null

  return (
    <div
      className={`Loader ${leaving ? 'Loader--leaving' : ''}`}
      role="status"
      aria-label="Loading Lekhani.com"
    >
      <div className="Loader-content">
        <div className="Loader-emblem">
          <span className="Loader-glow" />
          <span className="Loader-ring" />
          <span className="Loader-ring Loader-ring--inner" />
          <span className="Loader-circle">
            <img className="Loader-logo" src={LOGO_URL} alt="" />
          </span>
        </div>

        <p className="Loader-tagline">Your complete book destination</p>

        <div className="Loader-track">
          <span className="Loader-bar" />
        </div>
      </div>
    </div>
  )
}

export default Loader