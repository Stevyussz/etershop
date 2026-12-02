"""Strict validator for Eterpedia Carousel JSON specs (including Weekly 'ModPedia' Series lock).

Enforces:
- Locked slide count (3..10 slides; strictly 6 slides when series == 'modpedia')
- Valid layout & CTA template variants (cta-pure, cta-hosting, cta-topup, cta-minecraft-shop, cta-community)
- Character budgets per field so text never clips or overflows 1080x1350 cards
- Anti-slop rules: forbids em dashes (R-02) and generic AI marketing buzzwords (R-16)
- ModPedia weekly series rules:
  * Exact 6-slide sequence: cover -> spotlight -> checklist -> steps -> big-stat -> cta-*
  * Mandatory edition badge (JAVA ONLY / BEDROCK / JAVA & BEDROCK), download count, and mod author credit
  * Mandatory 5 fixed weekly rubric criteria (1..5 score) + final_score:
    ['Fungsi', 'Visual', 'Performa', 'Gampang dipasang', 'Worth it buat mabar']
  * Real Modrinth / CurseForge screenshots only (no AI images on mod slides) + version & check date
"""

from typing import Any, Dict, List

VALID_CONTENT_LAYOUTS = {
    "spotlight",
    "checklist",
    "versus",
    "big-stat",
    "steps",
    "patch-table",
}

VALID_CTA_VARIANTS = {
    "cta-pure",
    "cta-hosting",
    "cta-topup",
    "cta-minecraft-shop",
    "cta-community",
}

VALID_MODPEDIA_EDITIONS = {
    "JAVA ONLY",
    "BEDROCK",
    "BEDROCK ONLY",
    "JAVA & BEDROCK",
}

MODPEDIA_REQUIRED_RUBRIC = [
    "Fungsi",
    "Visual",
    "Performa",
    "Gampang dipasang",
    "Worth it buat mabar",
]

BANNED_BUZZWORDS = [
    "ai powered",
    "next generation",
    "revolutionary",
    "revolusioner",
    "seamless",
    "cutting edge",
    "ultimate",
    "effortless",
    "game changer",
]


class CarouselValidationError(ValueError):
    """Raised when a carousel JSON spec violates design-lock or anti-slop rules."""


def _walk_strings(obj: Any, path: str = "root") -> List[tuple[str, str]]:
    found: List[tuple[str, str]] = []
    if isinstance(obj, str):
        found.append((path, obj))
    elif isinstance(obj, list):
        for idx, item in enumerate(obj):
            found.extend(_walk_strings(item, f"{path}[{idx}]"))
    elif isinstance(obj, dict):
        for k, v in obj.items():
            if k in ("image", "mod_icon", "slug", "icon", "layout", "variant", "object_position"):
                continue
            found.extend(_walk_strings(v, f"{path}.{k}"))
    return found


def _validate_modpedia(spec: Dict[str, Any], errors: List[str]) -> None:
    slides: List[Dict[str, Any]] = spec["slides"]
    expected_seq = ["cover", "spotlight", "checklist", "steps", "big-stat"]
    if len(slides) != 6:
        errors.append(
            f"[ModPedia] Seri mingguan 'modpedia' wajib tepat 6 slide (saat ini {len(slides)} slide): "
            "cover -> spotlight -> checklist -> steps -> big-stat -> cta."
        )
        return

    for idx, exp_layout in enumerate(expected_seq):
        actual = slides[idx].get("layout")
        if actual != exp_layout:
            errors.append(
                f"[ModPedia] Slide {idx + 1} wajib memakai layout='{exp_layout}' (saat ini '{actual}')."
            )

    cover = slides[0]
    edition = str(cover.get("edition") or "").strip().upper()
    if edition not in VALID_MODPEDIA_EDITIONS:
        errors.append(
            f"[ModPedia] slides[0].edition wajib salah satu dari {sorted(VALID_MODPEDIA_EDITIONS)} (saat ini '{cover.get('edition')}')."
        )
    if not str(cover.get("downloads") or "").strip():
        errors.append("[ModPedia] slides[0].downloads wajib mencantumkan jumlah download asli dari Modrinth/CurseForge.")
    author = str(cover.get("author") or "").strip()
    if not author or author.lower() in {"unknown", "anonim", "-"}:
        errors.append("[ModPedia] slides[0].author wajib mencantumkan nama/tim pembuat mod asli.")

    steps_list = slides[3].get("steps") or []
    if len(steps_list) < 3 or len(steps_list) > 4:
        errors.append("[ModPedia] slides[3].steps (cara pasang) wajib berisi 3 atau 4 langkah urut.")

    stat_slide = slides[4]
    rubric = stat_slide.get("rubric")
    if not isinstance(rubric, list) or len(rubric) != 5:
        errors.append(
            f"[ModPedia] slides[4].rubric wajib berisi tepat 5 rubrik tetap: {MODPEDIA_REQUIRED_RUBRIC}."
        )
    else:
        labels = [str(r.get("label") or "").strip() for r in rubric]
        if labels != MODPEDIA_REQUIRED_RUBRIC:
            errors.append(
                f"[ModPedia] Urutan & nama rubrik wajib persis {MODPEDIA_REQUIRED_RUBRIC} (saat ini {labels})."
            )
        for r in rubric:
            sc = r.get("score")
            if not isinstance(sc, (int, float)) or not (1 <= float(sc) <= 5):
                errors.append(f"[ModPedia] Skor rubrik '{r.get('label')}' wajib angka 1..5 (saat ini {sc}).")

    fscore = stat_slide.get("final_score")
    if not isinstance(fscore, (int, float)) or not (1.0 <= float(fscore) <= 5.0):
        errors.append("[ModPedia] slides[4].final_score wajib angka 1.0..5.0.")

    meta_note = str(stat_slide.get("meta_note") or "").lower()
    if "versi" not in meta_note or ("cek" not in meta_note and "202" not in meta_note):
        errors.append(
            "[ModPedia] slides[4].meta_note wajib mencantumkan nomor versi mod DAN tanggal pengecekan."
        )

    # Ensure screenshots on slides 1..5 come from Modrinth/CurseForge/real mod page (never AI)
    for i in range(5):
        src_txt = str(slides[i].get("source") or "").lower()
        if "ai" in src_txt or ("modrinth" not in src_txt and "curseforge" not in src_txt):
            errors.append(
                f"[ModPedia] slides[{i}].source wajib bersumber dari halaman resmi Modrinth atau CurseForge (bukan gambar AI)."
            )


