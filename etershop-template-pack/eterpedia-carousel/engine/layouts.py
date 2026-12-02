"""7 Locked Content Slide Layouts for @eterpedia.mc Carousel Engine (including ModPedia extensions).

Supported layouts:
1. cover        — Feed-stopping hero + stacked headline block card + teaser chips (+ optional ModPedia edition/downloads/icon)
2. spotlight    — Deep single fact/feature + recessed Pro Tip / Tahukah Kamu? box
3. checklist    — 2..3 structured inventory-slot rows with custom 12x12 pixel icons
4. versus       — Side-by-side comparison (Myth vs Fact / Old vs Recommended) + verdict
5. big-stat     — 2 giant metric loot slots + key takeaway box (+ optional 5-criteria ModPedia Star Rubric Scorecard)
6. steps        — 3-step horizontal OR 4-step 2x2 quest/install sequence + takeaway
7. patch-table  — Structured comparison/update matrix with 1 highlighted row
"""

from typing import Any, Dict, List
from .sprites import pixel_icon
from .styles import esc, highlight_keyword, pxnum


def _card_accent_bar() -> str:
    return (
        '<div style="position:absolute;left:0;right:0;top:0;height:8px;'
        'background:linear-gradient(90deg,#3F8A1F 0%,#3F8A1F 70%,#F2B318 70%,#F2B318 100%);'
        'border-bottom:3px solid #2E2216"></div>'
    )


def render_star_capsule(score: float | int, star_size: int = 18, show_numeric: bool = True) -> str:
    """Render a high-contrast Dark-Oak capsule with 5 pixel stars + numeric rating (WCAG AAA)."""
    val = max(0.0, min(5.0, float(score)))
    filled_count = int(round(val))
    stars_svg = []
    for i in range(1, 6):
        if i <= filled_count:
            stars_svg.append(pixel_icon("star", star_size, "#F2B318"))
        else:
            stars_svg.append(pixel_icon("star_empty", star_size, "#7A654B"))
    num_str = f"{int(val)}/5" if float(val).is_integer() else f"{val:.1f}/5"
    num_html = (
        f'<span class="font-mono" style="font-size:{max(15, star_size - 1)}px;color:#FFF1C2;margin-left:6px;line-height:1">{num_str}</span>'
        if show_numeric
        else ""
    )
    return (
        '<div style="display:inline-flex;align-items:center;gap:4px;background:#2E2216;'
        'border:2px solid #1B130C;padding:6px 12px;flex:none">'
        + "".join(stars_svg)
        + num_html
        + "</div>"
    )


def _edition_badge_style(edition: str) -> tuple[str, str]:
    ed_up = edition.strip().upper()
    if "JAVA" in ed_up and "BEDROCK" in ed_up:
        return "#1F6B5C", "#FFFBF0"
    if "BEDROCK" in ed_up:
        return "#F2B318", "#2E2216"
    return "#2D6914", "#FFFBF0"


def _hero_frame(
    img_src: str,
    height: int,
    obj_pos: str = "center",
    badge_text: str | None = None,
    badge_icon: str = "book",
    right_badges_html: str = "",
) -> str:
    badge_html = ""
    if badge_text:
        badge_html = (
            '<div style="position:absolute;left:22px;top:22px;background:rgba(46,34,22,0.92);color:#FFFBF0;'
            'border:3px solid #F2B318;box-shadow:4px 4px 0 rgba(0,0,0,0.42);padding:9px 16px;'
            'display:flex;align-items:center;gap:10px;z-index:5">'
            f'{pixel_icon(badge_icon, 18, "#F2B318")}'
            f'<span class="font-ui-badge" style="font-size:17px;line-height:1">{esc(badge_text)}</span>'
            "</div>"
        )
    return (
        f'<div class="px-hero-frame" style="flex:1 1 auto;min-height:{height}px">'
        f'<img src="{esc(img_src)}" style="object-position:{esc(obj_pos)}" alt="">'
        '<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(46,34,22,0.14) 0%,rgba(46,34,22,0) 48%,rgba(46,34,22,0.48) 100%)"></div>'
        f"{badge_html}"
        f"{right_badges_html}"
        "</div>"
    )


