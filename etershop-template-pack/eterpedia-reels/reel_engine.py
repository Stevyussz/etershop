"""Locked 1080x1920 (9:16) Instagram Reels Template Engine for @eterpedia.mc.

Viewer-Comfort & Organic Growth Architecture:
- Zero sales banners on main video stages (100% viewer focus on content & @eterpedia.mc identity)
- Themes: 'light' (Warm Birch/Cream #F2EAD3) and 'cinema-dark' (Dark Oak #1B140E)
- Layouts:
  1. 'landscape-spotlight' : Spacious 16:9 centerpiece + top hook card + clean single bottom credit/fact bar
  2. 'portrait-hud'        : Full-bleed 9:16 vertical video + floating top hook & credit tabs (lower 75% 100% clean)
  3. 'split-reaction'      : Generous dual video slots (top source clip + taller bottom reaction cam) + center belt
- Optional Community-First Endcard ('outro': false by default; when enabled, invites Follow @eterpedia.mc + 1-line EterShop whisper)

Instagram Reels Safe Zones strictly enforced:
- Top clear >= 235px (avoids Reels header/camera)
- Bottom clear >= 445px (y <= 1475px, avoids handle, Follow button, caption, audio marquee)
- Right engagement rail clear (x <= 944px for elements at y >= 1020px, avoids Like/Comment/Share/Audio icons)
"""

import sys
from pathlib import Path
from typing import Any, Dict, List, Tuple

REELS_ROOT = Path(__file__).resolve().parent
CAROUSEL_ROOT = REELS_ROOT.parent / "eterpedia-carousel"
if str(CAROUSEL_ROOT) not in sys.path:
    sys.path.insert(0, str(CAROUSEL_ROOT))

from engine.cta_templates import CTA_PRESETS  # noqa: E402
from engine.sprites import pixel_icon  # noqa: E402
from engine.styles import esc, highlight_keyword, pxnum  # noqa: E402

# Inner transparent cutout rectangles (x, y, w, h) on the 1080x1920 canvas
LAYOUT_VIDEO_SLOTS: Dict[str, List[Tuple[int, int, int, int]]] = {
    # Outer frame is (42, 616, 996, 564) with 6px border -> inner 16:9 hole (48, 622, 984, 552)
    "landscape-spotlight": [(48, 622, 984, 552)],
    # Full-screen 9:16 portrait video behind top floating HUD
    "portrait-hud": [(0, 0, 1080, 1920)],
    # Top clip outer (48, 244, 984, 524) -> inner (54, 250, 972, 512)
    # Bottom reaction outer (48, 946, 888, 512) -> inner (54, 952, 876, 500)
    "split-reaction": [(54, 250, 972, 512), (54, 952, 876, 500)],
}

VALID_REEL_LAYOUTS = set(LAYOUT_VIDEO_SLOTS.keys())
VALID_REEL_THEMES = {"light", "cinema-dark"}


def _base_head(bg_css: str) -> str:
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
    height: 1920px;
    overflow: hidden;
    background: transparent;
    font-family: 'Plus Jakarta Sans', sans-serif;
    color: #2E2216;
    -webkit-font-smoothing: antialiased;
  }}
  .reel {{
    width: 1080px;
    height: 1920px;
    position: relative;
    overflow: hidden;
    background: {bg_css};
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
  .font-mono {{
    font-family: 'JetBrains Mono', monospace;
    font-weight: 700;
  }}
  .num {{
    font-family: 'Press Start 2P', monospace;
    font-weight: 400;
    font-size: 0.72em;
    letter-spacing: -0.02em;
    line-height: 1;
  }}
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
    box-shadow: inset 2px 2px 0 #FFFFFF;
  }}
  .kw-gold {{
    display: inline-block;
    background: #F2B318;
    color: #2E2216;
    padding: 1px 10px 3px 10px;
    border: 3px solid #2E2216;
    box-shadow: 3px 3px 0 #2E2216;
    line-height: 1.04;
  }}
  .kw-grass {{
    display: inline-block;
    background: #2D6914;
    color: #FFFBF0;
    padding: 1px 10px 3px 10px;
    border: 3px solid #2E2216;
    box-shadow: 3px 3px 0 #2E2216;
    line-height: 1.04;
  }}
