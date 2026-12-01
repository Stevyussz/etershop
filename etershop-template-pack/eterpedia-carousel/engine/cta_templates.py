"""4 Reusable EterShop Soft-Promote Final Slide Templates for @eterpedia.mc.

Each variant bridges community engagement (@eterpedia.mc question + save/share)
smoothly into a relevant EterShop offering (etershop.eterverse.my.id) without feeling like a generic ad:

1. cta-hosting         — Server Hosting & Setup Server Minecraft
2. cta-topup           — Top Up Game, Diamond & PPOB Otomatis 24 Jam via QRIS
3. cta-minecraft-shop  — Skin Custom, Addon, Realms & Kebutuhan Minecraft
4. cta-community       — Community Hangout + All-in-One EterShop Chest Bridge
"""

from typing import Any, Dict, List
from .sprites import pixel_icon
from .styles import esc, pxnum

CTA_PRESETS: Dict[str, Dict[str, Any]] = {
    "cta-hosting": {
        "art": "cta/cta-hosting-art.jpg",
        "tag": "SERVER & SETUP MINECRAFT",
        "headline": "Mau mabar tanpa pusing urus lag?",
        "sub": "Buka server bareng teman atau serahkan setup plugin ke tim EterShop.",
        "perks": [
            ("server", "Hosting Stabil"),
            ("pickaxe", "Jasa Setup Server"),
            ("qris", "QRIS / Bisa DP 50%"),
        ],
        "button": "Cek hosting Minecraft",
    },
    "cta-topup": {
        "art": "cta/cta-topup-art.jpg",
        "tag": "TOP UP OTOMATIS 24 JAM",
        "headline": "Butuh top up cepat buat mabar?",
        "sub": "Diamond game, voucher, pulsa, token PLN & e-wallet langsung masuk hitungan detik.",
        "perks": [
            ("coin", "Harga Pelajar"),
            ("qris", "Bayar Pakai QRIS"),
            ("check", "Proses Otomatis"),
        ],
        "button": "Top up pakai QRIS",
    },
    "cta-minecraft-shop": {
        "art": "cta/cta-shop-art.jpg",
        "tag": "TOKO DIGITAL MINECRAFT",
        "headline": "Pengen tampil beda pas mabar?",
        "sub": "Pesan skin custom, addon, Realms, sampai website komunitas langsung di web.",
        "perks": [
            ("crown", "Skin & Addon Custom"),
            ("chest", "Realms & Desain"),
            ("chat", "Chat Admin + DP 50%"),
        ],
        "button": "Buka toko Minecraft",
    },
    "cta-community": {
        "art": "cta/cta-community-art.jpg",
        "tag": "DIDUKUNG OLEH ETERSHOP",
        "headline": "Semua kebutuhan servermu, satu peti.",
        "sub": "Dari hosting server Minecraft, jasa custom, sampai top up game otomatis via QRIS.",
        "perks": [
            ("server", "Hosting & Realms"),
            ("crown", "Skin & Addon"),
            ("qris", "Top Up QRIS 24 Jam"),
        ],
        "button": "Mampir ke EterShop",
    },
}


