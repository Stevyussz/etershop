"""7 Locked Content Slide Layouts for @eterpedia.mc Carousel Engine.

Supported layouts:
1. cover        — Feed-stopping hero + stacked headline block card + teaser chips
2. spotlight    — Deep single fact/feature + recessed Pro Tip / Tahukah Kamu? box
3. checklist    — 2..3 structured inventory-slot rows with custom 12x12 pixel icons
4. versus       — Side-by-side comparison (Myth vs Fact / Old vs Recommended) + verdict
5. big-stat     — 2 giant metric loot slots + key takeaway box
6. steps        — 3-step horizontal quest/command sequence + takeaway
7. patch-table  — Structured comparison/update matrix with 1 highlighted row
"""

from typing import Any, Dict, List
from .sprites import pixel_icon
from .styles import esc, highlight_keyword, pxnum


def _hero_frame(img_src: str, height: int, obj_pos: str = "center", badge_text: str | None = None, badge_icon: str = "book") -> str:
    badge_html = ""
    if badge_text:
        badge_html = (
            '<div style="position:absolute;left:20px;top:20px;background:#2E2216;color:#FFFBF0;'
            'border:3px solid #F2B318;box-shadow:4px 4px 0 rgba(0,0,0,0.45);padding:8px 16px;'
            'display:flex;align-items:center;gap:10px;z-index:5">'
            f'{pixel_icon(badge_icon, 20, "#F2B318")}'
            f'<span class="font-pixel" style="font-size:20px;line-height:1">{pxnum(esc(badge_text))}</span>'
            "</div>"
        )
    return (
        f'<div class="px-hero-frame" style="flex:1 1 auto;min-height:{height}px">'
        f'<img src="{esc(img_src)}" style="object-position:{esc(obj_pos)}" alt="">'
        '<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(46,34,22,0.08) 0%,rgba(46,34,22,0) 45%,rgba(46,34,22,0.52) 100%)"></div>'
        f"{badge_html}"
        "</div>"
    )


