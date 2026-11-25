/**
 * Decorative QR-style pattern rendered as crisp SVG.
 * Deterministic from `seed` - used as an elegant placeholder wherever a
 * real QR image is unavailable (fetch failure, static visuals).
 */
export function QrPattern({
  seed = 'qrsafe',
  fg = '#101B2B',
  bg = '#FFFFFF',
  className,
  label = 'QR pattern illustration',
}: {
  seed?: string
  fg?: string
  bg?: string
  className?: string
  label?: string
}) {
  const N = 21
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  const inFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= N - 7) || (r >= N - 7 && c < 7)

  const cells: Array<[number, number]> = []
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (inFinder(r, c)) continue
      h = (Math.imul(h, 1664525) + 1013904223) >>> 0
      if (((h >>> 9) & 0xff) > 118) cells.push([c, r])
    }
  }

  const finder = (x: number, y: number) => (
    <g key={`f-${x}-${y}`}>
      <rect x={x} y={y} width={7} height={7} fill={fg} rx={1} />
      <rect x={x + 1} y={y + 1} width={5} height={5} fill={bg} rx={0.6} />
      <rect x={x + 2} y={y + 2} width={3} height={3} fill={fg} rx={0.4} />
    </g>
  )

  return (
    <svg
      viewBox="0 0 21 21"
      role="img"
      aria-label={label}
      className={className}
      shapeRendering="crispEdges"
    >
      <rect width={N} height={N} fill={bg} rx={1.4} />
      {cells.map(([c, r]) => (
        <rect key={`${c}-${r}`} x={c} y={r} width={1} height={1} fill={fg} />
      ))}
      {finder(0, 0)}
      {finder(N - 7, 0)}
      {finder(0, N - 7)}
    </svg>
  )
}
