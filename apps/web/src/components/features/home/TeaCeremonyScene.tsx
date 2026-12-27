'use client'

/**
 * Teapot, stream and cup drawn in ONE SVG so they share a coordinate system:
 * the spout stays above the cup at every screen size.
 *
 * Everything is driven by scroll progress (not one-shot animations) so the
 * scene also plays correctly backwards when the user scrolls up.
 */

import { motion, useTransform, type MotionValue } from 'framer-motion'

/** Pouring lip in scene coordinates. The pot is drawn with its lip at (0, 0). */
const SPOUT = { x: 323, y: 196 }

/** Starts at the lip, falls through the cup opening, ends at the cup bottom. */
const STREAM_PATH = `M${SPOUT.x - 1} ${SPOUT.y} C334 198 340 214 340 240 L340 412`

const CUP_BODY = 'M260 300 C260 370 290 410 318 412 L358 412 C386 410 416 370 416 300 Z'

/** Distance the full-level tea is pushed down to be hidden below the cup. */
const EMPTY_OFFSET = 106

const STEAM = [
  { x: 283, width: 110, opacity: 0.4, duration: '4.5s', delay: '0s' },
  { x: 296, width: 84, opacity: 0.3, duration: '5.5s', delay: '1.2s' },
  { x: 303, width: 70, opacity: 0.25, duration: '3.8s', delay: '0.6s' },
]

function Teapot() {
  return (
    <>
      {/* Handle, drawn first so its ends tuck behind the body */}
      <path
        d="M-214 14 C-258 -14 -282 40 -258 66 C-248 78 -232 78 -218 70"
        fill="none"
        stroke="#5d4037"
        strokeWidth="9"
        strokeLinecap="round"
      />
      {/* Spout: wide at the body, curving up to a narrow lip */}
      <path
        d="M-76 4 C-42 10 -34 -4 -22 -14 Q-15 -19 -9 -11 L0 0 C-14 12 -22 54 -68 72 Z"
        fill="url(#tea-spout)"
      />
      {/* Foot and body */}
      <path d="M-180 90 L-104 90 L-109 107 L-175 107 Z" fill="#3e2a24" />
      <path
        d="M-142 -28 C-88 -28 -54 2 -54 40 C-54 82 -92 102 -142 102 C-192 102 -230 82 -230 40 C-230 2 -196 -28 -142 -28 Z"
        fill="url(#tea-pot)"
      />
      {/* Lid with gold trim and knob */}
      <ellipse cx="-142" cy="-19" rx="54" ry="8" fill="#5d4037" />
      <path d="M-194 -20 C-188 -46 -96 -46 -90 -20 Z" fill="url(#tea-lid)" />
      <path d="M-196 -20 A54 7 0 0 0 -88 -20" fill="none" stroke="#d4af37" strokeWidth="2.5" />
      <ellipse cx="-142" cy="-46" rx="10" ry="8" fill="#4e342e" />
      <circle cx="-142" cy="-56" r="5" fill="#d4af37" />
    </>
  )
}

function Gradients() {
  return (
    <defs>
      <radialGradient id="tea-pot" cx="0.32" cy="0.22" r="0.9">
        <stop offset="0" stopColor="#875f4d" />
        <stop offset="0.48" stopColor="#5d4037" />
        <stop offset="1" stopColor="#3e2a24" />
      </radialGradient>
      <linearGradient id="tea-spout" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6d4c41" />
        <stop offset="1" stopColor="#45302a" />
      </linearGradient>
      <radialGradient id="tea-lid" cx="0.42" cy="0.1" r="0.8">
        <stop offset="0" stopColor="#7d5848" />
        <stop offset="1" stopColor="#4e342e" />
      </radialGradient>
      <linearGradient id="tea-cup" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#efe6d8" />
      </linearGradient>
      <linearGradient id="tea-liquid" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d59a5c" />
        <stop offset="1" stopColor="#b9793c" />
      </linearGradient>
      <radialGradient id="tea-shadow">
        <stop offset="0" stopColor="#3e2723" stopOpacity="0.28" />
        <stop offset="1" stopColor="#3e2723" stopOpacity="0" />
      </radialGradient>
      <clipPath id="tea-cup-clip">
        <path d={CUP_BODY} />
      </clipPath>
    </defs>
  )
}

function Stream({ progress }: { progress: MotionValue<number> }) {
  // head = leading edge of the water, tail = trailing edge once the pour stops
  const head = useTransform(progress, [0.51, 0.55], [0, 1])
  const tail = useTransform(progress, [0.69, 0.73], [0, 1])
  const length = useTransform([head, tail], ([h, t]: number[]) => h - t)
  const flowOpacity = useTransform(progress, [0.54, 0.56, 0.68, 0.69], [0, 0.6, 0.6, 0])

  return (
    <>
      <motion.path
        d={STREAM_PATH}
        fill="none"
        stroke="#c98a4a"
        strokeWidth="6"
        style={{ pathLength: length, pathOffset: tail }}
      />
      {/* Moving highlight keeps the water alive while the user is not scrolling */}
      <motion.path
        d={STREAM_PATH}
        className="animate-tea-flow"
        fill="none"
        stroke="#fbe3c4"
        strokeWidth="1.8"
        strokeDasharray="14 22"
        style={{ opacity: flowOpacity }}
      />
    </>
  )
}

