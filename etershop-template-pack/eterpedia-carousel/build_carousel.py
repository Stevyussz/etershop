#!/usr/bin/env python3
"""One-command Builder & HD PNG Renderer for @eterpedia.mc Carousels.

Usage:
    python3 build_carousel.py path/to/post.json [--out-dir DIR] [--scale 2] [--no-render]

Pipeline:
1. Validates JSON spec against DESIGN-LOCK & anti-slop rules (character limits, no em-dash, layout variety).
2. Generates standalone locked 1080x1350 HTML per slide + <slug>-caption.txt.
3. Renders every slide to 2160x2700 PNG HD (1080x1350 @ 2x) via Playwright + Chromium/Chrome,
   waiting for Google Fonts to finish loading before capture.
4. Generates <slug>-contact-sheet.jpg for rapid visual QA by AI agents & humans.
"""

import argparse
import json
import math
import os
import shutil
import sys
from pathlib import Path
from typing import Any, Dict, List

sys.dont_write_bytecode = True
ENGINE_ROOT = Path(__file__).resolve().parent
ASSETS_ROOT = ENGINE_ROOT / "assets"

if str(ENGINE_ROOT) not in sys.path:
    sys.path.insert(0, str(ENGINE_ROOT))

from engine.cta_templates import CTA_PRESETS, render_cta_slide  # noqa: E402
from engine.layouts import (  # noqa: E402
    render_big_stat,
    render_checklist,
    render_cover,
    render_patch_table,
    render_spotlight,
    render_steps,
    render_versus,
)
from engine.styles import render_shell  # noqa: E402
from engine.validator import CarouselValidationError, VALID_CTA_VARIANTS, validate_spec  # noqa: E402


def find_browser_executable() -> str | None:
    for candidate in (
        "/usr/bin/google-chrome",
        "/usr/bin/google-chrome-stable",
        "/usr/bin/chromium",
        "/usr/bin/chromium-browser",
        shutil.which("google-chrome"),
        shutil.which("chromium"),
        shutil.which("chromium-browser"),
    ):
        if candidate and os.path.exists(candidate):
            return candidate
    # Fallback to Playwright cache if installed
    pw_cache = Path.home() / ".cache" / "ms-playwright"
    if pw_cache.exists():
        for shell in sorted(pw_cache.glob("chromium*/chrome-linux*/headless_shell"), reverse=True):
            if shell.exists():
                return str(shell)
        for chrome in sorted(pw_cache.glob("chromium*/chrome-linux*/chrome"), reverse=True):
            if chrome.exists():
                return str(chrome)
    return None


def resolve_image_rel(raw_path: str, spec_dir: Path, out_dir: Path) -> str:
    """Resolve an image path from spec_dir or ASSETS_ROOT and return a relative URI from out_dir."""
    p = Path(raw_path)
    candidates = [
        p if p.is_absolute() else (spec_dir / p),
        ASSETS_ROOT / raw_path,
        ASSETS_ROOT / "library" / raw_path,
        ASSETS_ROOT / "cta" / raw_path,
        ASSETS_ROOT / "brand" / raw_path,
    ]
    for cand in candidates:
        if cand.exists():
            return os.path.relpath(cand.resolve(), out_dir.resolve()).replace("\\", "/")
    raise FileNotFoundError(
        f"Gambar tidak ditemukan: '{raw_path}'. Simpan gambar di folder post atau di '{ASSETS_ROOT}/library/'."
    )


def render_slide_inner(slide: Dict[str, Any], spec_dir: Path, out_dir: Path) -> tuple[str, bool]:
    layout = str(slide.get("layout") or slide.get("variant"))
    if layout in VALID_CTA_VARIANTS:
        preset = CTA_PRESETS[layout]
        raw_art = str(slide.get("image") or preset["art"])
        cta_art_rel = resolve_image_rel(raw_art, spec_dir, out_dir)
        logo_rel = resolve_image_rel("brand/etershop-logo.png", spec_dir, out_dir)
        return (
            render_cta_slide(
                slide,
                cta_art_src=cta_art_rel,
                etershop_logo_src=logo_rel,
            ),
            True,
        )

    img_rel = resolve_image_rel(str(slide["image"]), spec_dir, out_dir)
    if layout == "cover":
        mod_ic_rel = (
            resolve_image_rel(str(slide["mod_icon"]), spec_dir, out_dir)
            if slide.get("mod_icon")
            else None
        )
        return render_cover(slide, img_rel, mod_icon_src=mod_ic_rel), False

    dispatch = {
        "spotlight": render_spotlight,
        "checklist": render_checklist,
        "versus": render_versus,
        "big-stat": render_big_stat,
        "steps": render_steps,
        "patch-table": render_patch_table,
    }
    renderer = dispatch[layout]
    return renderer(slide, img_rel), False


