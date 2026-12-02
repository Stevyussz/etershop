#!/usr/bin/env python3
"""One-Command Builder, RGBA Overlay Generator & FFmpeg MP4 Compositor for @eterpedia.mc Reels.

Usage:
    python3 build_reel.py path/to/reel.json [--video clip.mp4] [--reaction cam.mp4] [--out-dir DIR]

Mandatory Creator Safety Rule:
    Every reel.json MUST include 'creator_handle' and 'creator_platform' so third-party clips/builds
    always display clear on-screen credit AND include creator attribution + DM takedown notice in caption.txt.
"""

import argparse
import json
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List

sys.dont_write_bytecode = True

REELS_ROOT = Path(__file__).resolve().parent
CAROUSEL_ROOT = REELS_ROOT.parent / "eterpedia-carousel"

for p in (REELS_ROOT, CAROUSEL_ROOT):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from PIL import Image  # noqa: E402
from build_carousel import find_browser_executable, resolve_image_rel  # noqa: E402
from engine.cta_templates import CTA_PRESETS  # noqa: E402
from engine.validator import BANNED_BUZZWORDS, CarouselValidationError  # noqa: E402
from reel_engine import (  # noqa: E402
    LAYOUT_VIDEO_SLOTS,
    VALID_REEL_LAYOUTS,
    VALID_REEL_THEMES,
    render_outro_html,
    render_reel_html,
)

INVALID_CREATOR_PLACEHOLDERS = {
    "",
    "-",
    "unknown",
    "tidak diketahui",
    "anonim",
    "anonymous",
    "random",
    "internet",
    "sumber internet",
    "tiktok",
    "youtube",
    "instagram",
}


def validate_reel_spec(spec: Dict[str, Any]) -> None:
    errors: List[str] = []
    if not spec.get("slug"):
        errors.append("Field 'slug' wajib diisi.")
    layout = spec.get("layout", "landscape-spotlight")
    if layout not in VALID_REEL_LAYOUTS:
        errors.append(f"Layout '{layout}' tidak valid. Pilih dari: {sorted(VALID_REEL_LAYOUTS)}.")
    theme = spec.get("theme", "light")
    if theme not in VALID_REEL_THEMES:
        errors.append(f"Theme '{theme}' tidak valid. Pilih dari: {sorted(VALID_REEL_THEMES)}.")
    hl = str(spec.get("headline", ""))
    if not hl or len(hl) > 92:
        errors.append(f"Field 'headline' wajib 1..92 karakter (saat ini {len(hl)}).")

    # Strict Creator Credit / Tag validation
    handle = str(spec.get("creator_handle") or "").strip()
    platform = str(spec.get("creator_platform") or "").strip()
    if handle.lower() in INVALID_CREATOR_PLACEHOLDERS or len(handle) < 2:
        errors.append(
            "Field 'creator_handle' WAJIB diisi dengan username/nama kreator asli video (contoh: '@baww_mc' atau 'Baww'). "
            "Dilarang mengosongkan atau menulis 'unknown'/'internet' demi keamanan hak cipta."
        )
    if not platform or len(platform) < 2:
        errors.append(
            "Field 'creator_platform' WAJIB diisi dengan platform asal video (contoh: 'YouTube', 'TikTok', 'Instagram', 'Reddit')."
        )
    if spec.get("credit") and handle.lstrip("@").lower() not in str(spec["credit"]).lower():
        errors.append(
            f"Field 'credit' ('{spec['credit']}') wajib tetap mencantumkan nama/handle kreator '{handle}'."
        )

    for k in ("headline", "subhook", "credit", "bridge_text", "outro_headline", "outro_sub"):
        val = str(spec.get(k) or "")
        if "\u2014" in val or "\u2013" in val:
            errors.append(f"[{k}] Dilarang memakai em/en dash ('—' / '–').")
        for bw in BANNED_BUZZWORDS:
            if bw in val.lower():
                errors.append(f"[{k}] Dilarang memakai buzzword klise AI '{bw}'.")

    if errors:
        raise CarouselValidationError("Validasi Reels GAGAL:\n- " + "\n- ".join(errors))


