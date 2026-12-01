#!/usr/bin/env python3
"""Builds and renders the official @eterpedia.mc 1080x1080 (2160x2160 @2x) Instagram Avatar.

Designed specifically so all key elements sit cleanly inside Instagram's circular crop mask.
"""

import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.dont_write_bytecode = True
ENGINE_ROOT = Path(__file__).resolve().parent
PACK_ROOT = ENGINE_ROOT.parent
OUT_DIR = PACK_ROOT / "eterpedia-avatar"
EMBLEM = ENGINE_ROOT / "assets" / "brand" / "eterpedia-emblem.png"

from build_carousel import find_browser_executable  # noqa: E402


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    emblem_rel = os.path.relpath(EMBLEM.resolve(), OUT_DIR.resolve()).replace("\\", "/")

    html = f"""<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@700&display=swap" rel="stylesheet">
<style>
  * {{ margin: 0; padding: 0; box-sizing: border-box; }}
  html, body {{
    width: 1080px;
    height: 1080px;
    overflow: hidden;
    background: #1E2A1A;
  }}
  .bg {{
    position: absolute;
    inset: 0;
    width: 1080px;
    height: 1080px;
    object-fit: cover;
    display: block;
  }}
  .canvas {{
    width: 1080px;
    height: 1080px;
    position: relative;
    background: radial-gradient(circle at 50% 44%, #2B4223 0%, #1E2A1A 66%, #141D11 100%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }}
  .emblem-wrap {{
    width: 760px;
    height: 760px;
    position: relative;
    margin-top: -54px;
    display: flex;
    align-items: center;
    justify-content: center;
  }}
  .emblem-wrap img {{
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }}
  .plate {{
    position: absolute;
    bottom: 150px;
    left: 50%;
    transform: translateX(-50%);
    white-space: nowrap;
    background: #F2B318;
    color: #2E2216;
    border: 8px solid #2E2216;
    box-shadow: inset 6px 6px 0 #FFF1C2, 0 10px 0 #141D11;
    padding: 14px 38px 16px 38px;
    font-family: 'Pixelify Sans', monospace;
    font-weight: 700;
    font-size: 54px;
    letter-spacing: 0.01em;
    line-height: 1;
    z-index: 5;
  }}
</style>
</head>
<body>
  <div class="canvas">
    <img class="bg" src="{emblem_rel}" alt="@eterpedia.mc">
    <div class="plate">@eterpedia.mc</div>
  </div>
</body>
</html>
"""
    html_file = OUT_DIR / "eterpedia-avatar.html"
    png_file = OUT_DIR / "eterpedia-avatar.png"
    html_file.write_text(html, encoding="utf-8")

    exe = find_browser_executable()
    with sync_playwright() as p:
        kwargs = {"args": ["--no-sandbox", "--disable-gpu"]}
        if exe:
            kwargs["executable_path"] = exe
        browser = p.chromium.launch(**kwargs)
        ctx = browser.new_context(viewport={"width": 1080, "height": 1080}, device_scale_factor=2)
        page = ctx.new_page()
        page.goto(html_file.resolve().as_uri(), wait_until="networkidle")
        page.evaluate("() => document.fonts ? document.fonts.ready : Promise.resolve()")
        page.screenshot(path=str(png_file), type="png")
        browser.close()
    print(f"[AVATAR HD] {png_file} (2160x2160)")


if __name__ == "__main__":
    main()