</style>
</head>
<body>
"""


def _brand_strip(category: str, mode_tag: str | None, emblem_src: str, dark_stage: bool) -> str:
    handle_color = "#FFFBF0" if dark_stage else "#2E2216"
    handle_shadow = "3px 3px 0 #0E0A07" if dark_stage else "2px 2px 0 #FFFBF0"
    right_tag = (
        f'<div class="font-ui-badge" style="background:#2D6914;color:#FFFBF0;border:3px solid #2E2216;'
        f'box-shadow:inset 2px 2px 0 #6DBA3A, 4px 4px 0 #2E2216;padding:8px 16px;font-size:16px;line-height:1">'
        f"{esc(mode_tag)}</div>"
        if mode_tag
        else ""
    )
    return f"""
    <div style="display:flex;align-items:center;justify-content:space-between;gap:16px">
      <div style="display:flex;align-items:center;gap:14px">
        <img src="{esc(emblem_src)}" style="width:52px;height:52px;background:#FFFBF0;border:4px solid #2E2216;box-shadow:4px 4px 0 #2E2216;object-fit:cover;display:block" alt="">
        <div class="font-pixel" style="font-size:31px;color:{handle_color};text-shadow:{handle_shadow};line-height:1">@eterpedia.mc</div>
        <div class="font-ui-badge" style="background:#F2B318;color:#2E2216;border:3px solid #2E2216;box-shadow:inset 2px 2px 0 #FFF1C2, 4px 4px 0 #2E2216;padding:7px 14px;font-size:16px;line-height:1">{esc(category)}</div>
      </div>
      {right_tag}
    </div>
    """


def render_reel_html(
    spec: Dict[str, Any],
    *,
    emblem_src: str,
    etershop_logo_src: str,
    preview_thumbs: List[str] | None = None,
) -> str:
    """Render 1080x1920 Reel HTML (100% viewer-first, zero ad clutter).

    If preview_thumbs is None, video slots render empty (to be alpha-punched into RGBA overlay.png).
    If preview_thumbs is provided, fills the video slot(s) to produce cover.png!
    """
    del etershop_logo_src  # Kept in signature for compatibility; main Reel stage is 100% ad-free
    layout = str(spec.get("layout") or "landscape-spotlight")
    theme = str(spec.get("theme") or "light")
    dark_stage = theme == "cinema-dark"

    category = str(spec.get("category") or "SOROTAN").upper()
    mode_tag = spec.get("mode_tag")
    headline = str(spec["headline"])
    keyword = spec.get("keyword")
    subhook = str(spec.get("subhook") or "")
    creator_handle = str(spec.get("creator_handle") or "").strip()
    creator_platform = str(spec.get("creator_platform") or "").strip()
    default_credit = (
        f"Sumber: {creator_platform} / {creator_handle}"
        if (creator_platform and creator_handle)
        else f"Sumber: {creator_handle}"
    )
    credit = str(spec.get("credit") or default_credit)
    facts: List[str] = list(spec.get("facts") or [])[:3]

    hlen = len(headline)
    hsize = 48 if hlen <= 52 else (43 if hlen <= 72 else 39)

    if layout == "portrait-hud":
        bg_css = (
            f"url('{esc(preview_thumbs[0])}') center/cover no-repeat"
            if preview_thumbs
            else "transparent"
        )
        sub_html = (
            f'<p style="font-size:23px;font-weight:700;color:#5E4A33;margin-top:10px;line-height:1.34">{esc(subhook)}</p>'
            if subhook
            else ""
        )
        return (
            _base_head(bg_css)
            + f"""
  <div class="reel">
    <!-- Top Floating Hook HUD (Safe zone y >= 236px; bottom 75% of screen kept 100% clean!) -->
    <div style="position:absolute;left:48px;right:48px;top:236px;z-index:20">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
        <div style="display:inline-flex;align-items:center;gap:12px;background:#2D6914;border:4px solid #2E2216;
                    border-bottom:none;box-shadow:inset 0 4px 0 #6DBA3A;padding:8px 18px">
          <img src="{esc(emblem_src)}" style="width:34px;height:34px;border:2px solid #2E2216;background:#FFFBF0" alt="">
          <span class="font-pixel" style="font-size:24px;color:#FFFBF0">@eterpedia.mc</span>
          <span class="font-ui-badge" style="background:#F2B318;color:#2E2216;border:2px solid #2E2216;padding:4px 10px;font-size:14px">{esc(category)}</span>
        </div>
        <div style="display:inline-flex;align-items:center;gap:8px;background:rgba(46,34,22,0.94);color:#FFFBF0;
                    border:4px solid #2E2216;border-bottom:none;padding:8px 14px;max-width:460px">
          {pixel_icon("crown", 16, "#F2B318")}
          <span style="font-size:17px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{esc(credit)}</span>
        </div>
      </div>
      <div class="px-card" style="padding:24px 30px">
        <div style="position:absolute;left:0;right:0;top:0;height:8px;background:linear-gradient(90deg,#3F8A1F 0%,#3F8A1F 70%,#F2B318 70%,#F2B318 100%);border-bottom:3px solid #2E2216"></div>
        <h1 class="font-pixel" style="font-size:{hsize}px;line-height:1.1;color:#2E2216;margin-top:6px">
          {highlight_keyword(headline, keyword, "gold")}
        </h1>
        {sub_html}
      </div>
    </div>
  </div>
