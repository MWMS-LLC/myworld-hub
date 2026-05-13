import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import HamburgerMenu from '../components/HamburgerMenu.jsx'
import Footer, { FOOTER_HQ_LINE } from '../components/Footer.jsx'
import { FloatingThought } from '../components/FloatingThought.jsx'
import floatingQuestionsCsv from '../data/FloatingQuestions.csv?raw'

const imageModules = import.meta.glob('../Images/{Cloud,Particle}*.{png,webp,jpg,jpeg}', { eager: true, import: 'default' })

/** Order matches mobile comp: Teen, Youth, Parents, Schools, 中文家长入口 */
const POPULATION_LINKS = [
  {
    key: 'teen',
    label: 'Teen',
    shortLabel: 'Teen',
    subtitle: 'school, friends, feelings',
    href: 'https://teen.myworldmysay.com',
    glow: '0 0 10px rgba(77, 212, 232, 0.45), 0 0 22px rgba(77, 212, 232, 0.16)',
    border: 'rgba(140, 230, 255, 0.65)',
    fill: 'radial-gradient(circle at 35% 30%, rgba(120, 230, 255, 0.55), rgba(40, 100, 160, 0.45) 60%, rgba(20, 40, 90, 0.5))',
    icon: '○'
  },
  {
    key: 'youth',
    label: 'Young Adults',
    shortLabel: 'Youth',
    subtitle: 'work, love, direction',
    href: 'https://youth.myworldmysay.com',
    glow: '0 0 10px rgba(110, 207, 142, 0.45), 0 0 22px rgba(110, 207, 142, 0.16)',
    border: 'rgba(160, 235, 180, 0.6)',
    fill: 'radial-gradient(circle at 35% 30%, rgba(140, 230, 170, 0.5), rgba(50, 120, 80, 0.45) 58%, rgba(15, 50, 40, 0.55))',
    icon: '⌒'
  },
  {
    key: 'parents',
    label: 'Parents',
    shortLabel: 'Parents',
    subtitle: 'listening, support, growth',
    href: 'https://parents.myworldmysay.com',
    glow: '0 0 10px rgba(232, 139, 184, 0.45), 0 0 22px rgba(232, 139, 184, 0.15)',
    border: 'rgba(255, 180, 210, 0.55)',
    fill: 'radial-gradient(circle at 35% 30%, rgba(240, 160, 200, 0.5), rgba(120, 60, 100, 0.45) 58%, rgba(40, 20, 50, 0.55))',
    icon: '♡'
  },
  {
    key: 'schools',
    label: 'Schools',
    shortLabel: 'School',
    subtitle: 'environment, belonging, care',
    href: 'https://schools.myworldmysay.com',
    glow: '0 0 10px rgba(91, 156, 240, 0.45), 0 0 22px rgba(91, 156, 240, 0.16)',
    border: 'rgba(160, 200, 255, 0.6)',
    fill: 'radial-gradient(circle at 35% 30%, rgba(140, 190, 255, 0.55), rgba(50, 90, 160, 0.48) 58%, rgba(20, 35, 80, 0.55))',
    icon: '▾'
  },
  {
    key: 'parents-cn',
    label: '中文家长入口',
    shortLabel: '中文',
    subtitle: '中文家长',
    href: 'https://parents-cn.myworldmysay.com/',
    glow: '0 0 11px rgba(240, 192, 96, 0.48), 0 0 24px rgba(240, 192, 96, 0.18)',
    border: 'rgba(255, 220, 160, 0.65)',
    fill: 'radial-gradient(circle at 35% 30%, rgba(255, 210, 140, 0.55), rgba(160, 100, 40, 0.45) 58%, rgba(50, 35, 15, 0.55))',
    icon: '◎'
  }
]

/** Desktop pentagon vertex order: top → clockwise from comp */
const CONSTELLATION_ORDER = ['teen', 'parents', 'parents-cn', 'schools', 'youth']

const CLOUD_COLORS = [
  'rgba(255, 160, 120, 0.35)',
  'rgba(200, 150, 255, 0.32)',
  'rgba(120, 200, 255, 0.30)',
  'rgba(182, 255, 220, 0.26)'
]

/** Desktop: left every `CLOUD_RELEASE_INTERVAL_DESKTOP_MS`; right lane offset by `CLOUD_DESKTOP_RIGHT_SPAWN_LAG_MS`. Mobile: faster cadence. */
const CLOUD_RELEASE_INTERVAL_DESKTOP_MS = 11600
const CLOUD_RELEASE_INTERVAL_MOBILE_MS = 3800
const CLOUD_DESKTOP_RIGHT_SPAWN_LAG_MS = 5600

/** Animation length must be ≥ spawn interval for the active breakpoint (avoids mid-rise removal). */
const cloudAnimMinMs = (mobile) => (mobile ? CLOUD_RELEASE_INTERVAL_MOBILE_MS : CLOUD_RELEASE_INTERVAL_DESKTOP_MS)