def render_cta_slide(
    slide: Dict[str, Any],
    *,
    cta_art_src: str,
    etershop_logo_src: str,
) -> str:
    variant = str(slide.get("layout") or slide.get("variant") or "cta-community")
    preset = CTA_PRESETS[variant]

    prompt_hl = str(slide["prompt_headline"])
    prompt_body = str(slide.get("prompt_body") or "Tulis di kolom komentar dan save postingan ini biar gampang dicari pas mabar!")

    offer_hl = str(slide.get("offer_headline") or preset["headline"])
    offer_sub = str(slide.get("offer_sub") or preset["sub"])
    button_label = str(slide.get("button_label") or preset["button"])

    custom_perks: List[List[str]] | None = slide.get("perks")
    perks = custom_perks if custom_perks else preset["perks"]

    perk_chips = []
    for ic, label in perks[:3]:
        perk_chips.append(
            '<div class="px-slot" style="flex:1;padding:12px 14px;display:flex;align-items:center;gap:10px">'
            f'{pixel_icon(str(ic), 20, "#2D6914")}'
            f'<span style="font-size:20px;font-weight:700;color:#2E2216;line-height:1.2">{esc(label)}</span>'
            "</div>"
        )

    return f"""
    <!-- Top Community Discussion Card -->
    <section class="px-card" style="padding:26px 34px">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:20px">
        <div style="min-width:0">
          <div class="font-pixel" style="font-size:42px;line-height:1.08;color:#2E2216">{pxnum(esc(prompt_hl))}</div>
          <p style="font-size:24px;font-weight:600;line-height:1.38;color:#5E4A33;margin-top:10px">{esc(prompt_body)}</p>
        </div>
      </div>
      <div style="display:flex;gap:12px;margin-top:18px">
        <div class="px-slot" style="padding:9px 16px;display:inline-flex;align-items:center;gap:10px">
          {pixel_icon("chat", 18, "#2D6914")}
          <span class="font-pixel" style="font-size:19px;color:#2E2216">Komen di bawah</span>
        </div>
        <div class="px-slot" style="padding:9px 16px;display:inline-flex;align-items:center;gap:10px">
          {pixel_icon("bookmark", 18, "#8A5A00")}
          <span class="font-pixel" style="font-size:19px;color:#2E2216">Save buat mabar</span>
        </div>
        <div class="px-slot" style="padding:9px 16px;display:inline-flex;align-items:center;gap:10px">
          {pixel_icon("heart", 18, "#B8322A")}
          <span class="font-pixel" style="font-size:19px;color:#2E2216">Follow @eterpedia.mc</span>
        </div>
      </div>
    </section>

    <!-- Bottom EterShop Soft-Promote Bridge Card -->
    <section class="px-card" style="margin-top:24px;flex:1;display:flex;flex-direction:column;overflow:hidden">
      <div style="flex:1 1 auto;min-height:295px;position:relative;border-bottom:5px solid #2E2216;background:#191D36;overflow:hidden">
        <img src="{esc(cta_art_src)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block" alt="">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(25,29,54,0.05) 0%,rgba(25,29,54,0.62) 100%)"></div>

        <!-- Official EterShop Brand Crest -->
        <div style="position:absolute;left:24px;bottom:20px;background:#191D36;border:4px solid #2E2216;
                    box-shadow:5px 5px 0 #2E2216;padding:10px 18px;display:flex;align-items:center;gap:14px">
          <img src="{esc(etershop_logo_src)}" style="width:46px;height:46px;display:block;border:2px solid #00DCFE" alt="EterShop">
          <div>
            <div class="font-pixel" style="font-size:28px;line-height:1;color:#FFFBF0">
              Eter<span style="color:#F2B318">Shop</span>
            </div>
            <div style="font-size:15px;font-weight:700;color:#00DCFE;margin-top:3px">{esc(preset["tag"])}</div>
          </div>
        </div>
      </div>

      <div style="padding:24px 32px;display:flex;flex-direction:column;gap:14px;
                  background:linear-gradient(180deg,#FFFBF0 0%,#F7EFDC 100%)">
        <div>
          <div class="font-pixel" style="font-size:37px;line-height:1.1;color:#2E2216">{pxnum(esc(offer_hl))}</div>
          <p style="font-size:23px;font-weight:600;line-height:1.38;color:#5E4A33;margin-top:8px">{esc(offer_sub)}</p>
        </div>

        <div style="display:flex;gap:12px;margin-top:12px">
          {"".join(perk_chips)}
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:14px">
          <div class="font-pixel" style="background:#F2B318;color:#2E2216;border:4px solid #2E2216;
               box-shadow:inset 3px 3px 0 #FFF1C2, 5px 5px 0 #2E2216;padding:14px 26px;font-size:26px;line-height:1">
            {pxnum(esc(button_label))}
          </div>
          <div class="font-mono" style="background:#2E2216;color:#FFF1C2;border:4px solid #2E2216;
               padding:14px 22px;font-size:22px;line-height:1">
            etershop.eterverse.my.id
          </div>
        </div>
      </div>
    </section>
    """