</body></html>
"""
        )

    if layout == "split-reaction":
        stage_bg = (
            "radial-gradient(circle at 50% 20%, #2B2117 0%, #1B140E 100%)"
            if dark_stage
            else "radial-gradient(circle at 50% 15%, #FFFBF0 0%, #F2EAD3 70%)"
        )
        top_thumb = (
            f'<img src="{esc(preview_thumbs[0])}" style="width:100%;height:100%;object-fit:cover;display:block" alt="">'
            if preview_thumbs
            else ""
        )
        bot_img = (
            preview_thumbs[1]
            if (preview_thumbs and len(preview_thumbs) > 1)
            else (preview_thumbs[0] if preview_thumbs else None)
        )
        bot_thumb = (
            f'<img src="{esc(bot_img)}" style="width:100%;height:100%;object-fit:cover;display:block" alt="">'
            if bot_img
            else ""
        )
        return (
            _base_head(stage_bg)
            + f"""
  <div class="reel" style="box-shadow:inset 0 0 0 6px #2E2216">
    <!-- Top Video Slot: Source Clip (48, 244, 984, 524 -> inner 54, 250, 972, 512) -->
    <div style="position:absolute;left:48px;top:244px;width:984px;height:524px;border:6px solid #2E2216;box-shadow:8px 8px 0 #2E2216;background:#000;overflow:hidden">
      {top_thumb}
    </div>
    <div style="position:absolute;left:68px;top:264px;background:rgba(46,34,22,0.92);color:#FFFBF0;border:3px solid #F2B318;padding:7px 14px;display:flex;align-items:center;gap:8px;z-index:15">
      {pixel_icon("crown", 16, "#F2B318")}
      <span style="font-size:18px;font-weight:700">{esc(credit)}</span>
    </div>

    <!-- Center Reaction Hook Belt (y = 786..928px) -->
    <div class="px-card" style="position:absolute;left:40px;right:40px;top:786px;padding:18px 28px;z-index:25">
      <div style="position:absolute;left:0;right:0;top:0;height:6px;background:linear-gradient(90deg,#3F8A1F 0%,#3F8A1F 70%,#F2B318 70%,#F2B318 100%);border-bottom:2px solid #2E2216"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:4px;margin-bottom:6px">
        <div style="display:flex;align-items:center;gap:10px">
          <img src="{esc(emblem_src)}" style="width:30px;height:30px;border:2px solid #2E2216;background:#FFFBF0" alt="">
          <span class="font-pixel" style="font-size:22px;color:#2D6914">@eterpedia.mc</span>
        </div>
        <span class="font-ui-badge" style="background:#F2B318;color:#2E2216;border:2px solid #2E2216;padding:4px 10px;font-size:14px">{esc(category)}</span>
      </div>
      <h1 class="font-pixel" style="font-size:{min(hsize, 42)}px;line-height:1.1;color:#2E2216">
        {highlight_keyword(headline, keyword, "gold")}
      </h1>
    </div>

    <!-- Generous Bottom Reaction Slot (48, 946, 888, 512 -> clears right IG rail & bottom caption!) -->
    <div style="position:absolute;left:48px;top:946px;width:888px;height:512px;border:6px solid #2E2216;box-shadow:8px 8px 0 #2E2216;background:#000;overflow:hidden">
      {bot_thumb}
    </div>
    <div style="position:absolute;left:68px;top:966px;background:#2D6914;color:#FFFBF0;border:3px solid #2E2216;padding:6px 14px;z-index:15">
      <span class="font-ui-badge" style="font-size:14px">{esc(mode_tag or "REACTION CAM")}</span>
    </div>
  </div>