def render_cover(slide: Dict[str, Any], img_src: str) -> str:
    headline = str(slide["headline"])
    keyword = slide.get("keyword")
    subtitle = str(slide["subtitle"])
    kicker = str(slide.get("kicker") or "EDISI PILIHAN ETERPEDIA")
    kicker_icon = str(slide.get("kicker_icon") or "compass")
    teasers: List[str] = list(slide.get("teasers") or [])[:3]
    obj_pos = str(slide.get("object_position") or "center")

    hlen = len(headline)
    if hlen <= 34:
        hsize = 72
    elif hlen <= 52:
        hsize = 64
    else:
        hsize = 56

    teaser_html = ""
    if teasers:
        chips = []
        icons = ["sword", "flame", "potion"]
        for i, t in enumerate(teasers):
            ic = icons[i % len(icons)]
            chips.append(
                '<div class="px-slot" style="padding:10px 16px;display:inline-flex;align-items:center;gap:10px">'
                f'{pixel_icon(ic, 18, "#2D6914")}'
                f'<span style="font-size:21px;font-weight:700;color:#2E2216">{esc(t)}</span>'
                "</div>"
            )
        teaser_html = (
            '<div style="padding-top:20px;border-top:3px dashed #C9B48A;display:flex;flex-wrap:wrap;gap:12px">'
            + "".join(chips)
            + "</div>"
        )

    return (
        _hero_frame(img_src, 575, obj_pos=obj_pos, badge_text=kicker, badge_icon=kicker_icon)
        + '<div class="px-card" style="margin-top:-52px;margin-left:18px;margin-right:18px;'
        'padding:36px 40px 30px 40px;display:flex;flex-direction:column;justify-content:space-between;z-index:12">'
        '<div style="position:absolute;left:0;right:0;top:0;height:10px;'
        'background:linear-gradient(90deg,#3F8A1F 0%,#3F8A1F 68%,#F2B318 68%,#F2B318 100%);'
        'border-bottom:4px solid #2E2216"></div>'
        "<div>"
        f'<h1 class="font-pixel" style="font-size:{hsize}px;line-height:1.08;color:#2E2216;margin-top:8px">'
        f'{highlight_keyword(headline, keyword, "gold")}</h1>'
        f'<p style="font-size:29px;font-weight:700;line-height:1.36;color:#5E4A33;margin-top:20px">{esc(subtitle)}</p>'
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
            '<div style="background:#FFF1C2;border:4px solid #2E2216;box-shadow:inset 3px 3px 0 #FFFFFF;'
            'padding:20px 24px;display:flex;align-items:flex-start;gap:18px">'
            '<div style="width:50px;height:50px;background:#2D6914;border:3px solid #2E2216;'
            'box-shadow:inset 2px 2px 0 #6DBA3A;display:flex;align-items:center;justify-content:center;flex:none">'
            f'{pixel_icon(tip_icon, 26, "#FFFBF0")}</div>'
            '<div style="min-width:0">'
            f'<div class="font-pixel" style="font-size:21px;color:#8A5A00;line-height:1">{pxnum(esc(tip_label))}</div>'
            f'<div style="font-size:25px;font-weight:700;line-height:1.36;color:#2E2216;margin-top:6px">{esc(tip_text)}</div>'
            "</div></div>"
        )

    return (
        _hero_frame(img_src, 420, obj_pos=obj_pos, badge_text=tag, badge_icon=tip_icon)
        + '<div class="px-card" style="margin-top:24px;padding:32px 38px;'
        'display:flex;flex-direction:column;justify-content:space-between">'
        "<div>"
        f'<h2 class="font-pixel" style="font-size:48px;line-height:1.08;color:#2E2216">'
        f'{highlight_keyword(title, keyword, "gold")}</h2>'
        f'<p style="font-size:29px;font-weight:600;line-height:1.46;color:#2E2216;margin-top:22px">{esc(body)}</p>'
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
            else f'<span class="font-pixel" style="font-size:28px;color:{badge_fg}">{idx}</span>'
        )
        lead_html = f'<strong style="color:#2E2216">{esc(label)}:</strong> ' if label else ""
        rows.append(
            '<div class="px-slot" style="padding:16px 20px;display:flex;align-items:center;gap:20px">'
            f'<div style="width:54px;height:54px;background:{badge_bg};border:3px solid #2E2216;'
            f'box-shadow:inset 2px 2px 0 {shine};display:flex;align-items:center;justify-content:center;flex:none">'
            f"{inner_badge}</div>"
            f'<div style="font-size:26px;font-weight:600;line-height:1.36;color:#2E2216">{lead_html}{esc(text)}</div>'
            "</div>"
        )

    return (
        _hero_frame(img_src, 385, obj_pos=obj_pos, badge_text=tag, badge_icon="book")
        + '<div class="px-card" style="margin-top:24px;padding:30px 36px;'
        'display:flex;flex-direction:column;justify-content:space-between">'
        f'<h2 class="font-pixel" style="font-size:46px;line-height:1.08;color:#2E2216">'
        f'{highlight_keyword(title, keyword, "gold")}</h2>'
        '<div style="display:flex;flex-direction:column;gap:16px;margin-top:16px">'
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
                f'<div style="width:10px;height:10px;background:{bullet_color};border:2px solid #2E2216;margin-top:9px;flex:none"></div>'
                f'<span style="font-size:24px;font-weight:600;line-height:1.35;color:#2E2216">{esc(p)}</span>'
                "</div>"
            )
        return '<div style="display:flex;flex-direction:column;gap:10px;margin-top:12px">' + "".join(out) + "</div>"

    verdict_html = (
        f'<div style="margin-top:16px;background:#FFF1C2;border:3px solid #2E2216;padding:14px 20px;'
        f'font-size:24px;font-weight:700;color:#2E2216">{esc(verdict)}</div>'
        if verdict
        else ""
    )

    return (
        _hero_frame(img_src, 350, obj_pos=obj_pos, badge_text=slide.get("tag"), badge_icon="sword")
        + '<div class="px-card" style="margin-top:22px;padding:28px 34px;'
        'display:flex;flex-direction:column;justify-content:space-between">'
        f'<h2 class="font-pixel" style="font-size:45px;line-height:1.08;color:#2E2216">'
        f'{highlight_keyword(title, keyword, "gold")}</h2>'
        '<div style="display:flex;gap:20px;margin-top:16px;align-items:stretch">'
        # Left column
        '<div style="flex:1;background:#FBE3DF;border:4px solid #2E2216;padding:18px 20px;display:flex;flex-direction:column">'
        '<div style="background:#B8322A;color:#FFFBF0;border:3px solid #2E2216;padding:5px 12px;'
        'display:inline-flex;align-items:center;gap:8px;align-self:flex-start">'
        f'{pixel_icon("cross", 16, "#FFFBF0")}'
        f'<span class="font-pixel" style="font-size:18px">{pxnum(esc(left.get("badge", "OPSI LAMA")))}</span></div>'
        f'<div class="font-pixel" style="font-size:30px;color:#2E2216;margin-top:12px">{pxnum(esc(left["title"]))}</div>'
        f'{points_html(left.get("points", []), "#B8322A")}'
        "</div>"
        # Right column
        '<div style="flex:1;background:#E8F5DF;border:4px solid #2E2216;box-shadow:6px 6px 0 #2D6914;'
        'padding:18px 20px;display:flex;flex-direction:column">'
        '<div style="background:#2D6914;color:#FFFBF0;border:3px solid #2E2216;padding:5px 12px;'
        'display:inline-flex;align-items:center;gap:8px;align-self:flex-start">'
        f'{pixel_icon("check", 16, "#FFFBF0")}'
        f'<span class="font-pixel" style="font-size:18px">{pxnum(esc(right.get("badge", "DIREKOMENDASIKAN")))}</span></div>'
        f'<div class="font-pixel" style="font-size:30px;color:#2E2216;margin-top:12px">{pxnum(esc(right["title"]))}</div>'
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

    cards = []
    for idx, st in enumerate(stats):
        val_color = "#2D6914" if idx == 0 else "#8A5A00"
        cards.append(
            '<div class="px-slot" style="flex:1;padding:24px 20px;text-align:center;'
            'box-shadow:inset 4px 4px 0 #FFFFFF, 5px 5px 0 #2E2216">'
            f'<div class="font-pixel" style="font-size:84px;line-height:1.1;color:{val_color}">{pxnum(esc(st["value"]))}</div>'
            f'<div style="font-size:27px;font-weight:800;color:#2E2216;margin-top:12px">{esc(st["label"])}</div>'
            f'<div style="font-size:21px;font-weight:600;color:#5E4A33;margin-top:4px">{esc(st.get("sub", ""))}</div>'
            "</div>"
        )

    return (
        _hero_frame(img_src, 380, obj_pos=obj_pos, badge_text=slide.get("tag"), badge_icon="pickaxe")
        + '<div class="px-card" style="margin-top:24px;padding:30px 36px;'
        'display:flex;flex-direction:column;justify-content:space-between">'
        f'<h2 class="font-pixel" style="font-size:46px;line-height:1.08;color:#2E2216">'
        f'{highlight_keyword(title, keyword, "gold")}</h2>'
        '<div style="display:flex;gap:22px;margin-top:18px">'
        + "".join(cards)
        + "</div>"
        f'<div style="margin-top:20px;background:#FFF1C2;border:4px solid #2E2216;padding:18px 22px;'
        f'font-size:26px;font-weight:700;line-height:1.38;color:#2E2216">{esc(takeaway)}</div>'
        "</div>"
    )


def render_steps(slide: Dict[str, Any], img_src: str) -> str:
    title = str(slide["title"])
    keyword = slide.get("keyword")
    steps: List[Dict[str, str]] = list(slide.get("steps") or [])[:3]
    takeaway = str(slide.get("takeaway") or "")
    obj_pos = str(slide.get("object_position") or "center")

    boxes = []
    for idx, st in enumerate(steps, start=1):
        step_no = pxnum("0" + str(idx))
        code_html = (
            f'<div class="font-mono" style="margin-top:14px;background:#2E2216;color:#FFF1C2;'
            f'border:3px solid #1B130C;padding:10px 10px;font-size:20px;text-align:center">{esc(st["code"])}</div>'
            if st.get("code")
            else ""
        )
        boxes.append(
            '<div class="px-slot" style="flex:1;padding:18px 16px;display:flex;flex-direction:column;justify-content:space-between">'
            "<div>"
            '<div class="font-pixel" style="display:inline-block;background:#F2B318;color:#2E2216;'
            f'border:3px solid #2E2216;padding:4px 10px;font-size:19px">STEP {step_no}</div>'
            f'<div style="font-size:24px;font-weight:700;line-height:1.32;color:#2E2216;margin-top:14px">{esc(st["label"])}</div>'
            "</div>"
            f"{code_html}"
            "</div>"
        )

    return (
        _hero_frame(img_src, 370, obj_pos=obj_pos, badge_text=slide.get("tag"), badge_icon="compass")
        + '<div class="px-card" style="margin-top:24px;padding:30px 34px;'
        'display:flex;flex-direction:column;justify-content:space-between">'
        f'<h2 class="font-pixel" style="font-size:46px;line-height:1.08;color:#2E2216">'
        f'{highlight_keyword(title, keyword, "gold")}</h2>'
        '<div style="display:flex;gap:16px;align-items:stretch;margin-top:18px">'
        + "".join(boxes)
        + "</div>"
        f'<div style="margin-top:18px;background:#E8F5DF;border:3px solid #2E2216;padding:15px 20px;'
        f'font-size:25px;font-weight:700;line-height:1.35;color:#2E2216">{esc(takeaway)}</div>'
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
        f'<th style="padding:12px 18px;border-right:3px solid #4E3420">{pxnum(esc(col))}</th>'
        for col in columns
    )
    trs = []
    for r_idx, row in enumerate(rows):
        cells = row["cells"]
        is_hl = bool(row.get("highlight"))
        bg = "#FFF1C2" if is_hl else ("#FFFBF0" if r_idx % 2 == 0 else "#F7EFDC")
        fw = "800" if is_hl else "600"
        tds = "".join(
            f'<td style="padding:13px 18px;border-right:3px solid #E6DABD;font-size:24px;font-weight:{fw};color:#2E2216">{esc(c)}</td>'
            for c in cells
        )
        trs.append(f'<tr style="background:{bg};border-top:3px solid #2E2216">{tds}</tr>')

    note_html = (
        f'<div style="margin-top:14px;font-size:23px;font-weight:700;color:#5E4A33">{esc(note)}</div>'
        if note
        else ""
    )

    return (
        _hero_frame(img_src, 340, obj_pos=obj_pos, badge_text=slide.get("tag"), badge_icon="crown")
        + '<div class="px-card" style="margin-top:22px;padding:28px 34px;'
        'display:flex;flex-direction:column;justify-content:space-between">'
        f'<h2 class="font-pixel" style="font-size:44px;line-height:1.08;color:#2E2216">'
        f'{highlight_keyword(title, keyword, "gold")}</h2>'
        '<table style="width:100%;border-collapse:collapse;border:4px solid #2E2216;margin-top:16px">'
        f'<thead><tr class="font-pixel" style="background:#2E2216;color:#FFFBF0;font-size:21px;text-align:left">{ths}</tr></thead>'
        f'<tbody>{"".join(trs)}</tbody>'
        "</table>"
        f"{note_html}"
        "</div>"
    )
