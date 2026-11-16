/**
 * Pixel-art product covers ("box art") composed from block tiles and item sprites.
 * Used whenever a product or game has no uploaded image, and exported as PNG
 * mockups in /public/covers (see /mockup-covers, dev only).
 */
import { useId } from "react";
import { SPRITES, TILE, gridToRects, type SpriteName } from "./PixelArt";

type Bg = keyof typeof TILE | "sky" | "night";

interface Scene {
  bg: Bg;
  floor?: keyof typeof TILE;
  main?: SpriteName;
  props?: [SpriteName?, SpriteName?];
  glow?: string;
  island?: boolean;
}

const SCENES: Record<string, Scene> = {
  server: { bg: "cobble", floor: "stone", props: ["torch", "torch"], glow: "#6DBA3A" },
  shirt: { bg: "sky", floor: "grass", props: ["chest", "torch"], glow: "#FFF4C2" },
  potion: { bg: "cobble", floor: "darkPlanks", props: ["diamond", "gold"], glow: "#4DD8DF" },
  grassBlock: { bg: "sky", island: true, main: "chestGold", glow: "#FFF4C2" },
  monitor: { bg: "planks", floor: "darkPlanks", props: ["torch", "brush"], glow: "#BFE3F0" },
  brush: { bg: "sandstone", floor: "planks", props: ["potion", "gold"], glow: "#F07A6E" },
  film: { bg: "night", floor: "darkPlanks", props: ["torch", "torch"], glow: "#FFE27A" },
  pickaxe: { bg: "stone", floor: "dirt", props: ["diamond", "gold"], glow: "#4DD8DF" },
  chest: { bg: "sky", floor: "grass", props: ["gold", "diamond"], glow: "#FFF4C2" },
  chestGold: { bg: "goldBlock", floor: "planks", props: ["diamond", "gold"], glow: "#FFFFFF" },
  chestOpen: { bg: "dirt", floor: "planks", props: ["torch"], glow: "#FFE27A" },
  diamond: { bg: "diamondOre", floor: "stone", props: ["pickaxe"], glow: "#4DD8DF" },
  gold: { bg: "goldBlock", floor: "stone", props: ["chestGold"], glow: "#FFFFFF" },
  torch: { bg: "night", floor: "cobble", props: ["torch", "torch"], glow: "#FFE27A" },
  phone: { bg: "sky", floor: "grass", props: ["torch"], glow: "#BFE3F0" },
};

const SPARKLES = [
  [0.22, 0.18], [0.78, 0.22], [0.3, 0.46], [0.7, 0.5], [0.5, 0.1], [0.86, 0.42], [0.14, 0.4],
];