const CLOUD_MOOD_PRESETS = {
  soft: {
    /** One cloud’s rise animation length (`FloatingThought` + removal timer). Higher = slower motion. */
    durationDesktopMs: 12000,
    durationMobileMs: 4000,
    driftDesktop: 48,
    driftMobile: 16,
    /** Full width of the desktop cloud column (left grid cell), so the cloud art is not squeezed. */
    widthDesktop: 'min(100%, 1320px)',
    widthMobile: 'min(100%, min(96vw, 560px))',
    textSize: 14,
    textShadow:
      '0 0 22px rgba(4, 14, 32, 0.42), 0 0 52px rgba(150, 210, 255, 0.28), 0 0 2px rgba(255, 255, 255, 0.35)',
    particleOpacity: 0.48
  },
  balanced: {
    durationDesktopMs: 12000,
    durationMobileMs: 4000,
    driftDesktop: 58,
    driftMobile: 20,
    /** Full width of the desktop cloud column (left grid cell), so the cloud art is not squeezed. */
    widthDesktop: 'min(100%, 1320px)',
    widthMobile: 'min(100%, min(96vw, 560px))',
    textSize: 15,
    textShadow:
      '0 0 26px rgba(4, 14, 32, 0.48), 0 0 58px rgba(145, 205, 255, 0.32), 0 0 2px rgba(255, 255, 255, 0.38)',
    particleOpacity: 0.55
  },
  cinematic: {
    durationDesktopMs: 12200,
    durationMobileMs: 4100,
    driftDesktop: 72,
    driftMobile: 24,
    /** Full width of the desktop cloud column (left grid cell), so the cloud art is not squeezed. */
    widthDesktop: 'min(100%, 1320px)',
    widthMobile: 'min(100%, min(96vw, 560px))',
    textSize: 16,
    textShadow:
      '0 0 30px rgba(4, 14, 32, 0.52), 0 0 68px rgba(150, 215, 255, 0.36), 0 0 2px rgba(255, 255, 255, 0.42)',
    particleOpacity: 0.62
  }
}

const IMAGE_ASSETS = Object.entries(imageModules).map(([path, src]) => ({
  path: path.toLowerCase(),
  src
}))

const CLOUD_IMAGES = IMAGE_ASSETS.filter((item) => item.path.includes('cloud')).map((item) => item.src)
const PARTICLE_IMAGES = IMAGE_ASSETS.filter((item) => item.path.includes('particle')).map((item) => item.src)

const pickRandom = (arr) => {
  if (!arr || arr.length === 0) {
    return null
  }
  return arr[Math.floor(Math.random() * arr.length)]
}

const shuffleIndices = (n) => {
  const idx = Array.from({ length: n }, (_, i) => i)
  for (let i = idx.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[idx[i], idx[j]] = [idx[j], idx[i]]
  }
  return idx
}

/** Stem from glob path, e.g. ../Images/CloudYellow_1.png → cloudyellow_1 (spaces → underscores). */
const cloudStemFromPath = (globPath) => {
  const file = (globPath.split('/').pop() || '').toLowerCase()
  return file.replace(/\.(png|webp|jpe?g)$/i, '').replace(/\s+/g, '_')
}

/** Strip trailing _123 so CloudYellow_3 and CloudYellow_1 share a family bucket when needed. */
const cloudFamilyKey = (stem) => {
  let s = stem.toLowerCase()
  while (/_\d+$/.test(s)) {
    s = s.replace(/_\d+$/, '')
  }
  return s
}

/** Exact stem → urls; family key (e.g. cloudyellow) → all urls for that color series. */
const buildCloudStyleIndex = () => {
  const exact = new Map()
  const family = new Map()
  for (const item of IMAGE_ASSETS) {
    if (!item.path.includes('cloud')) {
      continue
    }
    const stem = cloudStemFromPath(item.path)
    if (!stem) {
      continue
    }
    if (!exact.has(stem)) {
      exact.set(stem, [])
    }
    exact.get(stem).push(item.src)
    const fam = cloudFamilyKey(stem)
    if (!family.has(fam)) {
      family.set(fam, [])
    }
    family.get(fam).push(item.src)
  }
  return { exact, family }
}

const CLOUD_STYLE_INDEX = buildCloudStyleIndex()

/** Several particles per cloud, varied sizes/positions (PNG or CSS fallback). */
/** Sprites biased toward the lower area so the gather animation reads as “rising from below”. */
const buildParticleSprites = () => {
  const count = 8 + Math.floor(Math.random() * 5)
  if (PARTICLE_IMAGES.length === 0) {
    return Array.from({ length: count }, (_, i) => ({
      id: `css-${i}-${Math.random().toString(16).slice(2)}`,
      kind: 'css',
      size: 18 + Math.random() * 78,
      topPct: 62 + Math.random() * 52,
      leftPct: 8 + Math.random() * 84,
      opacity: 0.28 + Math.random() * 0.55
    }))
  }
  return Array.from({ length: count }, (_, i) => ({
    id: `img-${i}-${Math.random().toString(16).slice(2)}`,
    kind: 'img',
    src: PARTICLE_IMAGES[Math.floor(Math.random() * PARTICLE_IMAGES.length)],
    size: 42 + Math.random() * 180,
    topPct: 55 + Math.random() * 58,
    leftPct: 5 + Math.random() * 90,
    opacity: 0.38 + Math.random() * 0.52,
    rotate: Math.random() * 360
  }))
}

