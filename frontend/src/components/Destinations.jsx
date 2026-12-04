import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

export const GHUMMAKAD_SLIDES = [
  {
    id: 'himalayas',
    region: 'Himachal & Kashmir Highlands',
    title: 'The Great\nHimalayas',
    subtitle: 'Snow • Adventure • Serenity',
    description:
      'Witness majestic snow-clad peaks, serenity of ancient cedar forests, and thrilling alpine trails in the heart of northern highlands.',
    image: '/images/manali.jpg',
    color: '#0b0d10',
  },
  {
    id: 'goa',
    region: 'Konkan Coast - Western India',
    title: 'Goa\nCoastline',
    subtitle: 'Sun • Beaches • Nightlife',
    description:
      'Sun-kissed golden sand beaches, swaying coconut palms, vibrant coastal shacks, and unforgettable twilight nightlife.',
    image: '/images/goa.jpg',
    color: '#0b0d10',
  },
  {
    id: 'kerala',
    region: "God's Own Country - South India",
    title: 'Kerala\nBackwaters',
    subtitle: 'Nature • Culture • Peace',
    description:
      'Glide through tranquil emerald waterways on traditional houseboats, surrounded by spice plantations and tea-draped hills.',
    image: '/images/kerala.jpg',
    color: '#0b0d10',
  },
  {
    id: 'rajasthan',
    region: 'Thar & Royal Rajputana',
    title: 'Rajasthan\nHeritage',
    subtitle: 'History • Forts • Royalty',
    description:
      'Step into glorious golden fortresses, opulent lakeside royal palaces, vibrant folk bazaars, and endless sand dune safaris.',
    image: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1920&q=85',
    color: '#0b0d10',
  },
  {
    id: 'coorg',
    region: 'Western Ghats - Karnataka',
    title: 'Misty\nCoorg',
    subtitle: 'Coffee • Mist • Waterfalls',
    description:
      'Wake up to rolling morning mist over aromatic Arabica coffee estates, cascading waterfalls, and lush rainforest peaks.',
    image: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1920&q=85',
    color: '#0b0d10',
  },
  {
    id: 'ladakh',
    region: 'Trans-Himalayan Plateau',
    title: 'Ladakh\nHighlands',
    subtitle: 'Peaks • Lakes • Monasteries',
    description:
      'Cross the highest motorable mountain passes on Earth, ancient Buddhist cliff monasteries, and deep azure glacial lakes.',
    image: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1920&q=85',
    color: '#0b0d10',
  },
]

const EASE = 'cubic-bezier(0.76, 0, 0.18, 1)'