def render_cover(slide: Dict[str, Any], img_src: str, mod_icon_src: str | None = None) -> str:
    headline = str(slide["headline"])
    keyword = slide.get("keyword")
    subtitle = str(slide["subtitle"])
    kicker = str(slide.get("kicker") or "PILIHAN ETERPEDIA")
    kicker_icon = str(slide.get("kicker_icon") or "compass")
    teasers: List[str] = list(slide.get("teasers") or [])[:3]
    obj_pos = str(slide.get("object_position") or "center")

    # Optional ModPedia Cover Metadata (Edition Badge + Download Counter + Mod Icon + Author Credit)
    edition = str(slide.get("edition") or "").strip()
    downloads = str(slide.get("downloads") or "").strip()
    mod_author = str(slide.get("author") or "").strip()
    mod_loaders = str(slide.get("loaders") or "").strip()

    right_pills = []
    if edition:
        ed_bg, ed_fg = _edition_badge_style(edition)
        right_pills.append(
            f'<div style="background:{ed_bg};color:{ed_fg};border:3px solid #2E2216;'
            'box-shadow:4px 4px 0 rgba(0,0,0,0.42);padding:9px 15px;display:inline-flex;align-items:center;gap:8px">'
            f'{pixel_icon("puzzle", 17, ed_fg)}'
            f'<span class="font-ui-badge" style="font-size:16px;line-height:1">{esc(edition)}</span>'
            "</div>"
        )
    if downloads:
        right_pills.append(
            '<div style="background:#FFFBF0;color:#2E2216;border:3px solid #2E2216;'
            'box-shadow:4px 4px 0 rgba(0,0,0,0.42);padding:9px 15px;display:inline-flex;align-items:center;gap:8px">'
            f'{pixel_icon("download", 17, "#2D6914")}'
            f'<span class="font-ui-badge" style="font-size:16px;line-height:1">{esc(downloads)}</span>'
            "</div>"
        )
    right_badges_html = (
        '<div style="position:absolute;right:22px;top:22px;display:flex;align-items:center;gap:10px;z-index:5">'
        + "".join(right_pills)
        + "</div>"
        if right_pills
        else ""
    )

    hlen = len(headline)
    if hlen <= 28:
        hsize = 70
    elif hlen <= 48:
        hsize = 60
    else:
        hsize = 52

    mod_header_prefix = ""
    if mod_icon_src or mod_author:
        icon_box = (
            f'<img src="{esc(mod_icon_src)}" style="width:74px;height:74px;border:4px solid #2E2216;'
            'box-shadow:4px 4px 0 #2E2216;background:#FFFBF0;object-fit:cover;flex:none;display:block" alt="">'
            if mod_icon_src
            else ""
        )
        meta_bits = [b for b in [f"Oleh {mod_author}" if mod_author else "", mod_loaders] if b]
        meta_line = "  •  ".join(meta_bits)
        mod_header_prefix = (
            '<div style="display:flex;align-items:center;gap:20px;margin-top:6px">'
            f"{icon_box}"
            '<div style="min-width:0">'
            f'<h1 class="font-pixel" style="font-size:{hsize}px;line-height:1.06;color:#2E2216">'
            f'{highlight_keyword(headline, keyword, "gold")}</h1>'
            + (
                f'<div style="font-size:20px;font-weight:700;color:#2D6914;margin-top:8px">{esc(meta_line)}</div>'
                if meta_line
                else ""
            )
            + "</div></div>"
        )
    else:
        mod_header_prefix = (
            f'<h1 class="font-pixel" style="font-size:{hsize}px;line-height:1.1;color:#2E2216;margin-top:6px">'
            f'{highlight_keyword(headline, keyword, "gold")}</h1>'
        )

    teaser_html = ""
    if teasers:
        chips = []
        icons = ["sword", "flame", "potion"]
        for i, t in enumerate(teasers):
            ic = icons[i % len(icons)]
            chips.append(
                '<div class="px-slot" style="padding:10px 18px;display:inline-flex;align-items:center;gap:10px">'
                f'{pixel_icon(ic, 18, "#2D6914")}'
                f'<span style="font-size:21px;font-weight:700;color:#2E2216">{esc(t)}</span>'
                "</div>"
            )
        teaser_html = (
            '<div style="margin-top:22px;padding-top:18px;border-top:3px dashed #D5C39C;display:flex;flex-wrap:wrap;gap:12px">'
            + "".join(chips)
            + "</div>"
        )

    hero_h = 545 if (mod_icon_src or mod_author) else 575

    return (
        _hero_frame(
            img_src,
            hero_h,
            obj_pos=obj_pos,
            badge_text=kicker,
            badge_icon=kicker_icon,
            right_badges_html=right_badges_html,
        )
        + '<div class="px-card" style="margin-top:-52px;margin-left:18px;margin-right:18px;'
        'padding:36px 42px 30px 42px;display:flex;flex-direction:column;justify-content:space-between;z-index:12">'
        f"{_card_accent_bar()}"
        "<div>"
        f"{mod_header_prefix}"
        f'<p style="font-size:28px;font-weight:700;line-height:1.4;color:#5E4A33;margin-top:18px">{esc(subtitle)}</p>'
        "</div>"
        f"{teaser_html}"
        "</div>"
    )


