"""Strict validator for Eterpedia Carousel JSON specs.

Enforces:
- Locked slide count (4..10 slides), 1 cover first, 1 soft-CTA last
- Valid layout & CTA template variants
- Character budgets per field so text never clips or overflows 1080x1350 cards
- Anti-slop rules: forbids em dashes (R-02) and generic AI marketing buzzwords (R-16)
- Source attribution requirement on content slides (R-17 / R-38)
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
    "cta-hosting",
    "cta-topup",
    "cta-minecraft-shop",
    "cta-community",
}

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
            if k in ("image", "slug", "icon", "layout", "variant", "object_position"):
                continue
            found.extend(_walk_strings(v, f"{path}.{k}"))
    return found


def validate_spec(spec: Dict[str, Any]) -> None:
    errors: List[str] = []

    slug = spec.get("slug", "")
    if not slug or not isinstance(slug, str):
        errors.append("Field 'slug' wajib diisi (contoh: 'fakta-unik-minecraft').")

    category = spec.get("category", "")
    if not category or len(str(category)) > 16:
        errors.append("Field 'category' wajib diisi dan maksimal 16 karakter (contoh: 'FAKTA', 'UPDATE', 'TIPS SERVER').")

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

    # Middle slides must use varied content layouts (avoid 100% monotonous repetition when >=4 content slides)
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

    # Last slide must be one of the 4 EterShop soft-CTA templates
    last = slides[-1]
    variant = last.get("layout") or last.get("variant")
    if variant not in VALID_CTA_VARIANTS:
        errors.append(
            f"[slides[-1]] Slide terakhir wajib memakai salah satu template CTA EterShop: {sorted(VALID_CTA_VARIANTS)}."
        )
    else:
        q_hl = str(last.get("prompt_headline", ""))
        if not q_hl or len(q_hl) > 64:
            errors.append(
                f"[slides[-1].prompt_headline] Judul interaksi komunitas wajib 1..64 karakter (saat ini {len(q_hl)})."
            )

    if errors:
        raise CarouselValidationError("Validasi Desain Terkunci GAGAL:\n- " + "\n- ".join(errors))