def punch_alpha_holes(png_path: Path, holes: List[tuple[int, int, int, int]]) -> None:
    """Guarantee 100% pure RGBA alpha=0 inside each video cutout rectangle."""
    with Image.open(png_path) as im:
        rgba = im.convert("RGBA")
        blank = Image.new("RGBA", rgba.size, (0, 0, 0, 0))
        for (x, y, w, h) in holes:
            crop_zero = blank.crop((x, y, x + w, y + h))
            rgba.paste(crop_zero, (x, y))
        rgba.save(png_path, "PNG")


def probe_video_info(video_path: Path) -> tuple[float, bool]:
    dur_res = subprocess.run(
        [
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", str(video_path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    duration = max(0.5, float(dur_res.stdout.strip() or "5.0"))

    aud_res = subprocess.run(
        [
            "ffprobe", "-v", "error", "-select_streams", "a:0",
            "-show_entries", "stream=codec_type", "-of", "csv=p=0", str(video_path),
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    has_audio = bool(aud_res.stdout.strip())
    return duration, has_audio


def compose_mp4_ffmpeg(
    *,
    video_main: Path,
    video_reaction: Path | None,
    overlay_png: Path,
    outro_png: Path | None,
    outro_seconds: float,
    layout: str,
    out_mp4: Path,
) -> None:
    """Composite input video(s) into the transparent cutout(s) of overlay_png with finite duration lock."""
    slots = LAYOUT_VIDEO_SLOTS[layout]
    dur, has_audio = probe_video_info(video_main)
    dur_str = f"{dur:.3f}"
    temp_main = out_mp4.with_name(out_mp4.stem + ".__main_tmp__.mp4")

    if layout == "portrait-hud":
        x, y, w, h = slots[0]
        fc = (
            f"[0:v]scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},fps=30,setsar=1[vid];"
            f"[1:v]format=rgba[ovr];"
            f"[vid][ovr]overlay=0:0:format=auto:shortest=1,format=yuv420p[vout]"
        )
        cmd = [
            "ffmpeg", "-y",
            "-i", str(video_main),
            "-loop", "1", "-t", dur_str, "-i", str(overlay_png),
            "-filter_complex", fc,
            "-map", "[vout]",
        ]
    elif layout == "split-reaction":
        (x1, y1, w1, h1), (x2, y2, w2, h2) = slots
        sec_video = video_reaction or video_main
        fc = (
            f"color=c=#1B140E:s=1080x1920:r=30:d={dur_str}[base];"
            f"[0:v]scale={w1}:{h1}:force_original_aspect_ratio=increase,crop={w1}:{h1},fps=30,setsar=1[vtop];"
            f"[1:v]scale={w2}:{h2}:force_original_aspect_ratio=increase,crop={w2}:{h2},fps=30,setsar=1[vbot];"
            f"[base][vtop]overlay={x1}:{y1}:shortest=1[tmp1];"
            f"[tmp1][vbot]overlay={x2}:{y2}:shortest=1[tmp2];"
            f"[2:v]format=rgba[ovr];"
            f"[tmp2][ovr]overlay=0:0:format=auto:shortest=1,format=yuv420p[vout]"
        )
        cmd = [
            "ffmpeg", "-y",
            "-i", str(video_main),
            "-i", str(sec_video),
            "-loop", "1", "-t", dur_str, "-i", str(overlay_png),
            "-filter_complex", fc,
            "-map", "[vout]",
        ]
    else:
        x, y, w, h = slots[0]
        fc = (
            f"color=c=#1B140E:s=1080x1920:r=30:d={dur_str}[base];"
            f"[0:v]scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},fps=30,setsar=1[vid];"
            f"[base][vid]overlay={x}:{y}:shortest=1[staged];"
            f"[1:v]format=rgba[ovr];"
            f"[staged][ovr]overlay=0:0:format=auto:shortest=1,format=yuv420p[vout]"
        )
        cmd = [
            "ffmpeg", "-y",
            "-i", str(video_main),
            "-loop", "1", "-t", dur_str, "-i", str(overlay_png),
            "-filter_complex", fc,
            "-map", "[vout]",
        ]

    if has_audio:
        cmd += ["-map", "0:a:0", "-c:a", "aac", "-b:a", "160k"]
    cmd += [
        "-t", dur_str,
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast", "-crf", "20",
        str(temp_main),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

    if not outro_png:
        temp_main.replace(out_mp4)
        return

    outro_dur = f"{outro_seconds:.2f}"
    temp_outro = out_mp4.with_name(out_mp4.stem + ".__outro_tmp__.mp4")
    outro_cmd = [
        "ffmpeg", "-y",
        "-loop", "1", "-t", outro_dur, "-i", str(outro_png),
    ]
    if has_audio:
        outro_cmd += ["-f", "lavfi", "-t", outro_dur, "-i", "anullsrc=channel_layout=stereo:sample_rate=44100"]
    outro_cmd += [
        "-t", outro_dur,
        "-vf", "fade=t=in:st=0:d=0.25,format=yuv420p,fps=30,setsar=1",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast", "-crf", "20",
    ]
    if has_audio:
        outro_cmd += ["-c:a", "aac", "-b:a", "160k"]
    outro_cmd.append(str(temp_outro))
    subprocess.run(outro_cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

    if has_audio:
        concat_fc = (
            "[0:v]fps=30,scale=1080:1920,setsar=1[v0];"
            "[0:a]aresample=44100,aformat=sample_layouts=stereo[a0];"
            "[1:v]fps=30,scale=1080:1920,setsar=1[v1];"
            "[1:a]aresample=44100,aformat=sample_layouts=stereo[a1];"
            "[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]"
        )
        concat_cmd = [
            "ffmpeg", "-y", "-i", str(temp_main), "-i", str(temp_outro),
            "-filter_complex", concat_fc, "-map", "[v]", "-map", "[a]",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast", "-crf", "20",
            "-c:a", "aac", "-b:a", "160k", str(out_mp4),
        ]
    else:
        concat_fc = (
            "[0:v]fps=30,scale=1080:1920,setsar=1[v0];"
            "[1:v]fps=30,scale=1080:1920,setsar=1[v1];"
            "[v0][v1]concat=n=2:v=1:a=0[v]"
        )
        concat_cmd = [
            "ffmpeg", "-y", "-i", str(temp_main), "-i", str(temp_outro),
            "-filter_complex", concat_fc, "-map", "[v]",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast", "-crf", "20",
            str(out_mp4),
        ]
    subprocess.run(concat_cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    temp_main.unlink(missing_ok=True)
    temp_outro.unlink(missing_ok=True)


def ensure_caption_attribution(raw_caption: str, handle: str, platform: str, source_url: str | None) -> str:
    """Ensure every Reels caption explicitly credits/tags the original creator & includes DM removal safety."""
    lines = [ln.rstrip() for ln in raw_caption.strip().splitlines()]
    joined_lower = "\n".join(lines).lower()
    credit_line = f"Credit / Sumber Video: {handle} ({platform})" + (f" | {source_url}" if source_url else "")
    dm_line = "DM @eterpedia.mc jika ingin pembaruan credit atau permintaan penurunan konten."

    has_handle = handle.lstrip("@").lower() in joined_lower
    has_dm_notice = "penurunan konten" in joined_lower or "removal" in joined_lower

    # Insert right before hashtag line if hashtags are at the end
    hashtag_idx = None
    if lines and lines[-1].lstrip().startswith("#"):
        hashtag_idx = len(lines) - 1

    extra: List[str] = []
    if not has_handle:
        extra.append(credit_line)
    if not has_dm_notice:
        extra.append(dm_line)

    if extra:
        block = [""] + extra
        if hashtag_idx is not None:
            lines = lines[:hashtag_idx] + block + [""] + lines[hashtag_idx:]
        else:
            lines = lines + block

    return "\n".join(lines).strip() + "\n"


def build_reel(
    spec_file: Path,
    *,
    video_override: Path | None = None,
    reaction_override: Path | None = None,
    out_dir: Path | None = None,
) -> Dict[str, Path]:
    from playwright.sync_api import sync_playwright

    spec_file = spec_file.resolve()
    spec_dir = spec_file.parent
    target_dir = (out_dir or spec_dir).resolve()
    target_dir.mkdir(parents=True, exist_ok=True)

    spec = json.loads(spec_file.read_text(encoding="utf-8"))
    validate_reel_spec(spec)

    slug = str(spec["slug"])
    layout = str(spec.get("layout") or "landscape-spotlight")
    include_outro = bool(spec.get("outro", False))
    outro_seconds = float(spec.get("outro_seconds", 2.0))
    creator_handle = str(spec["creator_handle"]).strip()
    creator_platform = str(spec["creator_platform"]).strip()
    source_url = str(spec.get("source_url") or "").strip() or None

    emblem_rel = resolve_image_rel("brand/eterpedia-emblem.png", spec_dir, target_dir)
    logo_rel = resolve_image_rel("brand/etershop-logo.png", spec_dir, target_dir)

    thumbs_rel: List[str] = []
    raw_thumbs = spec.get("preview_images") or ([spec["preview_image"]] if spec.get("preview_image") else [])
    for rt in raw_thumbs:
        thumbs_rel.append(resolve_image_rel(str(rt), spec_dir, target_dir))

    overlay_html_path = target_dir / f"eterpedia-{slug}-overlay.html"
    cover_html_path = target_dir / f"eterpedia-{slug}-cover.html"
    overlay_png_path = target_dir / f"eterpedia-{slug}-overlay.png"
    cover_png_path = target_dir / f"eterpedia-{slug}-cover.png"

    overlay_html_path.write_text(
        render_reel_html(spec, emblem_src=emblem_rel, etershop_logo_src=logo_rel, preview_thumbs=None),
        encoding="utf-8",
    )
    cover_html_path.write_text(
        render_reel_html(
            spec,
            emblem_src=emblem_rel,
            etershop_logo_src=logo_rel,
            preview_thumbs=thumbs_rel if thumbs_rel else None,
        ),
        encoding="utf-8",
    )

    outro_html_path: Path | None = None
    outro_png_path: Path | None = None
    if include_outro:
        variant = str(spec.get("outro_variant") or "cta-community")
        preset = CTA_PRESETS.get(variant, CTA_PRESETS["cta-community"])
        cta_art_rel = resolve_image_rel(str(spec.get("outro_image") or preset["art"]), spec_dir, target_dir)
        outro_html_path = target_dir / f"eterpedia-{slug}-outro.html"
        outro_png_path = target_dir / f"eterpedia-{slug}-outro.png"
        outro_html_path.write_text(
            render_outro_html(spec, emblem_src=emblem_rel, etershop_logo_src=logo_rel, cta_art_src=cta_art_rel),
            encoding="utf-8",
        )

    print(f"=== Building @eterpedia.mc Reel: {slug} (layout={layout}, theme={spec.get('theme', 'light')}, credit={creator_platform}/{creator_handle}) ===")

    exe = find_browser_executable()
    with sync_playwright() as p:
        kwargs: Dict[str, Any] = {"args": ["--no-sandbox", "--disable-gpu"]}
        if exe:
            kwargs["executable_path"] = exe
        browser = p.chromium.launch(**kwargs)
        ctx = browser.new_context(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)

        page = ctx.new_page()
        page.goto(overlay_html_path.as_uri(), wait_until="networkidle")
        page.evaluate("() => document.fonts ? document.fonts.ready : Promise.resolve()")
        page.screenshot(path=str(overlay_png_path), type="png", omit_background=True)
        page.close()

        if layout != "portrait-hud":
            punch_alpha_holes(overlay_png_path, LAYOUT_VIDEO_SLOTS[layout])
        print(f"  [OVERLAY RGBA] {overlay_png_path.name} (1080x1920 transparent cutout)")

        page = ctx.new_page()
        page.goto(cover_html_path.as_uri(), wait_until="networkidle")
        page.evaluate("() => document.fonts ? document.fonts.ready : Promise.resolve()")
        page.screenshot(path=str(cover_png_path), type="png")
        page.close()
        print(f"  [COVER PNG]    {cover_png_path.name} (1080x1920)")

        if outro_html_path and outro_png_path:
            page = ctx.new_page()
            page.goto(outro_html_path.as_uri(), wait_until="networkidle")
            page.evaluate("() => document.fonts ? document.fonts.ready : Promise.resolve()")
            page.screenshot(path=str(outro_png_path), type="png")
            page.close()
            print(f"  [OUTRO PNG]    {outro_png_path.name} (1080x1920)")

        browser.close()

    outputs: Dict[str, Path] = {"overlay": overlay_png_path, "cover": cover_png_path}
    if outro_png_path:
        outputs["outro"] = outro_png_path

    # Always generate caption with enforced creator attribution & DM removal notice
    raw_cap = spec.get("caption") or f"{spec['headline']}\n\n#MinecraftIndonesia #Eterpedia #EterShop"
    cap_str = "\n".join(raw_cap) if isinstance(raw_cap, list) else str(raw_cap)
    if "\u2014" in cap_str or "\u2013" in cap_str:
        raise CarouselValidationError("Caption Reels mengandung em/en dash ('—').")
    final_cap = ensure_caption_attribution(cap_str, creator_handle, creator_platform, source_url)
    cap_path = target_dir / f"eterpedia-{slug}-caption.txt"
    cap_path.write_text(final_cap, encoding="utf-8")
    outputs["caption"] = cap_path
    print(f"  [CAPTION]      {cap_path.name} (verified credit: {creator_handle})")

    vid_raw = video_override or (Path(spec["video"]) if spec.get("video") else None)
    if vid_raw:
        vid_path = vid_raw if vid_raw.is_absolute() else (spec_dir / vid_raw)
        if not vid_path.exists():
            raise FileNotFoundError(f"File video sumber tidak ditemukan: {vid_path}")
        react_raw = reaction_override or (Path(spec["reaction_video"]) if spec.get("reaction_video") else None)
        react_path = (react_raw if react_raw.is_absolute() else (spec_dir / react_raw)) if react_raw else None

        out_mp4 = target_dir / f"eterpedia-{slug}-reel.mp4"
        compose_mp4_ffmpeg(
            video_main=vid_path.resolve(),
            video_reaction=react_path.resolve() if react_path else None,
            overlay_png=overlay_png_path,
            outro_png=outro_png_path if include_outro else None,
            outro_seconds=outro_seconds,
            layout=layout,
            out_mp4=out_mp4,
        )
        outputs["mp4"] = out_mp4
        print(f"  [VIDEO MP4]    {out_mp4.name} (1080x1920 H.264)")

    return outputs


def main() -> None:
    parser = argparse.ArgumentParser(description="Build @eterpedia.mc Reels RGBA overlay, cover, and optional MP4.")
    parser.add_argument("spec", type=Path, help="Path to reel.json specification")
    parser.add_argument("--video", type=Path, default=None, help="Optional source video (.mp4/.mov) to auto-composite")
    parser.add_argument("--reaction", type=Path, default=None, help="Optional second reaction video for split-reaction")
    parser.add_argument("--out-dir", type=Path, default=None, help="Output directory")
    args = parser.parse_args()

    try:
        build_reel(args.spec, video_override=args.video, reaction_override=args.reaction, out_dir=args.out_dir)
    except (CarouselValidationError, FileNotFoundError, subprocess.CalledProcessError) as exc:
        print(f"\n[ERROR] {exc}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