def render_spotlight(slide: Dict[str, Any], img_src: str) -> str:
    title = str(slide["title"])
    keyword = slide.get("keyword")
    body = str(slide["body"])
    tip_label = str(slide.get("tip_label") or "CATATAN PENTING")
    tip_text = str(slide.get("tip_text") or "")
    tip_icon = str(slide.get("tip_icon") or "book")
    tag = slide.get("tag")
    obj_pos = str(slide.get("object_position") or "center")

    tip_html = ""
    if tip_text:
        tip_html = (
            '<div style="margin-top:26px;background:#FFF3CC;border:3px solid #2E2216;box-shadow:inset 3px 3px 0 #FFFFFF;'
            'padding:20px 24px;display:flex;align-items:center;gap:18px">'
            '<div style="width:52px;height:52px;background:#2D6914;border:3px solid #2E2216;'
            'box-shadow:inset 2px 2px 0 #6DBA3A;display:flex;align-items:center;justify-content:center;flex:none">'
            f'{pixel_icon(tip_icon, 24, "#FFFBF0")}</div>'
            '<div style="min-width:0">'
            f'<div class="font-ui-badge" style="font-size:16px;color:#8A5A00;line-height:1">{esc(tip_label)}</div>'
            f'<div style="font-size:24px;font-weight:700;line-height:1.38;color:#2E2216;margin-top:6px">{esc(tip_text)}</div>'
            "</div></div>"
        )

    return (
        _hero_frame(img_src, 410, obj_pos=obj_pos, badge_text=tag, badge_icon=tip_icon)
        + '<div class="px-card" style="margin-top:24px;padding:36px 40px 32px 40px;'
        'display:flex;flex-direction:column;justify-content:space-between">'
        f"{_card_accent_bar()}"
        "<div>"
        f'<h2 class="font-pixel" style="font-size:48px;line-height:1.1;color:#2E2216;margin-top:4px">'
        f'{highlight_keyword(title, keyword, "gold")}</h2>'
        f'<p style="font-size:28px;font-weight:600;line-height:1.48;color:#2E2216;margin-top:20px">{esc(body)}</p>'
        "</div>"
        f"{tip_html}"
        "</div>"
    )