function Teacup({ progress }: { progress: MotionValue<number> }) {
  // Starts when the stream lands, ends when its tail does
  const teaY = useTransform(progress, [0.54, 0.73], [EMPTY_OFFSET, 0])
  const rippleOpacity = useTransform(progress, [0.54, 0.57, 0.72, 0.76], [0, 1, 1, 0])

  return (
    <>
      <ellipse cx="338" cy="428" rx="118" ry="14" fill="url(#tea-shadow)" />
      <ellipse cx="338" cy="416" rx="104" ry="11" fill="#f1e8da" stroke="#e2d4c1" />
      <path
        d="M408 322 C454 314 452 380 394 378"
        fill="none"
        stroke="#e6d9c6"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path d={CUP_BODY} fill="url(#tea-cup)" stroke="#d4af37" strokeOpacity="0.4" />
      <ellipse cx="338" cy="300" rx="78" ry="10" fill="#efe6d8" />

      {/* Stream sits before the tea, so the rising surface hides its lower end */}
      <Stream progress={progress} />

      <g clipPath="url(#tea-cup-clip)">
        <motion.g style={{ y: teaY }}>
          <rect x="258" y="318" width="160" height="110" fill="url(#tea-liquid)" />
          <ellipse cx="338" cy="318" rx="78" ry="8" fill="#e0ac70" />
          <motion.g
            fill="none"
            stroke="#fbe3c4"
            strokeWidth="1.5"
            style={{ opacity: rippleOpacity }}
          >
            <ellipse className="animate-tea-ripple" cx="340" cy="318" rx="44" ry="5" />
            <ellipse
              className="animate-tea-ripple"
              cx="340"
              cy="318"
              rx="44"
              ry="5"
              style={{ animationDelay: '-0.8s' }}
            />
          </motion.g>
        </motion.g>
      </g>

      {/* Gold rim: the front arc passes in front of the stream */}
      <path
        d="M260 300 A78 10 0 0 1 416 300"
        fill="none"
        stroke="#d4af37"
        strokeOpacity="0.55"
        strokeWidth="2"
      />
      <path d="M260 300 A78 10 0 0 0 416 300" fill="none" stroke="#d4af37" strokeWidth="3" />
    </>
  )
}

export function TeaCeremonyScene({
  progress,
  className,
}: {
  progress: MotionValue<number>
  className?: string
}) {
  // Pot: drop in → move over the cup and tilt → return upright and step aside for the steam
  const potX = useTransform(progress, [0.4, 0.5, 0.71, 0.82], [-48, 0, 0, -48])
  const potY = useTransform(progress, [0.15, 0.4, 0.5, 0.71, 0.82], [-150, -20, 0, 0, -20])
  const potRotate = useTransform(progress, [0.4, 0.52, 0.71, 0.82], [0, 48, 48, 0])
  const potOpacity = useTransform(progress, [0.15, 0.25], [0, 1])

  const cupY = useTransform(progress, [0.3, 0.48], [90, 0])
  const cupOpacity = useTransform(progress, [0.3, 0.4], [0, 1])

  const steamOpacity = useTransform(progress, [0.78, 0.88], [0, 1])

  return (
    <svg
      viewBox="-10 0 460 450"
      className={className}
      style={{ overflow: 'visible' }}
      aria-hidden="true"
      focusable="false"
    >
      <Gradients />

      <motion.g style={{ y: cupY, opacity: cupOpacity }}>
        <Teacup progress={progress} />
      </motion.g>

      <g transform={`translate(${SPOUT.x} ${SPOUT.y})`}>
        {/* Rotate around the lip (0, 0). Must be originX/originY: motion ignores a static
            transformOrigin on SVG elements and falls back to the center of the viewBox */}
        <motion.g
          style={{
            x: potX,
            y: potY,
            rotate: potRotate,
            opacity: potOpacity,
            transformBox: 'view-box',
            originX: '0px',
            originY: '0px',
          }}
        >
          <Teapot />
        </motion.g>
      </g>

      <motion.g style={{ opacity: steamOpacity }}>
        {STEAM.map(({ x, width, opacity, duration, delay }) => (
          // Outer opacity sets the layer strength; the keyframes own the inner one
          <g key={x} opacity={opacity}>
            <image
              href="/images/smoke.svg"
              x={x}
              y={312 - width * 2}
              width={width}
              height={width * 2}
              className="animate-smoke-rise"
              style={{
                transformBox: 'fill-box',
                transformOrigin: '50% 100%',
                animationDuration: duration,
                animationDelay: delay,
              }}
            />
          </g>
        ))}
      </motion.g>
    </svg>
  )
}
