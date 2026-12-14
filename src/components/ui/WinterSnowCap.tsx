/**
 * Multi-variant layered snow-drift spills for product cards (active only inside `.winter-mode`).
 * Uses 4 distinct organic-draping snow shapes so neighboring cards never look monotonous.
 */

function pickVariant(seed: string): number {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return h % 4
}

interface DriftPaths {
  shadow: string
  mid: string
  top: string
  icicles: { x: number; y: number; h: number }[]
}

const DRIFTS: DriftPaths[] = [
  // Variant 0: Heavy right drift + gentle center wave + two delicate drips
  {
    shadow:
      'M0,0 H200 V15 C186,23 172,22 158,15 C144,8 132,18 118,16 C102,14 92,7 76,12 C60,17 48,14 34,10 C20,6 10,12 0,10 Z',
    mid:
      'M0,0 H200 V13 C186,20 172,19 158,13 C144,6 132,15 118,13 C102,11 92,5 76,10 C60,15 48,12 34,8 C20,5 10,10 0,8 Z',
    top:
      'M0,0 H200 V9 C186,16 172,15 158,10 C144,4 132,12 118,10 C102,8 92,3 76,7 C60,11 48,9 34,6 C20,3 10,7 0,6 Z',
    icicles: [
      { x: 174, y: 17, h: 7 },
      { x: 118, y: 13, h: 5 },
      { x: 64, y: 12, h: 4 },
    ],
  },
  // Variant 1: Center snow mound spilling down + frosty side slopes
  {
    shadow:
      'M0,0 H200 V10 C184,13 170,9 154,13 C136,18 122,24 102,21 C82,18 70,11 54,15 C38,19 24,13 0,11 Z',
    mid:
      'M0,0 H200 V8 C184,11 170,7 154,11 C136,15 122,21 102,18 C82,15 70,9 54,13 C38,16 24,11 0,9 Z',
    top:
      'M0,0 H200 V6 C184,8 170,5 154,8 C136,12 122,17 102,14 C82,12 70,6 54,10 C38,13 24,8 0,7 Z',
    icicles: [
      { x: 106, y: 18, h: 8 },
      { x: 46, y: 14, h: 5 },
      { x: 158, y: 10, h: 4 },
    ],
  },
  // Variant 2: Twin pillow drifts (mid-left & far-right) with clean dip between
  {
    shadow:
      'M0,0 H200 V17 C188,22 178,19 166,13 C152,6 138,10 124,12 C108,14 94,22 76,19 C60,16 50,10 36,13 C22,16 12,11 0,9 Z',
    mid:
      'M0,0 H200 V15 C188,19 178,16 166,11 C152,5 138,8 124,10 C108,12 94,19 76,16 C60,14 50,8 36,11 C22,14 12,9 0,7 Z',
    top:
      'M0,0 H200 V11 C188,15 178,13 166,8 C152,3 138,6 124,7 C108,9 94,15 76,13 C60,11 50,6 36,8 C22,10 12,7 0,5 Z',
    icicles: [
      { x: 82, y: 16, h: 7 },
      { x: 184, y: 17, h: 6 },
      { x: 132, y: 9, h: 4 },
    ],
  },
  // Variant 3: Asymmetric cascading snow overhang from right-center to edges
  {
    shadow:
      'M0,0 H200 V12 C186,16 172,11 158,17 C144,23 132,20 118,13 C104,6 90,11 74,15 C58,19 42,15 26,11 C14,8 6,12 0,11 Z',
    mid:
      'M0,0 H200 V10 C186,14 172,9 158,15 C144,20 132,17 118,11 C104,5 90,9 74,13 C58,16 42,13 26,9 C14,6 6,10 0,9 Z',
    top:
      'M0,0 H200 V7 C186,10 172,6 158,11 C144,16 132,14 118,8 C104,3 90,7 74,10 C58,13 42,10 26,7 C14,4 6,7 0,6 Z',
    icicles: [
      { x: 146, y: 17, h: 8 },
      { x: 64, y: 14, h: 6 },
      { x: 188, y: 11, h: 4 },
    ],
  },
]

export function WinterSnowCap({ seed }: { seed: string }) {
  const drift = DRIFTS[pickVariant(seed)]

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 28"
      preserveAspectRatio="none"
      className="winter-card-snow pointer-events-none absolute inset-x-0 top-0 z-[5] hidden h-7 w-full"
    >
      {/* Soft frost drop shadow */}
      <path d={drift.shadow} fill="#64748B" fillOpacity="0.28" />
      {/* Cool ice-blue underside layer */}
      <path d={drift.mid} fill="#DBEAFE" />
      {/* Bright snowy white pillow drift */}
      <path d={drift.top} fill="#FFFFFF" />
      {/* Delicate hanging snow drips / tiny icicles */}
      {drift.icicles.map((ic) => (
        <rect
          key={ic.x}
          x={ic.x}
          y={ic.y}
          width="3.2"
          height={ic.h}
          rx="1.6"
          fill="#E0F2FE"
          fillOpacity="0.92"
        />
      ))}
    </svg>
  )
}