def render_checklist(slide: Dict[str, Any], img_src: str) -> str:
    title = str(slide["title"])
    keyword = slide.get("keyword")
    items: List[Dict[str, Any]] = list(slide.get("items") or [])[:3]
    tag = slide.get("tag")
    obj_pos = str(slide.get("object_position") or "center")

    rows = []
    for idx, item in enumerate(items, start=1):
        icon_name = item.get("icon")
        label = item.get("label")
        text = str(item.get("text", ""))
        is_gold = idx == 2
        badge_bg = "#F2B318" if is_gold else "#2D6914"
        badge_fg = "#2E2216" if is_gold else "#FFFBF0"
        shine = "#FFF1C2" if is_gold else "#6DBA3A"
        inner_badge = (
            pixel_icon(str(icon_name), 26, badge_fg)
            if icon_name
            else f'<span class="font-mono" style="font-size:24px;color:{badge_fg}">{idx}</span>'
        )
        lead_html = f'<strong style="font-weight:800;color:#2E2216">{esc(label)}:</strong> ' if label else ""
        rows.append(
            '<div class="px-slot" style="padding:18px 22px;display:flex;align-items:center;gap:20px">'
            f'<div style="width:54px;height:54px;background:{badge_bg};border:3px solid #2E2216;'
            f'box-shadow:inset 2px 2px 0 {shine};display:flex;align-items:center;justify-content:center;flex:none">'
            f"{inner_badge}</div>"
            f'<div style="font-size:25px;font-weight:600;line-height:1.4;color:#2E2216">{lead_html}{esc(text)}</div>'
            "</div>"
        )

    return (
        _hero_frame(img_src, 375, obj_pos=obj_pos, badge_text=tag, badge_icon="book")
        + '<div class="px-card" style="margin-top:24px;padding:34px 38px 30px 38px;'
        'display:flex;flex-direction:column;justify-content:space-between">'
        f"{_card_accent_bar()}"
        f'<h2 class="font-pixel" style="font-size:46px;line-height:1.1;color:#2E2216;margin-top:4px">'
        f'{highlight_keyword(title, keyword, "gold")}</h2>'
        '<div style="display:flex;flex-direction:column;gap:16px;margin-top:20px">'
        + "".join(rows)
        + "</div></div>"
    )


def render_versus(slide: Dict[str, Any], img_src: str) -> str:
    title = str(slide["title"])
    keyword = slide.get("keyword")
    left = slide["left"]
    right = slide["right"]
    verdict = str(slide.get("verdict") or "")
    obj_pos = str(slide.get("object_position") or "center")

    def points_html(pts: List[str], bullet_color: str) -> str:
        out = []
        for p in pts[:3]:
            out.append(
                '<div style="display:flex;align-items:flex-start;gap:10px">'
                f'<div style="width:10px;height:10px;background:{bullet_color};border:2px solid #2E2216;margin-top:10px;flex:none"></div>'
                f'<span style="font-size:23px;font-weight:600;line-height:1.38;color:#2E2216">{esc(p)}</span>'
                "</div>"
            )
        return '<div style="display:flex;flex-direction:column;gap:10px;margin-top:14px">' + "".join(out) + "</div>"

    verdict_html = (
        f'<div style="margin-top:18px;background:#FFF3CC;border:3px solid #2E2216;padding:15px 22px;'
        f'font-size:24px;font-weight:700;line-height:1.36;color:#2E2216">{esc(verdict)}</div>'
        if verdict
        else ""
    )

    return (
        _hero_frame(img_src, 340, obj_pos=obj_pos, badge_text=slide.get("tag"), badge_icon="sword")
        + '<div class="px-card" style="margin-top:22px;padding:32px 36px 28px 36px;'
        'display:flex;flex-direction:column;justify-content:space-between">'
        f"{_card_accent_bar()}"
        f'<h2 class="font-pixel" style="font-size:45px;line-height:1.1;color:#2E2216;margin-top:4px">'
        f'{highlight_keyword(title, keyword, "gold")}</h2>'
        '<div style="display:flex;gap:20px;margin-top:20px;align-items:stretch">'
        '<div style="flex:1;background:#FBE5E1;border:3px solid #2E2216;padding:20px 22px;display:flex;flex-direction:column">'
        '<div style="background:#B8322A;color:#FFFBF0;border:2px solid #2E2216;padding:6px 12px;'
        'display:inline-flex;align-items:center;gap:8px;align-self:flex-start">'
        f'{pixel_icon("cross", 15, "#FFFBF0")}'
        f'<span class="font-ui-badge" style="font-size:15px">{esc(left.get("badge", "KURANG TEPAT"))}</span></div>'
        f'<div style="font-size:27px;font-weight:800;color:#2E2216;margin-top:14px;line-height:1.2">{esc(left["title"])}</div>'
        f'{points_html(left.get("points", []), "#B8322A")}'
        "</div>"
        '<div style="flex:1;background:#E8F5DF;border:4px solid #2E2216;box-shadow:5px 5px 0 #2D6914;'
        'padding:20px 22px;display:flex;flex-direction:column">'
        '<div style="background:#2D6914;color:#FFFBF0;border:2px solid #2E2216;padding:6px 12px;'
        'display:inline-flex;align-items:center;gap:8px;align-self:flex-start">'
        f'{pixel_icon("check", 15, "#FFFBF0")}'
        f'<span class="font-ui-badge" style="font-size:15px">{esc(right.get("badge", "DIREKOMENDASIKAN"))}</span></div>'
        f'<div style="font-size:27px;font-weight:800;color:#2E2216;margin-top:14px;line-height:1.2">{esc(right["title"])}</div>'
        f'{points_html(right.get("points", []), "#2D6914")}'
        "</div>"
        "</div>"
        f"{verdict_html}"
        "</div>"
    )


