import { PixelIcon, type PixelIconName } from "./PixelIcon";
import { Sprite, type SpriteName } from "./PixelArt";

/** Shared page header: sandstone band, kicker, pixel title, and an item row on the right. */
export function PageHero({
  kicker,
  icon,
  title,
  children,
  sprites = [],
  wide = false,
}: {
  kicker: string;
  icon: PixelIconName;
  title: React.ReactNode;
  children?: React.ReactNode;
  sprites?: SpriteName[];
  wide?: boolean;
}) {
  return (
    <section className="sand-band">
      <div className={`container mx-auto px-4 pb-10 pt-10 md:pb-12 md:pt-12 ${wide ? "" : ""}`}>
        <div className="grid items-end gap-8 md:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <p className="mb-3 flex items-center gap-2 font-pixel text-base text-grass-d">
              <PixelIcon name={icon} size={16} /> {kicker}
            </p>
            <h1 className="px-title px-title-shadow text-4xl sm:text-5xl">{title}</h1>
            {children && <div className="mt-3 max-w-2xl text-ink-2">{children}</div>}
          </div>
          {sprites.length > 0 && (
            <div className="hidden items-end gap-3 md:flex" aria-hidden="true">
              {sprites.map((s, i) => (
                <span key={`${s}-${i}`} className="px-slot grid h-20 w-20 place-items-center" style={{ transform: `translateY(${i % 2 ? -10 : 0}px)` }}>
                  <Sprite name={s} size={52} />
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
