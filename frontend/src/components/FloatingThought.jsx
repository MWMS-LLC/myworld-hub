import React from 'react'
import './FloatingThought.css'

/**
 * Cloud bitmaps include lots of transparent padding; `.floating-thought__cloud-slot`
 * clips that dead band so `.floating-thought__unit` matches visible art + overlay.
 * Only `.floating-thought` is animated.
 */
export function FloatingThought({
  href,
  questionText,
  cloudImageSrc,
  cloudTint,
  particleSprites,
  durationMs,
  animationDelayMs = 0,
  driftXPx,
  isMobile,
  leftPercent,
  verticalOffsetPct,
  anchorBottom,
  width,
  textSizePx,
  particleOpacity,
  /** Added to `translateX(calc(-50% + …))` on the anchor (e.g. `-1in` to shift the whole cloud left). */
  anchorShiftX,
  /** Desktop dual columns: full-width cloud slot so art is not cropped to the narrow 50% / 660px slot. */
  desktopWideCloudSlot = false
}) {
  const topDesktop = `${10 + (verticalOffsetPct || 0)}%`
  const shift = anchorShiftX ?? '0px'

  return (
    <a
      href={href}
      className="floating-thought-anchor"
      style={{
        position: 'absolute',
        bottom: anchorBottom,
        left: `${leftPercent}%`,
        transform: `translateX(calc(-50% + ${shift}))`,
        ...(isMobile ? {} : { top: topDesktop }),
        width,
        zIndex: 2,
        pointerEvents: 'auto',
        textDecoration: 'none',
        color: '#fff'
      }}
      aria-label={`Open question block: ${questionText}`}
    >
      <div
        className={`floating-thought${isMobile ? ' floating-thought--mobile' : ''}${
          !isMobile && desktopWideCloudSlot ? ' floating-thought--desktop-wide-cloud' : ''
        }`}
        style={{
          ['--ft-dur']: `${durationMs}ms`,
          ['--ft-anim-delay']: `${animationDelayMs}ms`,
          ['--ft-drift']: `${driftXPx}px`,
          ['--ft-p-op']: String(particleOpacity),
          ...(isMobile ? { ['--ft-rise-positive-scale']: '0.38' } : {})
        }}
      >
        <div className="floating-thought__mist" aria-hidden>
          {(particleSprites || []).map((p) =>
            p.kind === 'img' ? (
              <span
                key={p.id}
                className="floating-thought__speck"
                style={{
                  top: `${p.topPct}%`,
                  left: `${p.leftPct}%`,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  opacity: p.opacity
                }}
              >
                <img src={p.src} alt="" draggable={false} />
              </span>
            ) : (
              <span
                key={p.id}
                className="floating-thought__speck"
                style={{
                  top: `${p.topPct}%`,
                  left: `${p.leftPct}%`,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  opacity: p.opacity
                }}
              >
                <span className="floating-thought__speck-dot" />
              </span>
            )
          )}
        </div>

        <div className="floating-thought__unit">
          <div className="floating-thought__cloud-slot">
            {cloudImageSrc ? (
              <img src={cloudImageSrc} alt="" className="floating-thought__cloud" draggable={false} />
            ) : (
              <div
                className="floating-thought__cloud floating-thought__cloud--gradient"
                style={{ ['--ft-tint']: cloudTint }}
                aria-hidden
              />
            )}
          </div>
          <p
            className="floating-thought__line"
            style={{
              fontSize: isMobile
                ? `clamp(14px, calc(${textSizePx}px + 0.55vw), 20px)`
                : `clamp(9px, calc(${Math.max(10, textSizePx - 4)}px + 0.1vw), ${Math.max(11, textSizePx - 2)}px)`
            }}
          >
            <em className="floating-thought__line-inner" style={{ fontStyle: 'italic', fontWeight: 400 }}>
              {questionText}
            </em>
          </p>
        </div>
      </div>
    </a>
  )
}