def render_big_stat(slide: Dict[str, Any], img_src: str) -> str:
    title = str(slide["title"])
    keyword = slide.get("keyword")
    stats: List[Dict[str, str]] = list(slide.get("stats") or [])[:2]
    takeaway = str(slide.get("takeaway") or "")
    obj_pos = str(slide.get("object_position") or "center")
    rubric: List[Dict[str, Any]] | None = slide.get("rubric")

    # ModPedia 5-Criteria Star Rubric + Final Score + Real Mod Stats Mode
    if rubric:
        final_score = float(slide.get("final_score") or 4.8)
        score_text = f"{final_score:.1f}" if not final_score.is_integer() else f"{int(final_score)}.0"
        meta_footer = str(slide.get("meta_note") or takeaway)

        stat_boxes = [
            # Final Score Trophy Card
            '<div style="flex:1.22;background:#2E2216;color:#FFFBF0;border:4px solid #2E2216;'
            'box-shadow:inset 3px 3px 0 #4E3420, 4px 4px 0 #2E2216;padding:16px 18px;'
            'display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">'
            '<div class="font-ui-badge" style="font-size:14px;color:#FFF1C2;margin-bottom:6px">SKOR AKHIR MODPEDIA</div>'
            f'<div class="font-mono" style="font-size:48px;font-weight:800;line-height:1;color:#F2B318">{score_text}<span style="font-size:24px;color:#FFFBF0">/5</span></div>'
            f'<div style="margin-top:8px">{render_star_capsule(final_score, star_size=18, show_numeric=False)}</div>'
            "</div>"
        ]
        for st in stats[:2]:
            stat_boxes.append(
                '<div class="px-slot" style="flex:1;padding:16px 16px;display:flex;flex-direction:column;'
                'align-items:center;justify-content:center;text-align:center;background:#FFFBF0">'
                f'<div class="font-ui-badge" style="font-size:14px;color:#8A5A00">{esc(st["label"])}</div>'
                f'<div class="font-mono" style="font-size:30px;font-weight:800;line-height:1.15;color:#2D6914;margin-top:8px">{esc(st["value"])}</div>'
                f'<div style="font-size:17px;font-weight:700;color:#5E4A33;margin-top:6px;line-height:1.2">{esc(st.get("sub", ""))}</div>'
                "</div>"
            )

        rubric_rows = []
        for idx, item in enumerate(rubric[:5]):
            r_label = str(item["label"])
            r_score = item["score"]
            r_note = str(item.get("note") or "")
            row_bg = "#FFFBF0" if idx % 2 == 0 else "#F7EFDC"
            note_html = (
                f'<span style="font-size:18px;font-weight:600;color:#5E4A33;margin-left:10px">• {esc(r_note)}</span>'
                if r_note
                else ""
            )
            rubric_rows.append(
                f'<div style="background:{row_bg};border:3px solid #2E2216;padding:11px 18px;'
                'display:flex;align-items:center;justify-content:space-between;gap:14px">'
                '<div style="min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'
                f'<span style="font-size:21px;font-weight:800;color:#2E2216">{esc(r_label)}</span>'
                f"{note_html}"
                "</div>"
                f"{render_star_capsule(r_score, star_size=17, show_numeric=True)}"
                "</div>"
            )

        meta_bar = (
            f'<div style="margin-top:14px;background:#FFF3CC;border:2px solid #2E2216;padding:10px 16px;'
            f'font-size:18px;font-weight:700;color:#2E2216;text-align:center">{esc(meta_footer)}</div>'
            if meta_footer
            else ""
        )

        return (
            _hero_frame(img_src, 250, obj_pos=obj_pos, badge_text=slide.get("tag") or "RAPOR & STATISTIK", badge_icon="star")
            + '<div class="px-card" style="margin-top:20px;padding:28px 34px 24px 34px;'
            'display:flex;flex-direction:column;justify-content:space-between">'
            f"{_card_accent_bar()}"
            f'<h2 class="font-pixel" style="font-size:43px;line-height:1.08;color:#2E2216;margin-top:4px">'
            f'{highlight_keyword(title, keyword, "gold")}</h2>'
            '<div style="display:flex;gap:14px;margin-top:16px;align-items:stretch">'
            + "".join(stat_boxes)
            + "</div>"
            '<div style="display:flex;flex-direction:column;gap:9px;margin-top:16px">'
            + "".join(rubric_rows)
            + "</div>"
            f"{meta_bar}"
            "</div>"
        )

    # Classic 2-metric Big-Stat Mode
    cards = []
    for idx, st in enumerate(stats):
        val_color = "#2D6914" if idx == 0 else "#8A5A00"
        cards.append(
            '<div class="px-slot" style="flex:1;padding:26px 20px;text-align:center;'
            'box-shadow:inset 4px 4px 0 #FFFFFF, 5px 5px 0 #2E2216">'
            f'<div class="font-pixel" style="font-size:82px;line-height:1.1;color:{val_color}">{pxnum(esc(st["value"]))}</div>'
            f'<div style="font-size:27px;font-weight:800;color:#2E2216;margin-top:12px">{esc(st["label"])}</div>'
            f'<div style="font-size:20px;font-weight:600;color:#5E4A33;margin-top:4px">{esc(st.get("sub", ""))}</div>'
            "</div>"
        )

    return (
        _hero_frame(img_src, 370, obj_pos=obj_pos, badge_text=slide.get("tag"), badge_icon="pickaxe")
        + '<div class="px-card" style="margin-top:24px;padding:34px 38px 30px 38px;'
        'display:flex;flex-direction:column;justify-content:space-between">'
        f"{_card_accent_bar()}"
        f'<h2 class="font-pixel" style="font-size:46px;line-height:1.1;color:#2E2216;margin-top:4px">'
        f'{highlight_keyword(title, keyword, "gold")}</h2>'
        '<div style="display:flex;gap:22px;margin-top:20px">'
        + "".join(cards)
        + "</div>"
        f'<div style="margin-top:22px;background:#FFF3CC;border:3px solid #2E2216;padding:18px 22px;'
        f'font-size:25px;font-weight:700;line-height:1.4;color:#2E2216">{esc(takeaway)}</div>'
        "</div>"
    )