export function PixelCover({
  kind,
  ratio = "16/9",
  className,
  label,
  caption,
}: {
  /** Leave room for a caption plate: "left" (16:9 sign on the left), "bottom" (3:4 sign at the bottom) */
  caption?: "left" | "bottom";
  kind: SpriteName;
  ratio?: "16/9" | "3/4" | "4/3" | "1/1";
  className?: string;
  /** Accessible name. Omit when the cover is decorative (title shown next to it). */
  label?: string;
}) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, "");
  const scene = SCENES[kind] ?? SCENES.chest;
  const main = scene.main ?? kind;

  const [W, H] = ratio === "3/4" ? [96, 128] : ratio === "4/3" ? [128, 96] : ratio === "1/1" ? [112, 112] : [160, 90];
  const T = 8; // tile size in units (8x8 art at 1 unit per pixel)
  const floorRows = scene.floor ? 2 : 0;
  const floorTop = H - floorRows * T;

  const mainSize = Math.round(Math.min(W, H) * (ratio === "3/4" ? 0.62 : 0.55) / 12) * 12;
  const mainX = caption === "left" ? Math.round(W * 0.67 - mainSize / 2) : Math.round((W - mainSize) / 2);
  const standY = caption === "bottom" && !scene.island ? Math.round(H * 0.56) : scene.island ? Math.round(H * 0.58) : floorTop;
  const mainY = standY - mainSize - (scene.island ? 0 : 2);
  const propSize = Math.round(mainSize * 0.4 / 12) * 12 || 12;

  const islandTop = Math.round(H * 0.58);
  // Each layer gets its own pattern anchored at its top edge so tiles line up with the block grid
  const patterns: { key: string; tile: keyof typeof TILE; y: number }[] = [];
  if (scene.bg !== "sky" && scene.bg !== "night") patterns.push({ key: `bg${scene.bg}`, tile: scene.bg, y: 0 });
  if (scene.floor) patterns.push({ key: `fl${scene.floor}`, tile: scene.floor, y: floorTop });
  if (scene.floor && caption === "bottom") patterns.push({ key: `pl${scene.floor}`, tile: scene.floor, y: Math.round(H * 0.56) });
  if (scene.island) (["grass", "dirt", "stone"] as const).forEach((t) => patterns.push({ key: `is${t}`, tile: t, y: islandTop }));

  const pid = (t: string) => `pc${uid}${t}`;

  const sprite = (name: SpriteName | undefined, size: number, x: number, y: number, key: string) => {
    if (!name || !SPRITES[name]) return null;
    const s = SPRITES[name];
    return <g key={key} transform={`translate(${x} ${y})`}>{gridToRects(s.grid, s.palette, size / 12, 0, 0, key)}</g>;
  };

  // Stepped "pixel circle" glow behind the main item
  const glow = scene.glow
    ? [1.0, 0.8, 0.6].map((f, i) => {
        const r = (mainSize / 2) * (1 + f * 0.55);
        const cx = mainX + mainSize / 2;
        const cy = mainY + mainSize / 2;
        return (
          <g key={`gl${i}`} fill={scene.glow} opacity={(scene.bg === "night" ? 0.07 : 0.12) + i * 0.06}>
            <rect x={cx - r * 0.7} y={cy - r} width={r * 1.4} height={r * 2} />
            <rect x={cx - r} y={cy - r * 0.7} width={r * 2} height={r * 1.4} />
          </g>
        );
      })
    : null;

  const island = scene.island
    ? (() => {
        const top = islandTop;
        const cols = Math.floor((W * 0.6) / T);
        const startX = Math.round((W - cols * T) / 2);
        const out: React.ReactElement[] = [];
        for (let c = 0; c < cols; c++) {
          out.push(<rect key={`ig${c}`} x={startX + c * T} y={top} width={T} height={T} fill={`url(#${pid("isgrass")})`} />);
          const depth = Math.max(1, Math.min(4, Math.min(c + 1, cols - c) ));
          for (let d = 1; d <= depth; d++) {
            out.push(<rect key={`id${c}-${d}`} x={startX + c * T} y={top + d * T} width={T} height={T} fill={`url(#${pid(d > 2 ? "isstone" : "isdirt")})`} />);
          }
        }
        return out;
      })()
    : null;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <defs>
        {patterns.map((p) => (
          <pattern key={p.key} id={pid(p.key)} y={p.y} width={T} height={T} patternUnits="userSpaceOnUse">
            {gridToRects(TILE[p.tile].grid, TILE[p.tile].palette, 1)}
          </pattern>
        ))}
      </defs>

      {/* Background */}
      {scene.bg === "sky" && (
        <>
          <rect width={W} height={H} fill="#CDE8F4" />
          <rect y={H * 0.5} width={W} height={H * 0.5} fill="#DDF0F7" />
          <rect x={W * 0.08} y={H * 0.12} width={W * 0.22} height={5} fill="#fff" />
          <rect x={W * 0.11} y={H * 0.12 - 3} width={W * 0.14} height={3} fill="#fff" />
          <rect x={W * 0.68} y={H * 0.2} width={W * 0.2} height={4} fill="#fff" />
        </>
      )}
      {scene.bg === "night" && (
        <>
          <rect width={W} height={H} fill="#1E2433" />
          {SPARKLES.map(([x, y], i) => <rect key={`st${i}`} x={W * x} y={H * y * 0.8} width={1} height={1} fill="#F2EAD3" />)}
          <rect x={W * 0.8} y={H * 0.08} width={8} height={8} fill="#E8E2CF" />
        </>
      )}
      {scene.bg !== "sky" && scene.bg !== "night" && (
        <>
          <rect width={W} height={H} fill={`url(#${pid(`bg${scene.bg}`)})`} />
          <rect width={W} height={H} fill="#2E2216" opacity={0.28} />
        </>
      )}

      {glow}
      {island}

      {/* Floor */}
      {scene.floor && (
        <>
          <rect y={floorTop} width={W} height={floorRows * T} fill={`url(#${pid(`fl${scene.floor}`)})`} />
          <rect y={floorTop} width={W} height={1} fill="#2E2216" opacity={0.35} />
        </>
      )}

      {/* Pillar for the bottom-caption layout */}
      {caption === "bottom" && scene.floor && !scene.island && (
        <>
          <rect x={mainX - 2} y={standY} width={mainSize + 4} height={floorTop - standY} fill={`url(#${pid(`pl${scene.floor}`)})`} />
          <rect x={mainX - 2} y={standY} width={mainSize + 4} height={1} fill="#FFFFFF" opacity={0.3} />
          <rect x={mainX + mainSize + 1} y={standY} width={1} height={floorTop - standY} fill="#2E2216" opacity={0.35} />
        </>
      )}

      {/* Props and main item */}
      {caption !== "left" && sprite(scene.props?.[0], propSize, Math.round(W * 0.08), (scene.island ? Math.round(H * 0.58) : floorTop) - propSize, "pa")}
      {sprite(scene.props?.[1], propSize, caption === "left" ? W - propSize - 4 : Math.round(W * 0.92) - propSize, (scene.island ? Math.round(H * 0.58) : floorTop) - propSize, "pb")}
      <rect x={mainX + 3} y={standY - 2} width={mainSize - 6} height={2} fill="#2E2216" opacity={0.25} />
      {sprite(main, mainSize, mainX, mainY, "m")}

      {/* Sparkles */}
      {SPARKLES.slice(0, 5).map(([x, y], i) => (
        <g key={`sp${i}`} fill={i % 2 ? "#FFF4C2" : "#FFFFFF"}>
          <rect x={W * x} y={H * y + 1} width={3} height={1} />
          <rect x={W * x + 1} y={H * y} width={1} height={3} />
        </g>
      ))}

      {/* Inner bevel for a slot-like finish */}
      <rect x={0} y={0} width={W} height={2} fill="#FFFFFF" opacity={0.18} />
      <rect x={0} y={H - 2} width={W} height={2} fill="#000000" opacity={0.18} />
    </svg>
  );
}

/** Cover kind for a top-up brand by its catalog category. */
export function coverForTopup(category: string): SpriteName {
  if (category === "Token PLN" || category === "PLN") return "torch";
  if (category === "Pulsa & Data" || category === "Pulsa" || category === "Data") return "phone";
  if (category === "E-Wallet" || category === "E-Money") return "gold";
  if (category === "Voucher") return "chestGold";
  return "diamond";
}
