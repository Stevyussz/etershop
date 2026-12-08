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
      <div className={`container mx-auto px-4 pb-8 pt-8 md:pb-10 md:pt-10 ${wide ? "" : ""}`}>
        <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <h1 className="px-title text-3xl text-ink sm:text-4xl">{title}</h1>
            {children && <div className="mt-2.5 max-w-2xl text-sm sm:text-base text-ink-2 leading-relaxed">{children}</div>}
          </div>
          {sprites.length > 0 && (
            <div className="hidden items-center gap-2.5 md:flex" aria-hidden="true">
              {sprites.map((s, i) => (
                <span key={`${s}-${i}`} className="px-slot grid h-16 w-16 place-items-center bg-white/85">
                  <Sprite name={s} size={40} />
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