def render_steps(slide: Dict[str, Any], img_src: str) -> str:
    title = str(slide["title"])
    keyword = slide.get("keyword")
    steps: List[Dict[str, str]] = list(slide.get("steps") or [])[:4]
    takeaway = str(slide.get("takeaway") or "")
    obj_pos = str(slide.get("object_position") or "center")

    is_four = len(steps) == 4
    boxes = []
    for idx, st in enumerate(steps, start=1):
        code_html = (
            f'<div class="font-mono" style="margin-top:12px;background:#2E2216;color:#FFF1C2;'
            f'border:2px solid #1B130C;padding:9px 12px;font-size:18px;text-align:center">{esc(st["code"])}</div>'
            if st.get("code")
            else ""
        )
        pad_css = "16px 18px" if is_four else "20px 18px"
        label_fs = 21 if is_four else 23
        boxes.append(
            f'<div class="px-slot" style="flex:1;padding:{pad_css};display:flex;flex-direction:column;justify-content:space-between">'
            "<div>"
            '<div class="font-ui-badge" style="display:inline-block;background:#F2B318;color:#2E2216;'
            f'border:2px solid #2E2216;padding:4px 10px;font-size:14px">LANGKAH 0{idx}</div>'
            f'<div style="font-size:{label_fs}px;font-weight:700;line-height:1.34;color:#2E2216;margin-top:10px">{esc(st["label"])}</div>'
            "</div>"
            f"{code_html}"
            "</div>"
        )

    grid_style = (
        "display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:18px"
        if is_four
        else "display:flex;gap:16px;align-items:stretch;margin-top:20px"
    )
    hero_h = 310 if is_four else 360

    return (
        _hero_frame(img_src, hero_h, obj_pos=obj_pos, badge_text=slide.get("tag"), badge_icon="compass")
        + '<div class="px-card" style="margin-top:22px;padding:30px 36px 26px 36px;'
        'display:flex;flex-direction:column;justify-content:space-between">'
        f"{_card_accent_bar()}"
        f'<h2 class="font-pixel" style="font-size:45px;line-height:1.1;color:#2E2216;margin-top:4px">'
        f'{highlight_keyword(title, keyword, "gold")}</h2>'
        f'<div style="{grid_style}">'
        + "".join(boxes)
        + "</div>"
        f'<div style="margin-top:18px;background:#E8F5DF;border:3px solid #2E2216;padding:14px 20px;'
        f'font-size:23px;font-weight:700;line-height:1.36;color:#2E2216">{esc(takeaway)}</div>'
        "</div>"
    )