/** Mobile: two lanes; horizontal drift (px) feeds `floatingThoughtLife` — subtle arc left/right per lane. */
const CLOUD_ALT_COLUMNS = [
  { leftPercentMobile: 38, verticalOffset: 12, driftBias: -10 },
  { leftPercentMobile: 54, verticalOffset: 28, driftBias: 10 }
]

/** Desktop: two parallel systems (left / right half of the cloud area) so rising clouds stay in separate columns. */
const CLOUD_DESKTOP_SYSTEMS = {
  left: { leftPercent: 43, verticalOffset: 10, driftBias: -38 },
  right: { leftPercent: 51, verticalOffset: 20, driftBias: 38 }
}

/** Removal uses `expiresAt` so adding/rendering never resets another cloud’s timer. */
const parseCsvLine = (line) => {
  const parts = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]

    if (char === '"' && line[i + 1] === '"') {
      current += '"'
      i += 1
    } else if (char === '"') {
      inQuotes = !inQuotes
    } else if (char === ',' && !inQuotes) {
      parts.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }

  parts.push(current.trim())
  return parts
}

const parseQuestionsCsv = (csvText) => {
  const rows = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (rows.length < 2) {
    return []
  }

  const parsed = []

  for (let i = 1; i < rows.length; i += 1) {
    const [population, blockCode, category, cloudStyle, questionText] = parseCsvLine(rows[i])
    if (!population || !blockCode || !questionText) {
      continue
    }

    parsed.push({
      id: `${population}-${blockCode}-${i}`,
      population: population.toLowerCase(),
      blockCode,
      category: category || '',
      cloudStyle: cloudStyle || '',
      questionText
    })
  }

  return parsed
}

const pickCloudImageForStyle = (cloudStyle) => {
  if (!cloudStyle || CLOUD_IMAGES.length === 0) {
    return null
  }
  const stem = cloudStyle.trim().toLowerCase().replace(/\s+/g, '_')
  const { exact, family } = CLOUD_STYLE_INDEX

  const exactMatches = exact.get(stem)
  if (exactMatches?.length) {
    return pickRandom(exactMatches)
  }

  const famKey = cloudFamilyKey(stem)
  const familyMatches = family.get(famKey)
  if (familyMatches?.length) {
    return pickRandom(familyMatches)
  }

  const compact = stem.replace(/_/g, '')
  const loose = []
  for (const item of CLOUD_IMAGES) {
    const s = String(item).toLowerCase()
    if (s.includes(compact) || (famKey.length > 4 && s.includes(famKey))) {
      loose.push(item)
    }
  }
  if (loose.length > 0) {
    return pickRandom(loose)
  }

  const words = stem.split(/[_\s]+/).filter((w) => w.length > 3)
  const byWord = []
  for (const item of CLOUD_IMAGES) {
    const s = String(item).toLowerCase()
    if (words.some((w) => s.includes(w))) {
      byWord.push(item)
    }
  }
  return pickRandom(byWord.length > 0 ? byWord : CLOUD_IMAGES)
}

function CqGymTagline() {
  return (
    <>
      What you say shapes the
      <br />
      next moment and your life.
    </>
  )
}

const MOBILE_MQ = '(max-width: 767px)'