</body></html>
"""
        )

    # Default: 'landscape-spotlight' (Spacious 16:9 centerpiece, zero ad clutter)
    stage_bg = (
        "radial-gradient(circle at 50% 42%, #2F2418 0%, #1B140E 72%, #120D09 100%)"
        if dark_stage
        else "radial-gradient(circle at 18% 20%, #FFFBF0 0%, #F2EAD3 64%, #E6DABD 100%)"
    )
    thumb_html = (
        f'<img src="{esc(preview_thumbs[0])}" style="width:100%;height:100%;object-fit:cover;display:block" alt="">'
        if preview_thumbs
        else ""
    )
    sub_html = (
        f'<p style="font-size:24px;font-weight:700;color:#5E4A33;margin-top:12px;line-height:1.36">{esc(subhook)}</p>'
        if subhook
        else ""
    )
    fact_chips = "".join(
        '<div class="px-slot" style="padding:7px 14px;display:inline-flex;align-items:center;gap:8px">'
        f'{pixel_icon("flame" if i == 1 else "pickaxe", 16, "#2D6914")}'
        f'<span style="font-size:18px;font-weight:800;color:#2E2216">{esc(f)}</span></div>'
        for i, f in enumerate(facts)
    )
    facts_row = (
        f'<div style="display:flex;flex-wrap:wrap;gap:10px;padding-bottom:14px;margin-bottom:14px;border-bottom:2px dashed #D8C7A4">{fact_chips}</div>'
        if facts
        else ""
    )

    return (
        _base_head(stage_bg)
        + f"""
  <div class="reel" style="box-shadow:inset 0 0 0 6px #2E2216">
    <!-- Top Brand & Hook Card (y = 248..592px) -->
    <div style="position:absolute;left:42px;right:42px;top:248px;z-index:20">
      {_brand_strip(category, mode_tag, emblem_src, dark_stage)}

      <div class="px-card" style="margin-top:18px;padding:26px 32px">
        <div style="position:absolute;left:0;right:0;top:0;height:8px;background:linear-gradient(90deg,#3F8A1F 0%,#3F8A1F 68%,#F2B318 68%,#F2B318 100%);border-bottom:3px solid #2E2216"></div>
        <h1 class="font-pixel" style="font-size:{hsize}px;line-height:1.1;color:#2E2216;margin-top:6px">
          {highlight_keyword(headline, keyword, "gold")}
        </h1>
        {sub_html}
      </div>
    </div>

    <!-- Spacious Center 16:9 Landscape Video Frame (42, 616, 996, 564 -> inner cutout 48, 622, 984, 552) -->
    <div style="position:absolute;left:42px;top:616px;width:996px;height:564px;border:6px solid #2E2216;
                box-shadow:10px 10px 0 #2E2216;background:#000;overflow:hidden;z-index:10">
      {thumb_html}
    </div>

    <!-- Single Clean Bottom Fact & Attribution Card (y = 1208..1360px, right: 144px clears IG buttons!) -->
    <div style="position:absolute;left:42px;right:144px;top:1208px;z-index:20">
      <div class="px-card" style="padding:18px 24px;box-shadow:6px 6px 0 #2E2216">
        {facts_row}
        <div style="display:flex;align-items:center;justify-content:space-between;gap:14px">
          <div style="display:flex;align-items:center;gap:10px;min-width:0">
            {pixel_icon("crown", 20, "#8A5A00")}
            <span style="font-size:20px;font-weight:800;color:#2E2216;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{esc(credit)}</span>
          </div>
          <div style="display:inline-flex;align-items:center;gap:8px;background:#E8F5DF;border:2px solid #2E2216;padding:6px 12px;flex:none">
            {pixel_icon("bookmark", 15, "#2D6914")}
            <span style="font-size:16px;font-weight:800;color:#2D6914">Save &amp; Share</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</body></html>