def render_patch_table(slide: Dict[str, Any], img_src: str) -> str:
    title = str(slide["title"])
    keyword = slide.get("keyword")
    columns: List[str] = list(slide["columns"])
    rows: List[Dict[str, Any]] = list(slide["rows"])[:4]
    note = str(slide.get("note") or "")
    obj_pos = str(slide.get("object_position") or "center")

    ths = "".join(
        f'<th class="font-ui-badge" style="padding:14px 20px;border-right:3px solid #4E3420;font-size:17px">{esc(col)}</th>'
        for col in columns
    )
    trs = []
    for r_idx, row in enumerate(rows):
        cells = row["cells"]
        is_hl = bool(row.get("highlight"))
        bg = "#FFF3CC" if is_hl else ("#FFFBF0" if r_idx % 2 == 0 else "#F7EFDC")
        fw = "800" if is_hl else "600"
        tds = "".join(
            f'<td style="padding:15px 20px;border-right:3px solid #E6DABD;font-size:24px;font-weight:{fw};color:#2E2216">{esc(c)}</td>'
            for c in cells
        )
        trs.append(f'<tr style="background:{bg};border-top:3px solid #2E2216">{tds}</tr>')

    note_html = (
        f'<div style="margin-top:16px;font-size:22px;font-weight:700;color:#5E4A33">{esc(note)}</div>'
        if note
        else ""
    )

    return (
        _hero_frame(img_src, 335, obj_pos=obj_pos, badge_text=slide.get("tag"), badge_icon="crown")
        + '<div class="px-card" style="margin-top:22px;padding:32px 36px 28px 36px;'
        'display:flex;flex-direction:column;justify-content:space-between">'
        f"{_card_accent_bar()}"
        f'<h2 class="font-pixel" style="font-size:45px;line-height:1.1;color:#2E2216;margin-top:4px">'
        f'{highlight_keyword(title, keyword, "gold")}</h2>'
        '<table style="width:100%;border-collapse:collapse;border:3px solid #2E2216;margin-top:20px">'
        f'<thead><tr style="background:#2E2216;color:#FFFBF0;text-align:left">{ths}</tr></thead>'
        f'<tbody>{"".join(trs)}</tbody>'
        "</table>"
        f"{note_html}"
        "</div>"
    )
