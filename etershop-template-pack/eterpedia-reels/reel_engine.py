"""Locked 1080x1920 (9:16) Instagram Reels Template Engine for @eterpedia.mc x EterShop.

Supports:
- Themes: 'light' (Warm Birch/Cream #F2EAD3) and 'cinema-dark' (Dark Oak #1B140E)
- Layouts:
  1. 'landscape-spotlight' : 16:9 video window in center + top hook card + bottom fact/credit + EterShop bar
  2. 'portrait-hud'        : Full-bleed 9:16 video + floating top hook card + bottom-left credit & EterShop HUD
  3. 'split-reaction'      : Dual video slots (top clip + bottom reaction) + center headline belt + EterShop tag
- Optional 2s Endcard ('outro-etershop') supporting cta-hosting, cta-topup, cta-minecraft-shop, cta-community

Instagram Reels Safe Zones strictly enforced:
- Top clear >= 230px (avoids Reels header/camera)
- Bottom clear >= 445px (y <= 1475px, avoids handle, Follow button, caption, audio marquee)
- Right engagement rail clear (x <= 944px for elements at y >= 1020px, avoids Like/Comment/Share/Audio icons)
"""

import os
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
    # Outer frame is (48, 596, 984, 554) with 6px border -> inner hole (54, 602, 972, 542)
    "landscape-spotlight": [(54, 602, 972, 542)],
    # Full-screen 9:16 portrait video behind floating HUD cards
    "portrait-hud": [(0, 0, 1080, 1920)],
    # Top clip outer (48, 244, 984, 520) -> inner (54, 250, 972, 508)
    # Bottom reaction outer (48, 932, 884, 460) -> inner (54, 938, 872, 448)
    "split-reaction": [(54, 250, 972, 508), (54, 938, 872, 448)],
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
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@700&family=Press+Start+2P&family=Pixelify+Sans:wght@600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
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
      inset -4px -4px 0 #E6DABD,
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
    padding: 0 10px 2px 10px;
    border: 3px solid #2E2216;
    box-shadow: 3px 3px 0 #2E2216;
    line-height: 1.04;
  }}
  .kw-grass {{
    display: inline-block;
    background: #2D6914;
    color: #FFFBF0;
    padding: 0 10px 2px 10px;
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
        f'<div class="font-pixel" style="background:#2D6914;color:#FFFBF0;border:4px solid #2E2216;'
        f'box-shadow:inset 2px 2px 0 #6DBA3A, 4px 4px 0 #2E2216;padding:8px 16px;font-size:20px;line-height:1">'
        f"{pxnum(esc(mode_tag))}</div>"
        if mode_tag
        else ""
    )
    return f"""
    <div style="display:flex;align-items:center;justify-content:space-between;gap:16px">
      <div style="display:flex;align-items:center;gap:14px">
        <img src="{esc(emblem_src)}" style="width:52px;height:52px;background:#FFFBF0;border:4px solid #2E2216;box-shadow:4px 4px 0 #2E2216;object-fit:cover;display:block" alt="">
        <div class="font-pixel" style="font-size:30px;color:{handle_color};text-shadow:{handle_shadow};line-height:1">@eterpedia.mc</div>
        <div class="font-pixel" style="background:#F2B318;color:#2E2216;border:4px solid #2E2216;box-shadow:inset 2px 2px 0 #FFF1C2, 4px 4px 0 #2E2216;padding:7px 14px;font-size:19px;line-height:1">{pxnum(esc(category))}</div>
      </div>
      {right_tag}
    </div>
    """


def _etershop_soft_bar(etershop_logo_src: str, bridge_text: str) -> str:
    return f"""
    <div style="background:#191D36;border:4px solid #2E2216;box-shadow:6px 6px 0 #2E2216;
                padding:12px 18px;display:flex;align-items:center;justify-content:space-between;gap:14px">
      <div style="display:flex;align-items:center;gap:12px;min-width:0">
        <img src="{esc(etershop_logo_src)}" style="width:42px;height:42px;border:2px solid #00DCFE;flex:none;display:block" alt="EterShop">
        <div style="min-width:0">
          <div style="font-size:19px;font-weight:700;color:#FFFBF0;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{esc(bridge_text)}</div>
          <div class="font-mono" style="font-size:18px;color:#F2B318;margin-top:2px">etershop.eterverse.my.id</div>
        </div>
      </div>
      <div class="font-pixel" style="background:#F2B318;color:#2E2216;border:3px solid #2E2216;
           padding:7px 12px;font-size:17px;line-height:1;flex:none">CEK WEB</div>
    </div>
    """


def render_reel_html(
    spec: Dict[str, Any],
    *,
    emblem_src: str,
    etershop_logo_src: str,
    preview_thumbs: List[str] | None = None,
) -> str:
    """Render 1080x1920 Reel HTML.

    If preview_thumbs is None, video slots render empty (to be alpha-punched into RGBA overlay.png).
    If preview_thumbs is provided, fills the video slot(s) to produce cover.png!
    """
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
    bridge_text = str(spec.get("bridge_text") or "Hosting Minecraft & Top Up QRIS 24 Jam")

    hlen = len(headline)
    hsize = 48 if hlen <= 52 else (43 if hlen <= 72 else 38)

    if layout == "portrait-hud":
        bg_css = (
            f"url('{esc(preview_thumbs[0])}') center/cover no-repeat"
            if preview_thumbs
            else "transparent"
        )
        sub_html = (
            f'<p style="font-size:23px;font-weight:700;color:#5E4A33;margin-top:10px;line-height:1.32">{esc(subhook)}</p>'
            if subhook
            else ""
        )
        return (
            _base_head(bg_css)
            + f"""
  <div class="reel">
    <!-- Top Floating Hook HUD (Safe zone y >= 236px; bottom of screen kept 100% clean!) -->
    <div style="position:absolute;left:48px;right:48px;top:236px;z-index:20">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
        <div style="display:inline-flex;align-items:center;gap:12px;background:#2D6914;border:4px solid #2E2216;
                    border-bottom:none;box-shadow:inset 0 4px 0 #6DBA3A;padding:8px 18px">
          <img src="{esc(emblem_src)}" style="width:34px;height:34px;border:2px solid #2E2216;background:#FFFBF0" alt="">
          <span class="font-pixel" style="font-size:23px;color:#FFFBF0">@eterpedia.mc</span>
          <span class="font-pixel" style="background:#F2B318;color:#2E2216;border:2px solid #2E2216;padding:3px 10px;font-size:16px">{pxnum(esc(category))}</span>
        </div>
        <div style="display:inline-flex;align-items:center;gap:8px;background:#2E2216;color:#FFFBF0;
                    border:4px solid #2E2216;border-bottom:none;padding:8px 14px;max-width:460px">
          {pixel_icon("crown", 16, "#F2B318")}
          <span style="font-size:17px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{esc(credit)}</span>
        </div>
      </div>
      <div class="px-card" style="padding:22px 28px">
        <div style="position:absolute;left:0;right:0;top:0;height:8px;background:linear-gradient(90deg,#3F8A1F 0%,#3F8A1F 70%,#F2B318 70%,#F2B318 100%);border-bottom:3px solid #2E2216"></div>
        <h1 class="font-pixel" style="font-size:{hsize}px;line-height:1.08;color:#2E2216;margin-top:6px">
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
        bot_img = preview_thumbs[1] if (preview_thumbs and len(preview_thumbs) > 1) else (preview_thumbs[0] if preview_thumbs else None)
        bot_thumb = (
            f'<img src="{esc(bot_img)}" style="width:100%;height:100%;object-fit:cover;display:block" alt="">'
            if bot_img
            else ""
        )
        return (
            _base_head(stage_bg)
            + f"""
  <div class="reel" style="box-shadow:inset 0 0 0 6px #2E2216">
    <!-- Top Video Slot: Source Clip (48, 244, 984, 520) -->
    <div style="position:absolute;left:48px;top:244px;width:984px;height:520px;border:6px solid #2E2216;box-shadow:8px 8px 0 #2E2216;background:#000;overflow:hidden">
      {top_thumb}
    </div>
    <div style="position:absolute;left:68px;top:262px;background:#2E2216;color:#FFFBF0;border:3px solid #F2B318;padding:6px 14px;display:flex;align-items:center;gap:8px;z-index:15">
      {pixel_icon("crown", 16, "#F2B318")}
      <span style="font-size:18px;font-weight:700">{esc(credit)}</span>
    </div>

    <!-- Center Reaction Hook Belt (y = 778..918px) -->
    <div class="px-card" style="position:absolute;left:36px;right:36px;top:778px;padding:18px 26px;z-index:25">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
        <div style="display:flex;align-items:center;gap:10px">
          <img src="{esc(emblem_src)}" style="width:30px;height:30px;border:2px solid #2E2216" alt="">
          <span class="font-pixel" style="font-size:21px;color:#2D6914">@eterpedia.mc</span>
        </div>
        <span class="font-pixel" style="background:#F2B318;color:#2E2216;border:2px solid #2E2216;padding:3px 10px;font-size:16px">{pxnum(esc(category))}</span>
      </div>
      <h1 class="font-pixel" style="font-size:{min(hsize, 42)}px;line-height:1.08;color:#2E2216">
        {highlight_keyword(headline, keyword, "gold")}
      </h1>
    </div>

    <!-- Bottom Reaction Slot (48, 932, 884, 460 -> clears right 148px IG icons!) -->
    <div style="position:absolute;left:48px;top:932px;width:884px;height:460px;border:6px solid #2E2216;box-shadow:8px 8px 0 #2E2216;background:#000;overflow:hidden">
      {bot_thumb}
    </div>
    <div style="position:absolute;left:68px;top:950px;background:#2D6914;color:#FFFBF0;border:3px solid #2E2216;padding:5px 12px;z-index:15">
      <span class="font-pixel" style="font-size:17px">{pxnum(esc(mode_tag or "REACTION CAM"))}</span>
    </div>

    <!-- Compact EterShop Strip at y = 1406..1474px -->
    <div style="position:absolute;left:48px;width:884px;top:1406px;z-index:20">
      {_etershop_soft_bar(etershop_logo_src, bridge_text)}
    </div>
  </div>
</body></html>
"""
        )

    # Default: 'landscape-spotlight' (16:9 centerpiece)
    stage_bg = (
        "radial-gradient(circle at 50% 35%, #2D2217 0%, #1B140E 70%, #120D09 100%)"
        if dark_stage
        else "radial-gradient(circle at 18% 20%, #FFFBF0 0%, #F2EAD3 62%, #E6DABD 100%)"
    )
    thumb_html = (
        f'<img src="{esc(preview_thumbs[0])}" style="width:100%;height:100%;object-fit:cover;display:block" alt="">'
        if preview_thumbs
        else ""
    )
    sub_html = (
        f'<p style="font-size:24px;font-weight:700;color:#5E4A33;margin-top:12px;line-height:1.34">{esc(subhook)}</p>'
        if subhook
        else ""
    )
    fact_chips = "".join(
        '<div class="px-slot" style="padding:7px 14px;display:inline-flex;align-items:center;gap:8px">'
        f'{pixel_icon("flame" if i == 1 else "pickaxe", 16, "#2D6914")}'
        f'<span style="font-size:19px;font-weight:800;color:#2E2216">{esc(f)}</span></div>'
        for i, f in enumerate(facts)
    )
    facts_row = f'<div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:10px">{fact_chips}</div>' if facts else ""

    return (
        _base_head(stage_bg)
        + f"""
  <div class="reel" style="box-shadow:inset 0 0 0 6px #2E2216">
    <!-- Top Brand & Hook Card (y = 236..576px) -->
    <div style="position:absolute;left:48px;right:48px;top:236px;z-index:20">
      {_brand_strip(category, mode_tag, emblem_src, dark_stage)}

      <div class="px-card" style="margin-top:16px;padding:24px 30px">
        <div style="position:absolute;left:0;right:0;top:0;height:9px;background:linear-gradient(90deg,#3F8A1F 0%,#3F8A1F 68%,#F2B318 68%,#F2B318 100%);border-bottom:4px solid #2E2216"></div>
        <h1 class="font-pixel" style="font-size:{hsize}px;line-height:1.08;color:#2E2216;margin-top:6px">
          {highlight_keyword(headline, keyword, "gold")}
        </h1>
        {sub_html}
      </div>
    </div>

    <!-- Center 16:9 Landscape Video Frame (48, 596, 984, 554 -> inner cutout 54, 602, 972, 542) -->
    <div style="position:absolute;left:48px;top:596px;width:984px;height:554px;border:6px solid #2E2216;
                box-shadow:10px 10px 0 #2E2216;background:#000;overflow:hidden;z-index:10">
      {thumb_html}
    </div>

    <!-- Bottom Info, Creator Credit & Soft-EterShop Bridge (y = 1174..1468px, right: 140px clears IG icons!) -->
    <div style="position:absolute;left:48px;right:140px;top:1174px;display:flex;flex-direction:column;gap:14px;z-index:20">
      <div class="px-card" style="padding:16px 22px;box-shadow:6px 6px 0 #2E2216">
        {facts_row}
        <div style="display:flex;align-items:center;gap:10px">
          {pixel_icon("crown", 20, "#8A5A00")}
          <span style="font-size:21px;font-weight:800;color:#2E2216">{esc(credit)}</span>
        </div>
      </div>

      {_etershop_soft_bar(etershop_logo_src, bridge_text)}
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
    """Render 1080x1920 EterShop 2-second Outro Endcard inside IG Reels safe zone."""
    variant = str(spec.get("outro_variant") or "cta-community")
    preset = CTA_PRESETS.get(variant, CTA_PRESETS["cta-community"])
    dark_stage = str(spec.get("theme") or "light") == "cinema-dark"
    stage_bg = (
        "radial-gradient(circle at 50% 40%, #2D2217 0%, #1B140E 75%)"
        if dark_stage
        else "radial-gradient(circle at 50% 35%, #FFFBF0 0%, #F2EAD3 75%)"
    )

    offer_hl = str(spec.get("outro_headline") or preset["headline"])
    offer_sub = str(spec.get("outro_sub") or preset["sub"])
    button_label = str(spec.get("outro_button") or preset["button"])

    perks_html = "".join(
        '<div class="px-slot" style="padding:14px 18px;display:flex;align-items:center;gap:14px">'
        f'{pixel_icon(ic, 24, "#2D6914")}'
        f'<span style="font-size:24px;font-weight:700;color:#2E2216">{esc(lbl)}</span></div>'
        for ic, lbl in preset["perks"]
    )

    return (
        _base_head(stage_bg)
        + f"""
  <div class="reel" style="box-shadow:inset 0 0 0 6px #2E2216">
    <div style="position:absolute;left:56px;right:56px;top:280px;display:flex;flex-direction:column;gap:24px">
      {_brand_strip("TERIMA KASIH!", "FOLLOW & SAVE", emblem_src, dark_stage)}

      <div class="px-card" style="overflow:hidden;box-shadow:12px 12px 0 #2E2216">
        <div style="height:420px;position:relative;border-bottom:5px solid #2E2216;background:#191D36">
          <img src="{esc(cta_art_src)}" style="width:100%;height:100%;object-fit:cover;display:block" alt="">
          <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 40%,rgba(25,29,54,0.72) 100%)"></div>
          <div style="position:absolute;left:24px;bottom:20px;background:#191D36;border:4px solid #2E2216;
                      box-shadow:5px 5px 0 #2E2216;padding:12px 20px;display:flex;align-items:center;gap:14px">
            <img src="{esc(etershop_logo_src)}" style="width:52px;height:52px;border:2px solid #00DCFE;display:block" alt="">
            <div>
              <div class="font-pixel" style="font-size:32px;color:#FFFBF0;line-height:1">Eter<span style="color:#F2B318">Shop</span></div>
              <div style="font-size:17px;font-weight:700;color:#00DCFE;margin-top:4px">{esc(preset["tag"])}</div>
            </div>
          </div>
        </div>

        <div style="padding:32px 36px;background:linear-gradient(180deg,#FFFBF0 0%,#F7EFDC 100%);display:flex;flex-direction:column;gap:22px">
          <div>
            <h2 class="font-pixel" style="font-size:44px;line-height:1.08;color:#2E2216">{pxnum(esc(offer_hl))}</h2>
            <p style="font-size:26px;font-weight:600;color:#5E4A33;margin-top:10px;line-height:1.38">{esc(offer_sub)}</p>
          </div>

          <div style="display:flex;flex-direction:column;gap:12px">
            {perks_html}
          </div>

          <div style="display:flex;flex-direction:column;gap:14px;margin-top:6px">
            <div class="font-pixel" style="background:#F2B318;color:#2E2216;border:4px solid #2E2216;
                 box-shadow:inset 3px 3px 0 #FFF1C2, 6px 6px 0 #2E2216;padding:18px 28px;font-size:30px;text-align:center">
              {pxnum(esc(button_label))}
            </div>
            <div class="font-mono" style="background:#2E2216;color:#FFF1C2;border:4px solid #2E2216;
                 padding:16px 24px;font-size:25px;text-align:center">
              etershop.eterverse.my.id
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</body></html>
"""
    )