def build_contact_sheet(png_paths: List[Path], out_file: Path) -> None:
    try:
        from PIL import Image
    except ImportError:
        return
    if not png_paths:
        return

    cols = min(4, len(png_paths))
    rows = math.ceil(len(png_paths) / cols)
    thumb_w, thumb_h = 540, 675
    pad = 24
    sheet_w = cols * thumb_w + (cols + 1) * pad
    sheet_h = rows * thumb_h + (rows + 1) * pad
    sheet = Image.new("RGB", (sheet_w, sheet_h), (46, 34, 22))

    for idx, p in enumerate(png_paths):
        r = idx // cols
        c = idx % cols
        with Image.open(p) as im:
            thumb = im.convert("RGB").resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
            sheet.paste(thumb, (pad + c * (thumb_w + pad), pad + r * (thumb_h + pad)))

    sheet.save(out_file, "JPEG", quality=88, optimize=True)


def render_pngs(html_paths: List[Path], scale: int = 2) -> List[Path]:
    from playwright.sync_api import sync_playwright

    exe = find_browser_executable()
    png_paths: List[Path] = []
    with sync_playwright() as p:
        launch_kwargs: Dict[str, Any] = {"args": ["--no-sandbox", "--disable-gpu"]}
        if exe:
            launch_kwargs["executable_path"] = exe
        browser = p.chromium.launch(**launch_kwargs)
        context = browser.new_context(
            viewport={"width": 1080, "height": 1350},
            device_scale_factor=scale,
        )
        for html_file in html_paths:
            page = context.new_page()
            page.goto(html_file.resolve().as_uri(), wait_until="networkidle")
            page.evaluate("() => document.fonts ? document.fonts.ready : Promise.resolve()")
            out_png = html_file.with_suffix(".png")
            page.screenshot(path=str(out_png), type="png")
            page.close()
            png_paths.append(out_png)
            print(f"  [PNG HD] {out_png.name} ({1080 * scale}x{1350 * scale})")
        browser.close()
    return png_paths


def build_from_json(spec_file: Path, out_dir: Path | None = None, scale: int = 2, do_render: bool = True) -> List[Path]:
    spec_file = spec_file.resolve()
    spec_dir = spec_file.parent
    target_dir = (out_dir or spec_dir).resolve()
    target_dir.mkdir(parents=True, exist_ok=True)

    with spec_file.open("r", encoding="utf-8") as f:
        spec = json.load(f)

    validate_spec(spec)

    slug = str(spec["slug"])
    category = str(spec["category"]).upper()
    slides: List[Dict[str, Any]] = spec["slides"]
    total = len(slides)
    emblem_rel = resolve_image_rel("brand/eterpedia-emblem.png", spec_dir, target_dir)

    html_paths: List[Path] = []
    print(f"=== Building @eterpedia.mc Carousel: {slug} ({total} slides) ===")
    for idx, slide in enumerate(slides, start=1):
        inner_html, is_cta = render_slide_inner(slide, spec_dir, target_dir)
        source_text = str(slide.get("source") or ("Komunitas Minecraft Indonesia" if is_cta else "@eterpedia.mc"))
        full_html = render_shell(
            category=category,
            slide_num=idx,
            total_slides=total,
            source_text=source_text,
            inner_html=inner_html,
            emblem_rel=emblem_rel,
            is_cta=is_cta,
        )
        out_html = target_dir / f"eterpedia-{slug}-slide-{idx:02d}.html"
        out_html.write_text(full_html, encoding="utf-8")
        html_paths.append(out_html)
        print(f"  [HTML]   {out_html.name} (layout={slide.get('layout') or slide.get('variant')})")

    caption = spec.get("caption")
    if caption:
        cap_text = "\n".join(caption) if isinstance(caption, list) else str(caption)
        if "\u2014" in cap_text or "\u2013" in cap_text:
            raise CarouselValidationError("Caption mengandung em/en dash ('—'). Gunakan koma atau titik dua.")
        cap_file = target_dir / f"eterpedia-{slug}-caption.txt"
        cap_file.write_text(cap_text.strip() + "\n", encoding="utf-8")
        print(f"  [TEXT]   {cap_file.name}")

    if not do_render:
        return []

    png_paths = render_pngs(html_paths, scale=scale)
    sheet_path = target_dir / f"eterpedia-{slug}-contact-sheet.jpg"
    build_contact_sheet(png_paths, sheet_path)
    if sheet_path.exists():
        print(f"  [SHEET]  {sheet_path.name}")
    return png_paths


def main() -> None:
    parser = argparse.ArgumentParser(description="Build & render @eterpedia.mc Instagram carousel to HD PNG.")
    parser.add_argument("spec", type=Path, help="Path to post.json specification file")
    parser.add_argument("--out-dir", type=Path, default=None, help="Output directory (defaults to spec directory)")
    parser.add_argument("--scale", type=int, default=2, help="Device scale factor (default 2 -> 2160x2700 PNG HD)")
    parser.add_argument("--no-render", action="store_true", help="Generate HTML only without Playwright PNG capture")
    args = parser.parse_args()

    try:
        build_from_json(args.spec, out_dir=args.out_dir, scale=args.scale, do_render=not args.no_render)
    except (CarouselValidationError, FileNotFoundError) as exc:
        print(f"\n[ERROR] {exc}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