def validate_spec(spec: Dict[str, Any]) -> None:
    errors: List[str] = []

    slug = spec.get("slug", "")
    if not slug or not isinstance(slug, str):
        errors.append("Field 'slug' wajib diisi (contoh: 'fakta-unik-minecraft').")

    category = spec.get("category", "")
    if not category or len(str(category)) > 16:
        errors.append("Field 'category' wajib diisi dan maksimal 16 karakter (contoh: 'FAKTA', 'UPDATE', 'REVIEW').")

    slides = spec.get("slides")
    if not isinstance(slides, list) or not (3 <= len(slides) <= 10):
        errors.append("Field 'slides' wajib berupa list berisi 3 sampai 10 slide (1 cover + isi + 1 CTA).")
        raise CarouselValidationError("\n".join(errors))

    # Anti-slop text scan (em-dash & buzzwords)
    for path, text in _walk_strings(spec):
        if "\u2014" in text or "\u2013" in text:
            errors.append(f"[{path}] Dilarang memakai em/en dash ('—' / '–'). Gunakan koma, titik dua, atau tanda kurung.")
        lowered = text.lower()
        for bw in BANNED_BUZZWORDS:
            if bw in lowered:
                errors.append(f"[{path}] Dilarang memakai kata klise AI '{bw}'.")

    # Slide 1 must be cover
    first = slides[0]
    if first.get("layout") != "cover":
        errors.append("Slide pertama (slides[0]) wajib memiliki layout='cover'.")
    else:
        hl = str(first.get("headline", ""))
        if not hl or len(hl) > 78:
            errors.append(f"[slides[0].headline] Panjang judul cover wajib 1..78 karakter (saat ini {len(hl)}).")
        sub = str(first.get("subtitle", ""))
        if not sub or len(sub) > 95:
            errors.append(f"[slides[0].subtitle] Panjang subtitle cover wajib 1..95 karakter (saat ini {len(sub)}).")
        if not first.get("image"):
            errors.append("[slides[0].image] Gambar hero cover wajib diisi.")
        if not first.get("source"):
            errors.append("[slides[0].source] Sumber gambar cover wajib dicatat jujur.")

    # Middle slides must use varied content layouts
    middle = slides[1:-1]
    used_layouts = []
    for idx, sl in enumerate(middle, start=2):
        layout = sl.get("layout")
        if layout not in VALID_CONTENT_LAYOUTS:
            errors.append(
                f"[slides[{idx - 1}].layout] Layout '{layout}' tidak dikenal. Pilih dari: {sorted(VALID_CONTENT_LAYOUTS)}."
            )
            continue
        used_layouts.append(layout)
        title = str(sl.get("title", ""))
        if not title or len(title) > 58:
            errors.append(f"[slides[{idx - 1}].title] Panjang judul slide isi wajib 1..58 karakter (saat ini {len(title)}).")
        if not sl.get("image"):
            errors.append(f"[slides[{idx - 1}].image] Gambar gameplay/ilustrasi slide {idx} wajib diisi.")
        if not sl.get("source"):
            errors.append(f"[slides[{idx - 1}].source] Sumber fakta/gambar slide {idx} wajib diisi.")

    if len(middle) >= 3 and len(set(used_layouts)) < 2:
        errors.append(
            "RHYTHM lock: Untuk >=3 slide isi, gunakan minimal 2 variasi layout berbeda agar carousel tidak monoton."
        )

    # Last slide must be one of the 5 Community-First CTA templates
    last = slides[-1]
    variant = last.get("layout") or last.get("variant")
    if variant not in VALID_CTA_VARIANTS:
        errors.append(
            f"[slides[-1]] Slide terakhir wajib memakai salah satu template CTA Eterpedia: {sorted(VALID_CTA_VARIANTS)}."
        )
    else:
        q_hl = str(last.get("prompt_headline", ""))
        if not q_hl or len(q_hl) > 64:
            errors.append(
                f"[slides[-1].prompt_headline] Judul interaksi komunitas wajib 1..64 karakter (saat ini {len(q_hl)})."
            )

    # Series-specific strict rules
    if str(spec.get("series") or "").strip().lower() == "modpedia":
        _validate_modpedia(spec, errors)

    if errors:
        raise CarouselValidationError("Validasi Desain Terkunci GAGAL:\n- " + "\n- ".join(errors))
