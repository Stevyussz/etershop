"""Locked Design Tokens, CSS, Masthead, and Quest XP Footer for @eterpedia.mc.

Canvas is locked strictly at 1080 x 1350 px (4:5 portrait), rendered at 2x scale (2160 x 2700 PNG HD).
Palette follows EterShop DESIGN.md 60-30-10 rule:
- 60% Birch/Parchment surfaces (#F2EAD3, #FFFBF0, #F7EFDC, #E6DABD)
- 30% Grass & Earth structure (#2D6914, #3F8A1F, #6DBA3A, #4E3420, #6B4528)
- 10% Gold XP accent (#F2B318, #FFF1C2, #8A5A00)
- Dark Oak Ink (#2E2216, #5E4A33)
"""

import html
import re
from .sprites import pixel_icon


def esc(text: str) -> str:
    return html.escape(str(text), quote=True)


_TAG_SPLIT = re.compile(r"(<[^>]+>)")


def pxnum(markup: str) -> str:
    """Wrap digit runs (outside HTML tags) in a legible Press Start 2P span.

    Pixelify Sans renders "2" like "8" and "5" like "S" at small/medium sizes, which breaks
    factual numbers (TPS, versions, counters). Digits inside pixel-font text always go through here.
    """
    parts = _TAG_SPLIT.split(markup)
    for i, part in enumerate(parts):
        if i % 2 == 0 and part:
            parts[i] = re.sub(r"\d+", lambda m: f'<span class="num">{m.group(0)}</span>', part)
    return "".join(parts)


def highlight_keyword(text: str, keyword: str | None, mode: str = "gold") -> str:
    """Highlight at most ONE keyword per slide using a crisp block tag or high-contrast ink."""
    safe_text = esc(text)
    if not keyword:
        return pxnum(safe_text)
    safe_kw = esc(keyword)
    if safe_kw not in safe_text:
        return pxnum(safe_text)
    if mode == "gold":
        span = f'<span class="kw-gold">{safe_kw}</span>'
    elif mode == "grass":
        span = f'<span class="kw-grass">{safe_kw}</span>'
    else:
        span = f'<span class="kw-gold-text">{safe_kw}</span>'
    return pxnum(safe_text.replace(safe_kw, span, 1))


def grass_drip_bar() -> str:
    """Signature Minecraft cut-earth motif: pixel grass teeth dripping over the dirt seam."""
    heights = [
        14, 8, 18, 6, 12, 20, 8, 14, 6, 16, 10, 22,
        8, 14, 6, 18, 10, 14, 20, 8, 12, 6, 16, 10,
        18, 8, 14, 6, 20, 10, 14, 8, 16, 6, 12, 18,
    ]
    blocks = []
    for idx, h in enumerate(heights):
        left = idx * 30
        shade = "#3F8A1F" if idx % 2 == 0 else "#2D6914"
        blocks.append(
            f'<div style="position:absolute;left:{left}px;top:0;width:30px;height:{h}px;'
            f'background:{shade};border-bottom:4px solid #2E2216"></div>'
        )
    return (
        '<div style="position:absolute;left:0;right:0;top:86px;height:24px;z-index:20;pointer-events:none">'
        + "".join(blocks)
        + "</div>"
    )


