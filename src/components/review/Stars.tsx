/** Pixel stars (12x12 grid). `value` may be fractional: 4.6 fills 4 stars and 60% of the fifth. */
const STAR = [
  ".....XX.....",
  ".....XX.....",
  "....XXXX....",
  "....XXXX....",
  "XXXXXXXXXXXX",
  ".XXXXXXXXXX.",
  "..XXXXXXXX..",
  "...XXXXXX...",
  "...XXXXXX...",
  "..XXX..XXX..",
  "..XX....XX..",
  ".X........X.",
];
const PATH = STAR.flatMap((row, y) => [...row].map((c, x) => (c === "X" ? `M${x} ${y}h1v1h-1z` : ""))).join("");

export function PixelStar({ size = 18, fill = 1, color = "#F2B318", empty = "#D8CBAF", className = "" }: { size?: number; fill?: number; color?: string; empty?: string; className?: string }) {
  const id = `s${Math.round(fill * 100)}`;
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" className={className} aria-hidden="true">
      <defs><clipPath id={id}><rect x={0} y={0} width={12 * Math.max(0, Math.min(1, fill))} height={12} /></clipPath></defs>
      <path d={PATH} fill={empty} />
      <path d={PATH} fill={color} clipPath={`url(#${id})`} />
      <path d={PATH} fill="none" />
    </svg>
  );
}

export function Stars({ value, size = 18, label }: { value: number; size?: number; label?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={label ?? `${value.toFixed(1).replace(".", ",")} dari 5 bintang`}>
      {[0, 1, 2, 3, 4].map((i) => <PixelStar key={i} size={size} fill={Math.max(0, Math.min(1, value - i))} />)}
    </span>
  );
}