"""
    )


def render_outro_html(
    spec: Dict[str, Any],
    *,
    emblem_src: str,
    etershop_logo_src: str,
    cta_art_src: str,
) -> str:
    """Render optional Community-First @eterpedia.mc Outro Endcard (inside IG Reels safe zone)."""
    variant = str(spec.get("outro_variant") or "cta-community")
    preset = CTA_PRESETS.get(variant, CTA_PRESETS["cta-community"])
    dark_stage = str(spec.get("theme") or "light") == "cinema-dark"
    stage_bg = (
        "radial-gradient(circle at 50% 40%, #2D2217 0%, #1B140E 75%)"
        if dark_stage
        else "radial-gradient(circle at 50% 35%, #FFFBF0 0%, #F2EAD3 75%)"
    )

    outro_hl = str(spec.get("outro_headline") or "Suka konten & karya Minecraft kayak gini?")
    outro_sub = str(
        spec.get("outro_sub")
        or "Follow @eterpedia.mc biar nggak ketinggalan info update, fakta unik & sorotan komunitas tiap hari."
    )
    whisper_note = str(spec.get("whisper_note") or preset["whisper_note"])

    co_brand_html = ""
    if preset.get("show_etershop", True):
        co_brand_html = f"""
        <div class="px-slot" style="padding:16px 22px;background:#F7EFDC;display:flex;align-items:center;justify-content:space-between;gap:14px">
          <div style="display:flex;align-items:center;gap:12px;min-width:0">
            <img src="{esc(etershop_logo_src)}" style="width:38px;height:38px;border:2px solid #2E2216;background:#191D36;flex:none;display:block" alt="">
            <div style="min-width:0">
              <div style="font-size:17px;font-weight:800;color:#2E2216">Didukung oleh EterShop</div>
              <div style="font-size:16px;font-weight:600;color:#5E4A33;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{esc(whisper_note)}</div>
            </div>
          </div>
          <div class="font-mono" style="font-size:16px;color:#4E3420;background:#EFE4CA;border:2px solid #2E2216;padding:7px 12px;flex:none">
            etershop.eterverse.my.id
          </div>
        </div>
        """

    return (
        _base_head(stage_bg)
        + f"""
  <div class="reel" style="box-shadow:inset 0 0 0 6px #2E2216">
    <div style="position:absolute;left:56px;right:56px;top:276px;display:flex;flex-direction:column;gap:22px">
      {_brand_strip("KOMUNITAS ID", "TERIMA KASIH!", emblem_src, dark_stage)}

      <div class="px-card" style="overflow:hidden;box-shadow:10px 10px 0 #2E2216">
        <div style="height:390px;position:relative;border-bottom:5px solid #2E2216;background:#2E2216">
          <img src="{esc(cta_art_src)}" style="width:100%;height:100%;object-fit:cover;display:block" alt="">
          <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 35%,rgba(46,34,22,0.68) 100%)"></div>
          <div style="position:absolute;left:24px;bottom:20px;background:rgba(46,34,22,0.92);border:3px solid #F2B318;
                      padding:10px 18px;display:flex;align-items:center;gap:12px">
            <img src="{esc(emblem_src)}" style="width:42px;height:42px;border:2px solid #FFFBF0;background:#FFFBF0;display:block" alt="">
            <div>
              <div class="font-pixel" style="font-size:28px;color:#FFFBF0;line-height:1">@eterpedia.mc</div>
              <div style="font-size:15px;font-weight:700;color:#F2B318;margin-top:3px">ENSIKLOPEDIA &amp; KOMUNITAS MINECRAFT ID</div>
            </div>
          </div>
        </div>

        <div style="padding:32px 36px;background:linear-gradient(180deg,#FFFBF0 0%,#FAF3E3 100%);display:flex;flex-direction:column;gap:22px">
          <div>
            <h2 class="font-pixel" style="font-size:44px;line-height:1.1;color:#2E2216">{pxnum(esc(outro_hl))}</h2>
            <p style="font-size:24px;font-weight:600;color:#5E4A33;margin-top:12px;line-height:1.42">{esc(outro_sub)}</p>
          </div>

          <div style="display:flex;gap:14px">
            <div class="px-slot" style="flex:1;padding:16px 18px;background:#FFFBF0;display:flex;align-items:center;gap:12px">
              {pixel_icon("chat", 22, "#2D6914")}
              <span style="font-size:21px;font-weight:800;color:#2E2216">Tulis Komentar</span>
            </div>
            <div class="px-slot" style="flex:1;padding:16px 18px;background:#FFFBF0;display:flex;align-items:center;gap:12px">
              {pixel_icon("bookmark", 22, "#8A5A00")}
              <span style="font-size:21px;font-weight:800;color:#2E2216">Save &amp; Share</span>
            </div>
          </div>

          <div style="background:#2D6914;color:#FFFBF0;border:4px solid #2E2216;
               box-shadow:inset 3px 3px 0 #6DBA3A, 6px 6px 0 #2E2216;padding:18px 26px;
               display:flex;align-items:center;justify-content:center;gap:14px">
            {pixel_icon("heart", 24, "#F2B318")}
            <span class="font-pixel" style="font-size:30px;line-height:1">Follow @eterpedia.mc</span>
          </div>

          {co_brand_html}
        </div>
      </div>
    </div>
  </div>
</body></html>
"""
    )