export default function Destinations({
  slides = GHUMMAKAD_SLIDES,
  autoPlay = true,
  interval = 4000,
  duration = 550,
}) {
  const navigate = useNavigate()
  const n = slides.length
  const [active, setActive] = useState(0)
  const [overlay, setOverlay] = useState(null)

  const sectionRef = useRef(null)
  const cardRefs = useRef(new Map())
  const prevRects = useRef(null)
  const busy = useRef(false)
  const timers = useRef([])
  const reduced = useRef(false)

  // Preload images + reduced motion handling
  useEffect(() => {
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    slides.forEach((s) => {
      const img = new Image()
      img.src = s.image
    })
    const t = timers.current
    return () => t.forEach(clearTimeout)
  }, [slides])

  const slide = slides[active]
  const cards = Array.from({ length: Math.max(n - 1, 0) }, (_, i) => slides[(active + 1 + i) % n])

  /* ---- Go to a slide with card-to-fullscreen expansion translation ---- */
  const goTo = useCallback(
    (target, direction = 'next') => {
      if (busy.current || n < 2 || target === active) return
      const section = sectionRef.current
      if (!section) return
      busy.current = true

      const sRect = section.getBoundingClientRect()

      // Snapshot card positions for the FLIP translation shift afterwards
      const snap = new Map()
      cardRefs.current.forEach((el, key) => el && snap.set(key, el.getBoundingClientRect()))
      prevRects.current = snap

      const el = cardRefs.current.get(slides[target].id)
      const r = direction === 'next' && el ? el.getBoundingClientRect() : null
      const from = r
        ? { top: r.top - sRect.top, left: r.left - sRect.left, width: r.width, height: r.height, radius: 20 }
        : { top: 0, left: 0, width: 0, height: sRect.height, radius: 0 }

      const ms = reduced.current ? 1 : duration
      setOverlay({ slide: slides[target], from, expanded: false, ms })
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setOverlay((o) => (o ? { ...o, expanded: true } : o)))
      )

      timers.current.push(
        setTimeout(() => {
          setActive(target)
          setOverlay(null)
          busy.current = false
        }, ms + 50)
      )
    },
    [active, n, slides, duration]
  )

  const next = useCallback(() => goTo((active + 1) % n, 'next'), [goTo, active, n])

  /* ---- Automatic Continuous Carousel Loop (No User Intervention Needed) ---- */
  useEffect(() => {
    if (!autoPlay) return
    const timer = setInterval(() => {
      if (!busy.current) {
        next()
      }
    }, interval)

    return () => clearInterval(timer)
  }, [next, autoPlay, interval])

  /* ---- FLIP: slide remaining cards smoothly into their new slots ---- */
  useLayoutEffect(() => {
    const before = prevRects.current
    if (!before) return
    prevRects.current = null
    if (reduced.current) return
    cardRefs.current.forEach((el, key) => {
      if (!el) return
      const now = el.getBoundingClientRect()
      const was = before.get(key)
      if (was) {
        const dx = was.left - now.left
        if (Math.abs(dx) > 1) {
          el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], {
            duration: 450,
            easing: EASE,
          })
        }
      } else {
        el.animate(
          [
            { opacity: 0, transform: 'translateX(70px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 450, easing: EASE, delay: 60, fill: 'backwards' }
        )
      }
    })
  }, [active])

  const lines = slide.title.split('\n')

  let overlayStyle = null
  if (overlay) {
    const f = overlay.from
    const geo = overlay.expanded
      ? { top: 0, left: 0, width: '100%', height: '100%', borderRadius: 0 }
      : { top: f.top, left: f.left, width: f.width, height: f.height, borderRadius: f.radius }
    overlayStyle = {
      ...geo,
      backgroundImage: `url(${overlay.slide.image})`,
      transition: `top ${overlay.ms}ms ${EASE}, left ${overlay.ms}ms ${EASE}, width ${overlay.ms}ms ${EASE}, height ${overlay.ms}ms ${EASE}, border-radius ${overlay.ms}ms ${EASE}`,
    }
  }

  return (
    <section
      ref={sectionRef}
      id="destinations"
      className="dsl relative isolation-isolate overflow-hidden select-none bg-[#0b0d10] text-white"
      aria-roledescription="carousel"
      aria-label="Explore Destinations"
    >
      <style>{CSS}</style>

      {/* ─── FULL-BLEED ACTIVE DESTINATION BACKGROUND ─── */}
      <div
        className="dsl-bg"
        style={{ backgroundImage: `url(${slide.image})` }}
        aria-hidden="true"
      />

      {/* ─── CINEMATIC VIGNETTE OVERLAYS (Ensures crisp contrast on both sides) ─── */}
      <div
        className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-r from-black/85 via-black/30 to-black/65"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-t from-black/75 via-transparent to-black/35"
        aria-hidden="true"
      />

      {/* ─── EXPANDING FLIP CARD OVERLAY LAYER ─── */}
      {overlay && <div className="dsl-overlay" style={overlayStyle} aria-hidden="true" />}

      {/* ─── ACTIVE DESTINATION LOCATION CONTENT (LEFT SIDE - ELEGANT EDITORIAL) ─── */}
      <div className={`dsl-text ${overlay ? 'is-leaving' : ''}`}>
        <div key={slide.id} className="dsl-text-in" aria-live="polite">
          <span className="dsl-dash" />
          <p className="dsl-kicker">{slide.region}</p>
          <h3 className="dsl-title">
            {lines.map((l, i) => (
              <span key={i} style={{ animationDelay: `${100 + i * 80}ms` }}>
                {l}
              </span>
            ))}
          </h3>
          <p className="dsl-desc">{slide.description}</p>
        </div>
      </div>

      {/* ─── PERSISTENT INVITATION HOOK (RIGHT SIDE - SINGLE LINE WITH ALL-ROUND SPACING) ─── */}
      <div className="dsl-hook z-10">
        <h2 className="dsl-hook-title font-sans">
          Plan in Seconds. <span className="text-[#FDF0D5]">Wander Without Limits.</span>
        </h2>
      </div>

      {/* ─── INTERACTIVE DESTINATION CARDS ROW (CLICK EXPANDS WITH FLIP TRANSLATION) ─── */}
      <ul className="dsl-cards">
        {cards.map((c) => (
          <li
            key={c.id}
            ref={(el) => {
              if (el) cardRefs.current.set(c.id, el)
              else cardRefs.current.delete(c.id)
            }}
            className="dsl-card-wrap"
            style={{ opacity: overlay && overlay.slide.id === c.id ? 0 : 1 }}
          >
            <button
              type="button"
              className="dsl-card group"
              onClick={() => goTo(slides.findIndex((s) => s.id === c.id), 'next')}
              aria-label={`Explore ${c.title.replace('\n', ' ')}`}
            >
              <span
                className="dsl-card-img"
                style={{ backgroundImage: `url(${c.image})` }}
              />
              <span className="dsl-card-info">
                <span className="dsl-card-kicker">
                  <i />
                  {c.region}
                </span>
                <span className="dsl-card-title">{c.title.replace('\n', ' ')}</span>
                <span className="text-[11px] text-[#F8E7BE]/80 font-sans font-normal mt-0.5 line-clamp-1 tracking-wide">
                  {c.subtitle}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ─── SCOPED DESTINATION SLIDER STYLES WITH CARD-TO-FULLSCREEN FLIP TRANSLATION ─── */
const CSS = `
.dsl {
  --dsl-pad: clamp(24px, 6vw, 96px);
  --dsl-accent: #F5B82E;
  --dsl-card-w: clamp(160px, 16vw, 240px);
  position: relative; isolation: isolate; overflow: hidden;
  width: 100%; height: 100vh; height: 100svh; min-height: 720px; max-height: 1200px;
  background: #0b0d10; color: #fff;
  font-family: inherit;
}
.dsl *, .dsl *::before, .dsl *::after { box-sizing: border-box; }
.dsl button { font: inherit; color: inherit; cursor: pointer; border: 0; background: none; padding: 0; }
.dsl button:focus-visible { outline: 2px solid var(--dsl-accent); outline-offset: 3px; }

.dsl-bg, .dsl-overlay { position: absolute; background-size: cover; background-position: center; }
.dsl-bg { inset: 0; z-index: 0; }
.dsl-overlay { z-index: 2; overflow: hidden; will-change: top, left, width, height; }

/* text (left side location content) */
.dsl-text {
  position: absolute;
  z-index: 4;
  left: var(--dsl-pad);
  top: 48%;
  transform: translateY(-50%);
  max-width: min(54vw, 760px);
  filter: drop-shadow(0 2px 10px rgba(0, 0, 0, 0.95)) drop-shadow(0 6px 28px rgba(0, 0, 0, 0.8));
}
.dsl-text.is-leaving {
  opacity: 0;
  transform: translateY(calc(-50% - 14px));
  transition: opacity .35s ease, transform .35s ease;
}
.dsl-text-in > * { animation: dsl-rise .7s cubic-bezier(.2,.7,.2,1) both; }
.dsl-text-in > .dsl-title { animation: none; }
.dsl-dash { display: block; width: 42px; height: 2.5px; background: #F8E7BE; margin-bottom: 16px; border-radius: 1px; }
.dsl-kicker { margin: 0 0 12px; font-size: 13px; sm:font-size: 14px; font-weight: 500; letter-spacing: 0.22em; text-transform: uppercase; color: #F8E7BE; opacity: 0.95; }
.dsl-title {
  margin: 0 0 20px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-weight: 500; text-transform: none; letter-spacing: -0.03em;
  font-size: clamp(3.4rem, 7.2vw, 6.2rem); line-height: 1.02;
  color: #ffffff;
}
.dsl-title span { display: block; animation: dsl-rise .75s cubic-bezier(.2,.7,.2,1) both; }
.dsl-desc { margin: 0; max-width: 580px; font-family: 'Plus Jakarta Sans', 'Inter', sans-serif; font-weight: 300; font-size: 16px; sm:font-size: 18px; line-height: 1.6; color: rgba(255,255,255,0.88); animation-delay: .2s !important; }

/* right-side hook - moved down, larger font covering more length */
.dsl-hook {
  position: absolute;
  z-index: 4;
  right: var(--dsl-pad);
  top: clamp(190px, 28vh, 300px);
  text-align: right;
  padding: 12px 0;
  margin: 0;
  pointer-events: none;
}
.dsl-hook-title {
  margin: 0;
  font-weight: 700;
  white-space: nowrap;
  letter-spacing: -0.02em;
  font-size: clamp(1.6rem, 2.6vw, 3.2rem);
  line-height: 1.15;
  color: #fff;
  filter: drop-shadow(0 4px 20px rgba(0, 0, 0, 0.95)) drop-shadow(0 2px 8px rgba(0, 0, 0, 0.9));
}

/* cards row */
.dsl-cards { position: absolute; z-index: 4; left: 48%; bottom: 45px; display: flex; gap: 18px; margin: 0; padding: 0; list-style: none; }
.dsl-card-wrap { flex: none; width: var(--dsl-card-w); will-change: transform; }
.dsl-card {
  position: relative; display: block; width: 100%; aspect-ratio: 0.68; overflow: hidden; border-radius: 20px; text-align: left;
  box-shadow: 0 20px 45px rgba(0,0,0,.5); border: 1.5px solid rgba(255,255,255,.15); transition: box-shadow .35s ease, transform .35s ease, border-color .35s ease;
}
.dsl-card:hover { transform: translateY(-8px); box-shadow: 0 28px 55px rgba(0,0,0,.65); border-color: rgba(245, 184, 46, 0.6); }
.dsl-card-img { position: absolute; inset: 0; background-size: cover; background-position: center; transition: transform .8s cubic-bezier(.2,.7,.2,1); }
.dsl-card:hover .dsl-card-img { transform: scale(1.08); }
.dsl-card::after { content: ""; position: absolute; inset: 0; background: linear-gradient(0deg, rgba(0, 0, 0, 0.8) 0%, rgba(0, 0, 0, 0.15) 55%, transparent 100%); }
.dsl-card-info { position: absolute; z-index: 1; left: 16px; right: 16px; bottom: 16px; display: flex; flex-direction: column; gap: 3px; }
.dsl-card-kicker { display: flex; align-items: center; gap: 6px; font-size: 9px; font-weight: 500; letter-spacing: 0.15em; text-transform: uppercase; color: #F8E7BE; opacity: 0.85; }
.dsl-card-kicker i { display: block; width: 10px; height: 1.5px; background: #F8E7BE; flex: none; border-radius: 1px; }
.dsl-card-title { font-family: 'Plus Jakarta Sans', sans-serif; font-size: clamp(1.05rem, 1.35vw, 1.35rem); line-height: 1.25; text-transform: none; letter-spacing: -0.01em; font-weight: 500; color: #fff; }

@keyframes dsl-rise { from { opacity: 0; transform: translateY(22px); } to { opacity: 1; transform: none; } }

/* tablet / mobile adjustments */
@media (max-width: 900px) {
  .dsl { --dsl-card-w: 135px; min-height: 720px; }
  .dsl-hook { display: none; }
  .dsl-text {
    top: clamp(100px, 16vh, 150px);
    bottom: auto;
    transform: none;
    max-width: calc(100% - 2 * var(--dsl-pad));
  }
  .dsl-text.is-leaving {
    transform: translateY(-10px);
  }
  .dsl-title { font-size: clamp(2.8rem, 11vw, 4.4rem); }
  .dsl-desc { font-size: 14px; }
  .dsl-cards { left: var(--dsl-pad); right: 0; bottom: 35px; gap: 12px; overflow-x: auto; padding-right: var(--dsl-pad); }
}

@media (prefers-reduced-motion: reduce) {
  .dsl *:not(.dsl-fill), .dsl *:not(.dsl-fill)::before, .dsl *:not(.dsl-fill)::after { animation-duration: .01ms !important; animation-delay: 0s !important; transition-duration: .01ms !important; }
}
`