def render_shell(
    *,
    category: str,
    slide_num: int,
    total_slides: int,
    source_text: str,
    inner_html: str,
    emblem_rel: str,
    is_cta: bool = False,
) -> str:
    """Wrap slide content inside the locked 1080x1350 Eterpedia frame."""
    filled_xp = max(1, round((slide_num / max(1, total_slides)) * 10))
    xp_cells = []
    for i in range(1, 11):
        if i < filled_xp:
            bg = "linear-gradient(180deg, #6DBA3A 0%, #3F8A1F 45%, #2D6914 100%)"
        elif i == filled_xp:
            bg = "linear-gradient(180deg, #FFF1C2 0%, #F2B318 45%, #C98E0A 100%)"
        else:
            bg = "#231910"
        xp_cells.append(f'<div class="xp-seg" style="background:{bg}"></div>')
    xp_bar = "".join(xp_cells)

    right_footer = (
        '<div class="swipe-chip swipe-cta">'
        f'{pixel_icon("heart", 18, "#FFF1C2")}'
        '<span>FOLLOW @eterpedia.mc</span>'
        "</div>"
        if is_cta
        else '<div class="swipe-chip">'
        "<span>LANJUT BACA</span>"
        '<span class="font-mono" style="font-size:18px;letter-spacing:-1px">-&gt;</span>'
        "</div>"
    )

    return f"""<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@700;800&family=Press+Start+2P&family=Pixelify+Sans:wght@600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
<style>
  * {{ margin: 0; padding: 0; box-sizing: border-box; }}
  html, body {{
    width: 1080px;
    height: 1350px;
    overflow: hidden;
    background: #F2EAD3;
    font-family: 'Plus Jakarta Sans', sans-serif;
    color: #2E2216;
    -webkit-font-smoothing: antialiased;
  }}
  .slide {{
    width: 1080px;
    height: 1350px;
    position: relative;
    overflow: hidden;
    background:
      radial-gradient(circle at 12% 18%, rgba(255, 251, 240, 0.88) 0%, rgba(255, 251, 240, 0) 48%),
      radial-gradient(circle at 88% 82%, rgba(230, 218, 189, 0.72) 0%, rgba(230, 218, 189, 0) 52%),
      #F2EAD3;
    box-shadow: inset 0 0 0 6px #2E2216;
  }}
  .font-pixel {{
    font-family: 'Pixelify Sans', monospace;
    font-weight: 700;
    letter-spacing: 0.01em;
  }}
  .font-ui-badge {{
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-weight: 800;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }}
  .num {{
    font-family: 'Press Start 2P', monospace;
    font-weight: 400;
    font-size: 0.7em;
    letter-spacing: -0.02em;
    line-height: 1;
  }}
  .font-mono {{
    font-family: 'JetBrains Mono', monospace;
    font-weight: 700;
  }}

  /* Top Grass Masthead */
  .masthead {{
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: 86px;
    background: #2D6914;
    border-top: 6px solid #2E2216;
    border-left: 6px solid #2E2216;
    border-right: 6px solid #2E2216;
    box-shadow: inset 0 5px 0 #6DBA3A;
    padding: 0 52px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    z-index: 25;
  }}
  .brand-left {{
    display: flex;
    align-items: center;
    gap: 16px;
  }}
  .brand-emblem {{
    width: 52px;
    height: 52px;
    background: #FFFBF0;
    border: 4px solid #2E2216;
    box-shadow: 3px 3px 0 #1B420B;
    object-fit: cover;
    display: block;
  }}
  .brand-handle {{
    font-family: 'Pixelify Sans', monospace;
    font-weight: 700;
    font-size: 31px;
    color: #FFFBF0;
    text-shadow: 3px 3px 0 #1B420B;
    line-height: 1;
  }}
  .brand-sub {{
    font-size: 15px;
    font-weight: 700;
    color: #E8F5DF;
    margin-top: 3px;
    letter-spacing: 0.02em;
  }}
  .masthead-right {{
    display: flex;
    align-items: center;
    gap: 12px;
  }}
  .cat-badge {{
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-weight: 800;
    font-size: 18px;
    letter-spacing: 0.05em;
    background: #F2B318;
    color: #2E2216;
    border: 4px solid #2E2216;
    box-shadow: inset 3px 3px 0 #FFF1C2, 3px 3px 0 #1B420B;
    padding: 8px 16px;
    line-height: 1;
  }}
  .count-badge {{
    font-family: 'JetBrains Mono', monospace;
    font-weight: 800;
    font-size: 19px;
    background: #4E3420;
    color: #FFFBF0;
    border: 4px solid #2E2216;
    box-shadow: inset 2px 2px 0 #6B4528, 3px 3px 0 #1B420B;
    padding: 7px 14px;
    line-height: 1;
  }}

  /* Main Workspace (1126px tall, 968px wide) */
  .workspace {{
    position: absolute;
    left: 56px;
    right: 56px;
    top: 124px;
    bottom: 102px;
    display: flex;
    flex-direction: column;
    z-index: 10;
  }}

  /* Block Cards & Inventory Slots */
  .px-card {{
    background: #FFFBF0;
    border: 5px solid #2E2216;
    box-shadow:
      inset 4px 4px 0 #FFFFFF,
      inset -4px -4px 0 #EFE4CA,
      8px 8px 0 #2E2216;
    position: relative;
  }}
  .px-slot {{
    background: #F7EFDC;
    border: 3px solid #2E2216;
    box-shadow:
      inset 3px 3px 0 #FFFFFF,
      inset -2px -2px 0 #E6DABD;
  }}
  .px-hero-frame {{
    width: 100%;
    border: 5px solid #2E2216;
    box-shadow: 8px 8px 0 #2E2216;
    position: relative;
    overflow: hidden;
    background: #2E2216;
    flex: none;
  }}
  .px-hero-frame img {{
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }}

  /* Keyword Highlighters */
  .kw-gold {{
    display: inline-block;
    background: #F2B318;
    color: #2E2216;
    padding: 1px 12px 3px 12px;
    border: 3px solid #2E2216;
    box-shadow: 4px 4px 0 #2E2216;
    line-height: 1.02;
  }}
  .kw-grass {{
    display: inline-block;
    background: #2D6914;
    color: #FFFBF0;
    padding: 1px 12px 3px 12px;
    border: 3px solid #2E2216;
    box-shadow: 4px 4px 0 #2E2216;
    line-height: 1.02;
  }}
  .kw-gold-text {{
    color: #8A5A00;
    text-decoration: underline;
    text-decoration-thickness: 5px;
    text-underline-offset: 6px;
  }}

  /* Bottom Dirt & Quest XP Bar Footer */
  .footer-bar {{
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 82px;
    background: #4E3420;
    border-top: 5px solid #2E2216;
    border-bottom: 6px solid #2E2216;
    border-left: 6px solid #2E2216;
    border-right: 6px solid #2E2216;
    box-shadow: inset 0 4px 0 #6B4528;
    padding: 0 52px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    z-index: 25;
  }}
  .footer-left {{
    display: flex;
    align-items: center;
    gap: 20px;
    min-width: 0;
  }}
  .xp-wrap {{
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px;
    background: #2E2216;
    border: 2px solid #1B130C;
    flex: none;
  }}
  .xp-seg {{
    width: 18px;
    height: 14px;
  }}
  .source-label {{
    font-size: 18px;
    font-weight: 600;
    color: #F2EAD3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }}
  .swipe-chip {{
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-weight: 800;
    font-size: 17px;
    letter-spacing: 0.04em;
    background: #F2B318;
    color: #2E2216;
    border: 4px solid #2E2216;
    box-shadow: inset 2px 2px 0 #FFF1C2, 3px 3px 0 #231910;
    padding: 9px 18px;
    display: flex;
    align-items: center;
    gap: 8px;
    line-height: 1;
    flex: none;
  }}
  .swipe-chip.swipe-cta {{
    background: #2D6914;
    color: #FFFBF0;
    letter-spacing: 0.02em;
    text-transform: none;
    box-shadow: inset 2px 2px 0 #6DBA3A, 3px 3px 0 #231910;
  }}
</style>
</head>
<body>
  <div class="slide">
    <header class="masthead">
      <div class="brand-left">
        <img class="brand-emblem" src="{esc(emblem_rel)}" alt="@eterpedia.mc">
        <div>
          <div class="brand-handle">@eterpedia.mc</div>
          <div class="brand-sub">Ensiklopedia &amp; Komunitas Minecraft ID</div>
        </div>
      </div>
      <div class="masthead-right">
        <div class="cat-badge">{esc(category)}</div>
        <div class="count-badge">{slide_num:02d}/{total_slides:02d}</div>
      </div>
    </header>
    {grass_drip_bar()}

    <main class="workspace">
      {inner_html}
    </main>

    <footer class="footer-bar">
      <div class="footer-left">
        <div class="xp-wrap">{xp_bar}</div>
        <div class="source-label">{esc(source_text)}</div>
      </div>
      {right_footer}
    </footer>
  </div>
</body>
</html>
"""