const Landing = () => {
  const allQuestions = useMemo(() => parseQuestionsCsv(floatingQuestionsCsv), [])
  const [clouds, setClouds] = useState([])
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(MOBILE_MQ).matches
  )
  const cloudMood = useMemo(() => {
    const mood = new URLSearchParams(window.location.search).get('mood')?.toLowerCase()
    if (mood && CLOUD_MOOD_PRESETS[mood]) {
      return mood
    }
    return 'balanced'
  }, [])
  const moodPreset = useMemo(() => CLOUD_MOOD_PRESETS[cloudMood], [cloudMood])

  const cloudReleaseSeqRef = useRef(0)
  const cloudReleaseBootRef = useRef(false)
  const cloudRightPeriodicRef = useRef(null)
  /** When `isMobile` or question count changes, scheduler re-boots initial clouds (not on callback identity churn). */
  const cloudLayoutKeyRef = useRef(null)
  /** Shuffled visit order so every row gets a turn before repeats; cursor walks the ring. */
  const questionPickOrderRef = useRef([])
  const questionPickCursorRef = useRef(0)

  /** Keeps interval effect from re-subscribing when only this callback’s identity changes. */
  const tryAppendCloudRef = useRef(null)

  useEffect(() => {
    questionPickOrderRef.current = shuffleIndices(allQuestions.length)
    questionPickCursorRef.current = 0
  }, [allQuestions.length])

  const tryAppendCloud = useCallback(
    (prevClouds, side) => {
      const usedIds = new Set(prevClouds.map((cloud) => cloud.question.id))
      const usedTexts = new Set(
        prevClouds.map((cloud) => cloud.question.questionText.trim().toLowerCase())
      )
      const isEligible = (q) =>
        !usedIds.has(q.id) && !usedTexts.has(q.questionText.trim().toLowerCase())

      let order = questionPickOrderRef.current
      if (order.length !== allQuestions.length) {
        order = shuffleIndices(allQuestions.length)
        questionPickOrderRef.current = order
      }

      const n = order.length
      let picked = null
      if (n > 0) {
        const cursor = questionPickCursorRef.current % n
        for (let step = 0; step < n; step += 1) {
          const k = (cursor + step) % n
          const q = allQuestions[order[k]]
          if (isEligible(q)) {
            picked = q
            questionPickCursorRef.current = (k + 1) % n
            break
          }
        }
      }

      if (!picked) {
        let pool = allQuestions.filter(isEligible)
        if (pool.length === 0) {
          pool = allQuestions.filter((q) => !usedTexts.has(q.questionText.trim().toLowerCase()))
        }
        if (pool.length === 0) {
          pool = [...allQuestions]
        }
        picked = pickRandom(pool)
        questionPickOrderRef.current = shuffleIndices(allQuestions.length)
        questionPickCursorRef.current = 0
      }
      const nextId = `${Date.now()}-${Math.random().toString(16).slice(2)}`

      let slot
      if (isMobile) {
        const col = CLOUD_ALT_COLUMNS[side === 'left' ? 0 : 1]
        slot = {
          side,
          leftPercent: col.leftPercentMobile,
          driftBias: col.driftBias,
          verticalOffset: 0
        }
      } else {
        const sys = CLOUD_DESKTOP_SYSTEMS[side]
        slot = { side, leftPercent: sys.leftPercent, driftBias: sys.driftBias, verticalOffset: sys.verticalOffset }
      }

      const driftX = slot.driftBias || 0

      const baseDurationMs = isMobile ? moodPreset.durationMobileMs : moodPreset.durationDesktopMs
      const durationMs = Math.max(cloudAnimMinMs(isMobile), baseDurationMs)
      const animationDelayMs = 0
      const createdAt = Date.now()
      /** Slight lag after keyframes end so unmount never cuts the last frame vs timer skew. */
      const expiresAt = createdAt + durationMs + 360

      return [
        ...prevClouds,
        {
          id: nextId,
          side: slot.side,
          createdAt,
          expiresAt,
          question: picked,
          leftPercent: slot.leftPercent,
          verticalOffset: slot.verticalOffset,
          driftX,
          durationMs,
          animationDelayMs,
          color: CLOUD_COLORS[Math.floor(Math.random() * CLOUD_COLORS.length)],
          cloudImage: pickCloudImageForStyle(picked.cloudStyle) || (CLOUD_IMAGES.length > 0 ? CLOUD_IMAGES[Math.floor(Math.random() * CLOUD_IMAGES.length)] : null),
          particleSprites: buildParticleSprites()
        }
      ]
    },
    [allQuestions, isMobile, moodPreset]
  )

  tryAppendCloudRef.current = tryAppendCloud

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ)
    const sync = () => setIsMobile(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  /**
   * Cloud spawn clock must NOT depend on `tryAppendCloud` identity — when that callback was in the
   * dependency array, any identity change tore down `setInterval`/`setTimeout` and reset the 10s
   * desktop tick, so the first tick could be delayed indefinitely under re-renders. Boot also
   * stayed true, so the initial spawn never ran again. We only re-run this effect when breakpoint
   * or question count changes; picks always use `tryAppendCloudRef.current`.
   */
  useEffect(() => {
    if (allQuestions.length === 0) {
      cloudReleaseBootRef.current = false
      return undefined
    }

    const layoutKey = `${isMobile ? 'm' : 'd'}-${allQuestions.length}`
    if (cloudLayoutKeyRef.current !== layoutKey) {
      cloudLayoutKeyRef.current = layoutKey
      cloudReleaseBootRef.current = false
    }

    const append = (prev, side) => tryAppendCloudRef.current(prev, side)

    if (!cloudReleaseBootRef.current) {
      cloudReleaseBootRef.current = true
      if (isMobile) {
        cloudReleaseSeqRef.current = 0
        setClouds(() => {
          const empty = []
          cloudReleaseSeqRef.current += 1
          const side = cloudReleaseSeqRef.current % 2 === 1 ? 'left' : 'right'
          return append(empty, side)
        })
      } else {
        setClouds(() => {
          const empty = []
          const withLeft = append(empty, 'left')
          return append(withLeft, 'right')
        })
      }
    }

    if (isMobile) {
      const releaseMobile = () => {
        setClouds((prev) => {
          cloudReleaseSeqRef.current += 1
          const side = cloudReleaseSeqRef.current % 2 === 1 ? 'left' : 'right'
          return append(prev, side)
        })
      }
      const intervalId = window.setInterval(releaseMobile, CLOUD_RELEASE_INTERVAL_MOBILE_MS)
      return () => window.clearInterval(intervalId)
    }

    const tickLeft = () => setClouds((prev) => append(prev, 'left'))
    const tickRight = () => setClouds((prev) => append(prev, 'right'))

    const leftId = window.setInterval(tickLeft, CLOUD_RELEASE_INTERVAL_DESKTOP_MS)

    const rightKickoffId = window.setTimeout(() => {
      tickRight()
      cloudRightPeriodicRef.current = window.setInterval(tickRight, CLOUD_RELEASE_INTERVAL_DESKTOP_MS)
    }, CLOUD_DESKTOP_RIGHT_SPAWN_LAG_MS)

    return () => {
      window.clearInterval(leftId)
      window.clearTimeout(rightKickoffId)
      if (cloudRightPeriodicRef.current != null) {
        window.clearInterval(cloudRightPeriodicRef.current)
        cloudRightPeriodicRef.current = null
      }
    }
  }, [allQuestions.length, isMobile])

  useEffect(() => {
    if (clouds.length === 0) {
      return undefined
    }

    const expireTimers = clouds.map((cloud) => {
      const expiresAt = cloud.expiresAt ?? cloud.createdAt + cloud.durationMs
      const delayMs = Math.max(40, expiresAt - Date.now())
      return window.setTimeout(() => {
        setClouds((prev) => prev.filter((item) => item.id !== cloud.id))
      }, delayMs)
    })

    return () => {
      expireTimers.forEach((id) => window.clearTimeout(id))
    }
  }, [clouds])

  const getQuestionUrl = (question) => `https://${question.population}.myworldmysay.com/block/${question.blockCode}`

  const linkByKey = useMemo(() => Object.fromEntries(POPULATION_LINKS.map((l) => [l.key, l])), [])

  return (
    <div className="landing-root" style={styles.container}>
      <HamburgerMenu />

      {!isMobile ? (
        <div className="landing-desktop-grid" style={styles.desktopGrid}>
          <div style={styles.leftColumn}>
            <div style={styles.leftColumnCloudShell}>
              <div
                className="landing-cloud-field landing-cloud-field--desktop-left landing-cloud-field--desktop-dual"
                style={styles.cloudFieldDesktopHost}
                dir="ltr"
              >
                <div style={styles.cloudDesktopDualRow}>
                  {(['left', 'right']).map((system) => (
                    <div
                      key={system}
                      style={{
                        ...styles.cloudFieldHalf,
                        transform: system === 'left' ? 'translateX(0.35in)' : 'translateX(calc(-0.35in - 1in))'
                      }}
                    >
                      <div style={styles.cloudField}>
                        {clouds
                          .filter((c) => c.side === system)
                          .map((cloud) => (
                            <FloatingThought
                              key={cloud.id}
                              href={getQuestionUrl(cloud.question)}
                              questionText={cloud.question.questionText}
                              cloudImageSrc={cloud.cloudImage}
                              cloudTint={cloud.color}
                              particleSprites={cloud.particleSprites}
                              durationMs={cloud.durationMs}
                              animationDelayMs={cloud.animationDelayMs ?? 0}
                              driftXPx={cloud.driftX}
                              isMobile={false}
                              leftPercent={cloud.leftPercent}
                              verticalOffsetPct={cloud.verticalOffset}
                              anchorBottom="-520px"
                              width={moodPreset.widthDesktop}
                              desktopWideCloudSlot
                              textSizePx={Math.max(12, moodPreset.textSize - 1)}
                              textShadow={moodPreset.textShadow}
                              particleOpacity={moodPreset.particleOpacity}
                              anchorShiftX={system === 'left' ? '-2.1rem' : '-0.9rem'}
                            />
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div style={styles.rightColumnTop}>
            <div style={styles.logoContainer}>
              <div style={styles.logoText}>My World My Say</div>
              <div style={styles.logoGlow}></div>
            </div>
            <div style={styles.taglineContainer}>
              <div style={styles.mainTagline}>Your voice matters.</div>
            </div>
            <h2 style={styles.chooseSpaceHeaderRight}>Choose your space</h2>

            <div className="landing-constellation" style={styles.constellationWrap}>
              <svg className="landing-constellation-svg" viewBox="0 0 360 360" aria-hidden="true">
                <polygon
                  className="landing-constellation-ring"
                  points="180,28 308,118 260,268 100,268 52,118"
                  fill="none"
                />
              </svg>
              {CONSTELLATION_ORDER.map((key, i) => {
                const pop = linkByKey[key]
                if (!pop) {
                  return null
                }
                const positions = [
                  { top: '0%', left: '50%', transform: 'translate(-50%, 0)' },
                  { top: '22%', right: '0%', transform: 'translate(0, 0)' },
                  { bottom: '8%', right: '12%', transform: 'translate(0, 0)' },
                  { bottom: '8%', left: '12%', transform: 'translate(0, 0)' },
                  { top: '22%', left: '0%', transform: 'translate(0, 0)' }
                ]
                const pos = positions[i] || positions[0]
                return (
                  <a
                    key={pop.key}
                    href={pop.href}
                    style={{
                      ...styles.constellationOrb,
                      ...pos,
                      boxShadow: pop.glow,
                      borderColor: pop.border,
                      background: pop.fill
                    }}
                    className="btn-hover landing-orb"
                    title={pop.label}
                  >
                    <span style={styles.orbIcon}>{pop.icon}</span>
                    <span style={styles.orbLabel}>{pop.shortLabel}</span>
                  </a>
                )
              })}
            </div>
          </div>

          <div style={styles.leftPollCallout} className="landing-poll-callout">
            <p style={styles.leftPollCalloutTitle}>Questions, Voices, Connection</p>
            <p style={styles.leftPollCalloutSubtitle}>All are anonymous polls. You&apos;ll see how others feel too.</p>
          </div>

          <div style={styles.rightColumnBottom}>
            <a
              href="https://cqgym.com"
              style={styles.cqGymCard}
              className="landing-cq-card landing-cq-card--desktop btn-hover"
            >
              <div style={styles.cqGymAtom} aria-hidden="true">
                <span className="cq-orbit cq-orbit-a" />
                <span className="cq-orbit cq-orbit-b" />
              </div>
              <div style={styles.cqGymCopy}>
                <div style={styles.cqGymTitle}>CQ Gym</div>
                <div style={styles.cqGymTagline}>
                  <CqGymTagline />
                </div>
              </div>
            </a>
          </div>

          <div style={styles.landingLegalFootnote} className="landing-legal-footnote">
            {FOOTER_HQ_LINE}
          </div>
        </div>
      ) : (
        <div className="landing-mobile-stack" style={styles.mobileStack}>
          <div style={styles.mobileHeaderBlock}>
            <div style={styles.logoContainer}>
              <div style={styles.logoText}>My World My Say</div>
              <div style={styles.logoGlow}></div>
            </div>
            <div style={styles.mainTagline}>Your voice matters.</div>
          </div>

          <h2 style={styles.chooseSpaceHeaderMobile}>Choose your space</h2>

          <div style={styles.mobileOrbRow}>
            {POPULATION_LINKS.map((pop) => (
              <a
                key={pop.key}
                href={pop.href}
                data-pop={pop.key}
                style={styles.mobileOrb}
                className="btn-hover landing-mobile-orb"
                title={pop.label}
              >
                <span style={styles.mobileOrbIcon}>{pop.icon}</span>
                <span style={styles.mobileOrbLabel}>{pop.shortLabel}</span>
              </a>
            ))}
          </div>

          <p style={styles.mobilePollHint}>All are anonymous polls. You&apos;ll see how others feel too.</p>

          <a href="https://cqgym.com" style={styles.cqGymCardMobile} className="landing-cq-card btn-hover">
            <div style={styles.cqGymAtomSmall} aria-hidden="true">
              <span className="cq-orbit cq-orbit-a" />
              <span className="cq-orbit cq-orbit-b" />
            </div>
            <div style={styles.cqGymCopy}>
              <div style={styles.cqGymTitleMobile}>CQ Gym</div>
              <div style={styles.cqGymTagline}>
                <CqGymTagline />
              </div>
            </div>
          </a>

          <div className="landing-cloud-field landing-cloud-field--mobile" style={styles.mobileCloudField}>
            {clouds.map((cloud) => (
              <FloatingThought
                key={cloud.id}
                href={getQuestionUrl(cloud.question)}
                questionText={cloud.question.questionText}
                cloudImageSrc={cloud.cloudImage}
                cloudTint={cloud.color}
                particleSprites={cloud.particleSprites}
                durationMs={cloud.durationMs}
                animationDelayMs={cloud.animationDelayMs ?? 0}
                driftXPx={cloud.driftX}
                isMobile
                leftPercent={cloud.leftPercent}
                verticalOffsetPct={0}
                anchorBottom="-72px"
                width={moodPreset.widthMobile}
                textSizePx={moodPreset.textSize}
                textShadow={moodPreset.textShadow}
                particleOpacity={moodPreset.particleOpacity}
              />
            ))}
          </div>
        </div>
      )}

      <Footer omitHqLine />
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    backgroundColor: '#050810',
    backgroundImage: `
      radial-gradient(ellipse 100% 70% at 15% 35%, rgba(40, 70, 140, 0.35), transparent 55%),
      radial-gradient(ellipse 80% 60% at 85% 20%, rgba(90, 50, 120, 0.22), transparent 50%),
      linear-gradient(180deg, #04060f 0%, #0a1024 45%, #060812 100%)
    `,
    position: 'relative',
    overflowX: 'clip',
    overflowY: 'visible',
    padding: '20px',
    paddingBottom: 'clamp(28px, 5vh, 56px)'
  },

  desktopGrid: {
    marginTop: 'clamp(44px, 6vh, 56px)',
    width: '100%',
    maxWidth: '1240px',
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1.34fr) minmax(0, 0.66fr)',
    gridTemplateRows: 'auto auto auto',
    rowGap: 'clamp(8px, 1.2vh, 16px)',
    columnGap: 'clamp(14px, 2.2vw, 28px)',
    alignItems: 'start',
    position: 'relative',
    overflow: 'visible'
  },

  leftColumn: {
    gridColumn: 1,
    gridRow: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    position: 'relative',
    minWidth: 0,
    paddingTop: '8px',
    zIndex: 4,
    pointerEvents: 'none',
    overflow: 'visible'
  },

  /** Tall enough for rising clouds; overflow visible so bottoms aren’t clipped (overflow-x:hidden on root forces y:auto). */
  leftColumnCloudShell: {
    position: 'relative',
    flex: '0 0 auto',
    width: '100%',
    minHeight: 'clamp(420px, 58vh, 860px)',
    height: 'clamp(420px, 58vh, 860px)',
    overflow: 'visible',
    pointerEvents: 'none'
  },

  /** Lives only in the left grid column so clouds never share horizontal (X) space with the constellation. */
  cloudFieldDesktopHost: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    zIndex: 1,
    pointerEvents: 'none',
    transform: 'translateX(calc(-6rem + 1.3in - 0.325in))'
  },

  cloudDesktopDualRow: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    gap: 'clamp(10px, 1.5vw, 24px)',
    pointerEvents: 'none'
  },

  cloudFieldHalf: {
    position: 'relative',
    flex: '1 1 50%',
    minWidth: 0,
    height: '100%',
    pointerEvents: 'none'
  },

  cloudField: {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    overflow: 'visible'
  },

  /** Centered in column 1 so it reads with the dual cloud strip, not flush with the left lane only. */
  leftPollCallout: {
    gridColumn: 1,
    gridRow: 2,
    alignSelf: 'center',
    justifySelf: 'center',
    marginLeft: 0,
    marginTop: 0,
    marginBottom: 0,
    width: 'fit-content',
    maxWidth: 'min(420px, 100%)',
    zIndex: 10,
    pointerEvents: 'auto',
    padding: '10px 12px',
    borderRadius: '12px',
    backgroundColor: 'rgba(5, 10, 22, 0.72)',
    border: '1px solid rgba(255, 255, 255, 0.08)'
  },

  leftPollCalloutTitle: {
    fontSize: 'clamp(18px, 2.2vw, 24px)',
    fontWeight: '700',
    color: '#f0a060',
    textShadow: '0 0 24px rgba(240, 160, 96, 0.45)',
    marginBottom: '8px',
    letterSpacing: '0.02em'
  },

  leftPollCalloutSubtitle: {
    fontSize: '13px',
    lineHeight: 1.5,
    color: 'rgba(235, 242, 255, 0.82)'
  },

  rightColumnTop: {
    gridColumn: 2,
    gridRow: 1,
    textAlign: 'center',
    paddingTop: 'clamp(4px, 1vh, 24px)',
    position: 'relative',
    zIndex: 4,
    minWidth: 0
  },

  rightColumnBottom: {
    gridColumn: 2,
    gridRow: 2,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 0,
    zIndex: 4,
    pointerEvents: 'auto'
  },

  landingLegalFootnote: {
    gridColumn: '1 / -1',
    gridRow: 3,
    justifySelf: 'center',
    width: '100%',
    maxWidth: 'min(720px, 94vw)',
    textAlign: 'center',
    fontSize: '12px',
    lineHeight: 1.45,
    color: 'rgba(255, 255, 255, 0.82)',
    padding: '10px 12px 0',
    marginTop: 'clamp(4px, 0.8vh, 10px)',
    borderTop: '1px solid rgba(255, 255, 255, 0.12)'
  },

  logoContainer: {
    position: 'relative',
    marginBottom: '6px',
    zIndex: 4,
    isolation: 'isolate'
  },

  logoText: {
    position: 'relative',
    zIndex: 1,
    fontSize: 'clamp(28px, 3.6vw, 40px)',
    fontWeight: 'bold',
    color: '#FFFFFF',
    textShadow:
      '0 0 12px rgba(255, 255, 255, 0.35), 0 0 24px rgba(78, 205, 196, 0.75), 0 0 48px rgba(78, 205, 196, 0.45), 0 0 80px rgba(45, 125, 122, 0.35)',
    animation: 'logoFloat 3s ease-in-out infinite'
  },

  logoGlow: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: '120%',
    height: '160%',
    background:
      'radial-gradient(ellipse 70% 55% at 50% 45%, rgba(78, 205, 196, 0.38) 0%, rgba(45, 125, 122, 0.18) 42%, transparent 68%)',
    filter: 'blur(18px)',
    zIndex: 0,
    pointerEvents: 'none'
  },

  taglineContainer: {
    marginBottom: '6px'
  },

  mainTagline: {
    fontSize: 'clamp(18px, 2.2vw, 26px)',
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    letterSpacing: '0.04em'
  },

  chooseSpaceHeaderRight: {
    fontSize: 'clamp(20px, 2.4vw, 28px)',
    fontWeight: 'bold',
    color: 'white',
    marginTop: '10px',
    marginBottom: '12px',
    letterSpacing: '0.06em'
  },

  constellationWrap: {
    position: 'relative',
    width: 'min(322px, 96%)',
    height: 'min(322px, 44vw)',
    margin: '0 auto 10px'
  },

  constellationOrb: {
    position: 'absolute',
    width: '114px',
    height: '114px',
    borderRadius: '50%',
    border: '2px solid',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textDecoration: 'none',
    color: '#fff',
    zIndex: 2,
    isolation: 'isolate'
  },

  orbIcon: {
    fontSize: '24px',
    lineHeight: 1,
    marginBottom: '4px',
    opacity: 0.95
  },

  orbLabel: {
    fontSize: '15px',
    fontWeight: '700',
    textShadow: '0 1px 6px rgba(0,0,0,0.45)'
  },

  cqGymCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 16px',
    borderRadius: '16px',
    background: 'linear-gradient(145deg, rgba(12, 22, 44, 0.92), rgba(8, 14, 30, 0.96))',
    border: '1px solid rgba(77, 212, 232, 0.25)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.45)',
    textDecoration: 'none',
    maxWidth: 'min(260px, 92vw)',
    width: 'fit-content',
    marginTop: 0,
    marginLeft: 'auto',
    marginRight: 'auto',
    marginBottom: 0,
    textAlign: 'center'
  },

  cqGymCopy: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '6px',
    width: '100%',
    maxWidth: '220px'
  },

  cqGymAtom: {
    position: 'relative',
    width: '52px',
    height: '52px',
    flexShrink: 0
  },

  cqGymTitle: {
    fontSize: '20px',
    fontWeight: '800',
    color: '#6ee7d8',
    letterSpacing: '0.04em',
    textAlign: 'center',
    lineHeight: 1.15
  },

  cqGymTitleMobile: {
    fontSize: '18px',
    fontWeight: '800',
    color: '#6ee7d8',
    letterSpacing: '0.04em',
    textAlign: 'center',
    lineHeight: 1.15
  },

  cqGymTagline: {
    fontSize: '11px',
    lineHeight: 1.45,
    color: 'rgba(180, 235, 228, 0.88)',
    textAlign: 'center',
    textWrap: 'balance'
  },

  mobileStack: {
    width: '100%',
    maxWidth: 'min(640px, 100%)',
    marginTop: 'clamp(40px, 8vh, 56px)',
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    paddingBottom: 'clamp(16px, 4vh, 28px)',
    overflow: 'visible'
  },

  mobileHeaderBlock: {
    textAlign: 'center',
    marginBottom: '8px'
  },

  chooseSpaceHeaderMobile: {
    fontSize: '22px',
    fontWeight: 'bold',
    color: 'white',
    marginTop: '12px',
    marginBottom: '14px',
    letterSpacing: '0.04em'
  },

  mobileOrbRow: {
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    gap: '10px',
    width: '100%',
    padding: '0 4px',
    flexWrap: 'nowrap',
    overflowX: 'auto',
    WebkitOverflowScrolling: 'touch'
  },

  mobileOrb: {
    flex: '0 0 auto',
    width: '58px',
    height: '58px',
    borderRadius: '50%',
    border: '2px solid',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textDecoration: 'none',
    color: '#fff'
  },

  mobileOrbIcon: {
    fontSize: '15px',
    lineHeight: 1,
    marginBottom: '2px'
  },

  mobileOrbLabel: {
    fontSize: '10px',
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 1.1,
    maxWidth: '54px',
    textShadow: '0 1px 4px rgba(0,0,0,0.5)'
  },

  mobilePollHint: {
    fontSize: '12px',
    color: 'rgba(220, 230, 255, 0.78)',
    textAlign: 'center',
    marginTop: '12px',
    marginBottom: '8px',
    padding: '0 12px',
    lineHeight: 1.45
  },

  /** Mobile strip: net horizontal nudge in `in` (matches desktop host math where possible). */
  mobileCloudField: {
    position: 'relative',
    alignSelf: 'stretch',
    width: '100%',
    minHeight: 'clamp(240px, 34vh, 420px)',
    marginTop: '4px',
    marginBottom: '12px',
    overflow: 'visible',
    paddingBottom: 'min(14vh, 120px)',
    transform: 'translateX(0.175in)'
  },

  cqGymCardMobile: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 16px',
    borderRadius: '14px',
    background: 'linear-gradient(145deg, rgba(12, 22, 44, 0.92), rgba(8, 14, 30, 0.96))',
    border: '1px solid rgba(77, 212, 232, 0.25)',
    boxShadow: '0 8px 28px rgba(0, 0, 0, 0.4)',
    textDecoration: 'none',
    alignSelf: 'center',
    marginTop: 'clamp(4px, 1.2vh, 14px)',
    marginBottom: 'clamp(6px, 1.5vh, 14px)',
    maxWidth: 'min(260px, 94%)',
    width: 'fit-content',
    textAlign: 'center'
  },

  cqGymAtomSmall: {
    position: 'relative',
    width: '44px',
    height: '44px',
    flexShrink: 0
  }
}

export default Landing
