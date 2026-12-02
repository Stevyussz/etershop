"""5 Community-First Closing Slide Variants for @eterpedia.mc Carousel Engine.

Designed for organic growth & viewer trust (85% @eterpedia.mc community interaction + 15% calm EterShop co-branding):
1. cta-pure            — 100% pure @eterpedia.mc community engagement & DM submission invite (zero promo)
2. cta-community       — Community hangout + calm 'Bagian dari ekosistem EterShop' whisper note
3. cta-hosting         — Community discussion + calm whisper note for mabar server hosting
4. cta-topup           — Community discussion + calm whisper note for game top-up needs
5. cta-minecraft-shop  — Community discussion + calm whisper note for custom skin/addon/Realms
"""

from typing import Any, Dict
from .sprites import pixel_icon
from .styles import esc, pxnum

CTA_PRESETS: Dict[str, Dict[str, Any]] = {
    "cta-pure": {
        "art": "cta/cta-community-art.jpg",
        "kicker": "NGOBROL KOMUNITAS",
        "whisper_title": "Punya temuan fakta unik atau build keren?",
        "whisper_note": "Tag atau kirim lewat DM ke @eterpedia.mc biar karya atau info kamu diangkat di konten berikutnya.",
        "show_etershop": False,
        "tag": "KOMUNITAS ETERPEDIA",
    },
    "cta-hosting": {
        "art": "cta/cta-hosting-art.jpg",
        "kicker": "DISKUSI SERVER & MABAR",
        "whisper_title": "Didukung oleh EterShop",
        "whisper_note": "Tempat patungan server & setup mabar santai bareng teman.",
        "show_etershop": True,
        "tag": "EKOSISTEM ETERSHOP",
    },
    "cta-topup": {
        "art": "cta/cta-topup-art.jpg",
        "kicker": "DISKUSI UPDATE & GAME",
        "whisper_title": "Didukung oleh EterShop",
        "whisper_note": "Rumah komunitas & kebutuhan top up mabar praktis kapan saja.",
        "show_etershop": True,
        "tag": "EKOSISTEM ETERSHOP",
    },
    "cta-minecraft-shop": {
        "art": "cta/cta-shop-art.jpg",
        "kicker": "OBROLAN PEMAIN MINECRAFT",
        "whisper_title": "Didukung oleh EterShop",
        "whisper_note": "Tempat cari skin custom, addon & kebutuhan mabar Minecraft.",
        "show_etershop": True,
        "tag": "EKOSISTEM ETERSHOP",
    },
    "cta-community": {
        "art": "cta/cta-community-art.jpg",
        "kicker": "RUANG KOMUNITAS",
        "whisper_title": "Bagian dari ekosistem EterShop",
        "whisper_note": "Komunitas info Minecraft & rumah kebutuhan mabar Indonesia.",
        "show_etershop": True,
        "tag": "EKOSISTEM ETERSHOP",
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
    prompt_body = str(
        slide.get("prompt_body")
        or "Tulis pendapatmu di kolom komentar, dan save postingan ini biar gampang dibuka lagi pas mabar!"
    )
    whisper_note = str(slide.get("whisper_note") or slide.get("offer_sub") or preset["whisper_note"])
    whisper_title = str(slide.get("whisper_title") or preset["whisper_title"])

    hlen = len(prompt_hl)
    hsize = 52 if hlen <= 38 else (46 if hlen <= 52 else 42)

    if preset["show_etershop"]:
        bottom_strip = f"""
    <!-- 15% Calm Editorial Whisper Co-Brand Note (Zero Hard-Sell) -->
    <section class="px-slot" style="margin-top:22px;padding:18px 26px;background:#F7EFDC;border:3px solid #2E2216;
                display:flex;align-items:center;justify-content:space-between;gap:20px">
      <div style="display:flex;align-items:center;gap:16px;min-width:0">
        <img src="{esc(etershop_logo_src)}" style="width:44px;height:44px;border:2px solid #2E2216;background:#191D36;flex:none;display:block" alt="EterShop">
        <div style="min-width:0">
          <div style="font-size:18px;font-weight:800;color:#2E2216;line-height:1.2">{esc(whisper_title)}</div>
          <div style="font-size:18px;font-weight:600;color:#5E4A33;margin-top:3px;line-height:1.3">{esc(whisper_note)}</div>
        </div>
      </div>
      <div class="font-mono" style="background:#EFE4CA;color:#4E3420;border:2px solid #2E2216;
           padding:9px 16px;font-size:17px;line-height:1;flex:none">
        etershop.eterverse.my.id
      </div>
    </section>
    """
    else:
        bottom_strip = f"""
    <!-- Pure @eterpedia.mc Community Contribution Note -->
    <section class="px-slot" style="margin-top:22px;padding:18px 26px;background:#E8F5DF;border:3px solid #2E2216;
                display:flex;align-items:center;gap:16px">
      <div style="width:44px;height:44px;background:#2D6914;border:2px solid #2E2216;display:flex;align-items:center;justify-content:center;flex:none">
        {pixel_icon("compass", 22, "#FFFBF0")}
      </div>
      <div style="min-width:0">
        <div style="font-size:19px;font-weight:800;color:#2E2216;line-height:1.2">{esc(whisper_title)}</div>
        <div style="font-size:18px;font-weight:600;color:#2D6914;margin-top:3px;line-height:1.3">{esc(whisper_note)}</div>
      </div>
    </section>
    """

    return f"""
    <!-- 85% Primary @eterpedia.mc Community Hangout & Engagement Card -->
    <section class="px-card" style="flex:1;display:flex;flex-direction:column;overflow:hidden">
      <div style="flex:1 1 auto;min-height:460px;position:relative;border-bottom:5px solid #2E2216;background:#2E2216;overflow:hidden">
        <img src="{esc(cta_art_src)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block" alt="">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(46,34,22,0.12) 0%,rgba(46,34,22,0.02) 48%,rgba(46,34,22,0.58) 100%)"></div>

        <div style="position:absolute;left:24px;top:24px;background:rgba(46,34,22,0.92);color:#FFFBF0;
                    border:3px solid #F2B318;box-shadow:4px 4px 0 rgba(0,0,0,0.4);padding:9px 16px;
                    display:flex;align-items:center;gap:10px">
          {pixel_icon("chat", 18, "#F2B318")}
          <span class="font-ui-badge" style="font-size:16px;line-height:1">{esc(preset["kicker"])}</span>
        </div>
      </div>

      <div style="flex:none;padding:34px 42px 32px 42px;display:flex;flex-direction:column;gap:24px;
                  background:linear-gradient(180deg,#FFFBF0 0%,#FAF3E3 100%);position:relative">
        <div style="position:absolute;left:0;right:0;top:0;height:8px;
                    background:linear-gradient(90deg,#3F8A1F 0%,#3F8A1F 70%,#F2B318 70%,#F2B318 100%);
                    border-bottom:3px solid #2E2216"></div>

        <div>
          <h2 class="font-pixel" style="font-size:{hsize}px;line-height:1.1;color:#2E2216;margin-top:6px">{pxnum(esc(prompt_hl))}</h2>
          <p style="font-size:26px;font-weight:600;line-height:1.44;color:#5E4A33;margin-top:16px">{esc(prompt_body)}</p>
        </div>

        <div style="display:flex;gap:16px;align-items:stretch">
          <div class="px-slot" style="flex:1;padding:18px 18px;display:flex;flex-direction:column;gap:8px;background:#FFFBF0">
            <div style="display:flex;align-items:center;gap:10px">
              {pixel_icon("chat", 20, "#2D6914")}
              <span style="font-size:21px;font-weight:800;color:#2E2216">Komentar</span>
            </div>
            <span style="font-size:17px;font-weight:600;color:#5E4A33;line-height:1.3">Cerita pengalamanmu</span>
          </div>

          <div class="px-slot" style="flex:1;padding:18px 18px;display:flex;flex-direction:column;gap:8px;background:#FFFBF0">
            <div style="display:flex;align-items:center;gap:10px">
              {pixel_icon("bookmark", 20, "#8A5A00")}
              <span style="font-size:21px;font-weight:800;color:#2E2216">Save Dulu</span>
            </div>
            <span style="font-size:17px;font-weight:600;color:#5E4A33;line-height:1.3">Biar gampang dicari</span>
          </div>

          <div style="flex:1.25;padding:18px 20px;background:#2D6914;border:3px solid #2E2216;
                      box-shadow:inset 3px 3px 0 #6DBA3A, 4px 4px 0 #2E2216;display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;align-items:center;gap:10px">
              {pixel_icon("heart", 20, "#F2B318")}
              <span style="font-size:21px;font-weight:800;color:#FFFBF0">Follow @eterpedia.mc</span>
            </div>
            <span style="font-size:17px;font-weight:600;color:#E8F5DF;line-height:1.3">Info &amp; fakta seru tiap hari</span>
          </div>
        </div>
      </div>
    </section>

    {bottom_strip}
    """
