#!/usr/bin/env python3
"""
Google Maps scraper powered by D4Vinci/Scrapling (StealthySession / StealthyFetcher).

Modes:
  1. Batch owned-data mode (`--owned`):
     Reads `data/owned_places_seed.json`, scrapes Google Maps for each owned spot
     in a single persistent Scrapling `StealthySession`, and writes enriched JSON to:
       - `data/places.json`
       - `src/data/scrapedOwnedPlaces.json`
  2. Single-query / URL JSON mode (`--json --input "<url_or_query>"`):
     Scrapes a single Google Maps URL or place search query via Scrapling and prints
     one JSON object to stdout for `/api/scrape-gmaps`.
"""

from __future__ import annotations

import argparse
import glob
import json
import os
import re
import sys
import unicodedata
import urllib.parse
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


HOAN_KIEM_BOUNDS = {
    "minLat": 21.0200,
    "maxLat": 21.0420,
    "minLng": 105.8400,
    "maxLng": 105.8620,
}

ROOT_DIR = Path(__file__).resolve().parent.parent
SEED_PATH = ROOT_DIR / "data" / "owned_places_seed.json"
DATA_PLACES_PATH = ROOT_DIR / "data" / "places.json"
APP_SCRAPED_PATH = ROOT_DIR / "src" / "data" / "scrapedOwnedPlaces.json"


def ensure_executable_path() -> None:
    if os.environ.get("SCRAPLING_EXECUTABLE_PATH") and os.path.isfile(
        os.environ["SCRAPLING_EXECUTABLE_PATH"]
    ):
        return
    candidates = [
        "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell",
        *sorted(
            glob.glob(
                "/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell"
            )
        ),
        *sorted(glob.glob("/ms-playwright/chromium-*/chrome-linux64/chrome")),
    ]
    for path in candidates:
        if os.path.isfile(path):
            os.environ["SCRAPLING_EXECUTABLE_PATH"] = path
            return


def clamp_to_hoan_kiem(lat: float, lng: float) -> Tuple[float, float, bool]:
    in_bounds = (
        HOAN_KIEM_BOUNDS["minLat"] <= lat <= HOAN_KIEM_BOUNDS["maxLat"]
        and HOAN_KIEM_BOUNDS["minLng"] <= lng <= HOAN_KIEM_BOUNDS["maxLng"]
    )
    clamped_lat = round(
        min(HOAN_KIEM_BOUNDS["maxLat"], max(HOAN_KIEM_BOUNDS["minLat"], lat)), 4
    )
    clamped_lng = round(
        min(HOAN_KIEM_BOUNDS["maxLng"], max(HOAN_KIEM_BOUNDS["minLng"], lng)), 4
    )
    return clamped_lat, clamped_lng, not in_bounds


def extract_coords_from_url(url: str) -> Optional[Tuple[float, float]]:
    if not url:
        return None
    m_3d = re.search(r"!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)", url)
    if m_3d:
        return float(m_3d.group(1)), float(m_3d.group(2))
    m_at = re.search(r"@(-?\d{1,3}\.\d+),\s*(-?\d{1,3}\.\d+)", url)
    if m_at:
        return float(m_at.group(1)), float(m_at.group(2))
    m_q = re.search(
        r"[?&](?:q|ll|query|center|destination)=(-?\d{1,3}\.\d+)(?:%2C|,)\s*(-?\d{1,3}\.\d+)",
        url,
        re.IGNORECASE,
    )
    if m_q:
        return float(m_q.group(1)), float(m_q.group(2))
    return None


def infer_zone_from_address(address: str, lat: float, lng: float, fallback: str = "Old Quarter") -> str:
    lower = (address or "").lower()
    zone_rules = [
        ("tạ hiện", "Tạ Hiện"),
        ("lương ngọc quyến", "Tạ Hiện"),
        ("đồng xuân", "Đồng Xuân"),
        ("hàng khoai", "Đồng Xuân"),
        ("hàng lược", "Phùng Hưng"),
        ("phùng hưng", "Phùng Hưng"),
        ("hàng buồm", "Hàng Buồm"),
        ("mã mây", "Hàng Buồm"),
        ("chương dương", "Chương Dương"),
        ("hàm tử quan", "Chương Dương"),
        ("lý nam đế", "Cửa Đông"),
        ("cửa đông", "Cửa Đông"),
        ("nhà thờ", "Nhà Thờ"),
        ("lý quốc sư", "Nhà Thờ"),
        ("hàng trống", "Nhà Thờ"),
        ("tràng tiền", "Tràng Tiền"),
        ("lê thạch", "French Quarter"),
        ("french quarter", "French Quarter"),
        ("lý thường kiệt", "Lý Thường Kiệt"),
        ("trần hưng đạo", "Lý Thường Kiệt"),
        ("lê duẩn", "Cửa Nam"),
        ("cửa nam", "Cửa Nam"),
        ("hàng bông", "Cửa Nam"),
        ("hồ hoàn kiếm", "Lake Area"),
        ("đinh tiên hoàng", "Lake Area"),
    ]
    for kw, zone in zone_rules:
        if kw in lower:
            return zone
    if fallback and fallback != "Old Quarter":
        return fallback
    if lat <= 21.0245 and lng >= 105.8535:
        return "French Quarter"
    return "Old Quarter"


def infer_price_level(price_range: Optional[str]) -> Optional[int]:
    if not price_range:
        return None
    nums = [int(x.replace(".", "").replace(",", "")) for x in re.findall(r"\d[\d.,]{3,}", price_range)]
    if nums:
        avg_vnd = sum(nums) / len(nums)
        if avg_vnd <= 65000:
            return 1
        if avg_vnd <= 150000:
            return 2
        return 3
    if "$$$" in price_range or "₫₫₫" in price_range:
        return 3
    if "$$" in price_range or "₫₫" in price_range:
        return 2
    if "$" in price_range or "₫" in price_range:
        return 1
    return None


def clean_icon_prefix(text: str) -> str:
    # Strip Google Material Symbols Private Use Area glyphs like \ue0c8, \uf186
    cleaned = re.sub(r"[\ue000-\uf8ff]+", " ", text or "")
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def clean_address(raw_address: str) -> str:
    addr = clean_icon_prefix(raw_address)
    addr = re.sub(r"^Địa chỉ:\s*", "", addr, flags=re.IGNORECASE)
    addr = re.sub(r"^Address:\s*", "", addr, flags=re.IGNORECASE)
    addr = re.sub(r",\s*Việt Nam$", "", addr, flags=re.IGNORECASE)
    addr = re.sub(r",\s*Vietnam$", "", addr, flags=re.IGNORECASE)
    return addr.strip()[:200]


def _upgrade_photo_size(raw: str) -> str:
    url = raw.strip()
    m_bg = re.match(r'^url\(\s*["\']?(.*?)["\']?\s*\)$', url, re.IGNORECASE)
    if m_bg:
        url = m_bg.group(1).strip()
    if not url.startswith("http"):
        return ""
    if "/a-/" in url or ("/a/" in url and "googleusercontent" in url and "grass-cs" not in url and "gps-cs" not in url):
        return ""
    if "maps.gstatic.com" in url or ("ggpht.com/p/" in url and "=s32" in url):
        return ""
    if any(
        host in url
        for host in (
            "lh3.googleusercontent.com/grass-cs",
            "lh3.googleusercontent.com/gps-cs",
            "lh3.googleusercontent.com/p/",
            "lh5.googleusercontent.com/p/",
            "streetviewpixels-pa.googleapis.com",
        )
    ):
        upgraded = re.sub(r"=w\d+-h\d+[^\"'\s)]*$", "=w640-h400-k-no", url)
        upgraded = re.sub(r"=s\d+[^\"'\s)]*$", "=w640-h400-k-no", upgraded)
        return upgraded
    return ""


def collect_photo_urls(urls: List[str], limit: int = 8) -> List[str]:
    primary: List[str] = []
    streetview: List[str] = []
    seen = set()
    for raw in urls:
        upgraded = _upgrade_photo_size(raw)
        if not upgraded:
            continue
        base_key = upgraded.split("=")[0]
        if base_key in seen:
            continue
        seen.add(base_key)
        if "streetviewpixels-pa.googleapis.com" in upgraded:
            streetview.append(upgraded)
        elif "=w64-h64" in raw:
            primary.append(upgraded)
        else:
            primary.insert(0, upgraded) if not primary else primary.append(upgraded)
    combined = primary + streetview
    return combined[:limit]


def normalize_photo_url(urls: List[str]) -> str:
    collected = collect_photo_urls(urls, limit=1)
    return collected[0] if collected else ""


def _parse_open_hours_from_labels(aria_labels: List[str], fallback_oh_text: str = "") -> Optional[str]:
    day_schedules: List[Tuple[str, str]] = []
    seen_days = set()
    day_prefixes = [
        ("thứ hai", "T2"),
        ("thứ ba", "T3"),
        ("thứ tư", "T4"),
        ("thứ năm", "T5"),
        ("thứ sáu", "T6"),
        ("thứ bảy", "T7"),
        ("chủ nhật", "CN"),
        ("monday", "Mon"),
        ("tuesday", "Tue"),
        ("wednesday", "Wed"),
        ("thursday", "Thu"),
        ("friday", "Fri"),
        ("saturday", "Sat"),
        ("sunday", "Sun"),
    ]
    for label in aria_labels:
        low = label.lower()
        if "mở cửa cả ngày" in low or "open 24 hours" in low:
            return "24/24"
        day_tag = ""
        for kw, short in day_prefixes:
            if kw in low:
                day_tag = short
                break
        ranges = re.findall(r"(\d{1,2}:\d{2}\s*(?:đến|–|-|to)\s*\d{1,2}:\d{2})", label, re.IGNORECASE)
        if not ranges:
            continue
        norm_ranges: List[str] = []
        for r in ranges:
            norm = re.sub(r"\s*(?:đến|to|-)\s*", "–", r).strip()
            norm = re.sub(r"\b(\d:\d{2})", r"0\1", norm)
            if norm not in norm_ranges:
                norm_ranges.append(norm)
        sched = " & ".join(norm_ranges)
        if day_tag:
            if day_tag not in seen_days:
                seen_days.add(day_tag)
                day_schedules.append((day_tag, sched))
        else:
            day_schedules.append(("", sched))

    if day_schedules:
        unique_scheds = list(dict.fromkeys(s for _, s in day_schedules))
        if len(unique_scheds) == 1:
            return unique_scheds[0][:120]
        freq: Dict[str, List[str]] = {}
        for day_tag, sched in day_schedules:
            freq.setdefault(sched, []).append(day_tag or "?")
        ordered = sorted(freq.items(), key=lambda kv: -len(kv[1]))
        primary_sched = ordered[0][0]
        exceptions = [f"{','.join([d for d in days if d != '?'])}: {sched}" for sched, days in ordered[1:] if any(d != '?' for d in days)]
        if exceptions:
            combined = f"{primary_sched} ({'; '.join(exceptions[:2])})"
            return combined[:135]
        return " & ".join(unique_scheds[:2])[:135]

    if fallback_oh_text and (
        "mở" in fallback_oh_text.lower()
        or "đóng" in fallback_oh_text.lower()
        or ":" in fallback_oh_text
    ):
        return fallback_oh_text[:120]
    return None


def _extract_prices_from_reviews(reviews: List[Dict[str, Any]]) -> Optional[str]:
    amounts: List[int] = []
    for rev in reviews:
        txt = str(rev.get("comment") or "")
        for m in re.finditer(r"(?<![\d.,])\b(\d{2,3})\s*k\b", txt, re.IGNORECASE):
            val = int(m.group(1)) * 1000
            if 10000 <= val <= 600000:
                amounts.append(val)
        for m in re.finditer(r"(?<!\d)(\d{2,3}[.,]\d{3})\s*(?:₫|đ|vnd)\b", txt, re.IGNORECASE):
            val = int(re.sub(r"[^\d]", "", m.group(1)))
            if 10000 <= val <= 800000:
                amounts.append(val)
    if not amounts:
        return None
    low = min(amounts)
    high = max(amounts)
    def fmt(v: int) -> str:
        return f"{v:,}".replace(",", ".")
    if low == high:
        return f"~{fmt(low)} ₫"
    return f"{fmt(low)} – {fmt(high)} ₫"


def _map_reviewer_role(author_meta: str, comment: str) -> str:
    low_meta = (author_meta or "").lower()
    low_txt = (comment or "").lower()
    if "hà nội" in low_txt or "người dân" in low_txt or "mình" in low_txt or "quán" in low_txt:
        return "Local resident"
    vi_chars = sum(1 for ch in comment if ord(ch) > 127 and ch not in "–—’‘“”•…₫")
    if vi_chars >= 3:
        return "Local resident"
    if "local guide" in low_meta and vi_chars == 0:
        return "Visitor"
    return "Visitor"


def _build_hl_vi_url(url: str) -> str:
    parsed = urllib.parse.urlparse(url)
    qs = urllib.parse.parse_qs(parsed.query, keep_blank_values=True)
    qs["hl"] = ["vi"]
    new_query = urllib.parse.urlencode(qs, doseq=True)
    return urllib.parse.urlunparse(parsed._replace(query=new_query))


def _ensure_place_loaded_in_vi(p: Any) -> None:
    for _ in range(22):
        cur_url = str(getattr(p, "url", "") or "")
        if "/maps/place/" in cur_url:
            if "hl=vi" not in cur_url:
                try:
                    p.goto(_build_hl_vi_url(cur_url), wait_until="domcontentloaded", timeout=18000)
                    p.wait_for_selector("h1.DUwDvf", timeout=10000)
                except Exception:
                    pass
            try:
                p.wait_for_selector("h1.DUwDvf", timeout=6000)
            except Exception:
                pass
            p.wait_for_timeout(900)
            return
        try:
            if p.locator("a.hfpxzc").count() > 0:
                p.wait_for_timeout(500)
                return
        except Exception:
            pass
        p.wait_for_timeout(350)


def _extract_reviews_and_gallery_via_browser(p: Any, captured: Dict[str, Any]) -> None:
    """
    Runs inside Playwright page_action on `/maps/place/` (or search list).
    Captures:
      - Overview rendered DOM details BEFORE switching away to gallery
      - Real recent Google Maps reviews (clicks `Bài đánh giá` tab & expands truncated texts)
      - Multiple gallery photos (clicks hero photo button)
    """
    _ensure_place_loaded_in_vi(p)
    cur_url = str(getattr(p, "url", "") or "")
    captured["finalUrl"] = cur_url
    if "/maps/place/" not in cur_url:
        return

    # 1. Capture overview DOM metadata BEFORE switching tabs / opening photo gallery
    try:
        captured["overviewName"] = (p.locator("h1.DUwDvf").first.inner_text() or "").strip() if p.locator("h1.DUwDvf").count() else ""
    except Exception:
        captured["overviewName"] = ""
    try:
        cat_els = p.locator('button[jsaction*="category"]')
        captured["overviewCategory"] = (cat_els.first.inner_text() or "").strip() if cat_els.count() else ""
    except Exception:
        captured["overviewCategory"] = ""
    try:
        addr_el = p.locator('button[data-item-id="address"]')
        captured["overviewAddress"] = (addr_el.first.inner_text() or "").strip() if addr_el.count() else ""
    except Exception:
        captured["overviewAddress"] = ""
    try:
        phone_el = p.locator('button[data-item-id^="phone:"]')
        if phone_el.count():
            captured["overviewPhone"] = (phone_el.first.inner_text() or "").strip()
            captured["overviewPhoneId"] = phone_el.first.get_attribute("data-item-id") or ""
    except Exception:
        pass
    try:
        web_el = p.locator('a[data-item-id="authority"]')
        captured["overviewWebsiteHref"] = web_el.first.get_attribute("href") if web_el.count() else ""
    except Exception:
        captured["overviewWebsiteHref"] = ""
    try:
        oh_el = p.locator('button[data-item-id="oh"]')
        captured["overviewOhText"] = (oh_el.first.inner_text() or "").strip() if oh_el.count() else ""
    except Exception:
        captured["overviewOhText"] = ""
    try:
        captured["overviewAriaLabels"] = p.locator("[aria-label]").evaluate_all(
            "els => els.map(e => e.getAttribute('aria-label')).filter(Boolean)"
        )
    except Exception:
        captured["overviewAriaLabels"] = []
    try:
        captured["overviewImgs"] = p.locator("img").evaluate_all(
            "els => els.map(e => e.src).filter(Boolean)"
        )
    except Exception:
        captured["overviewImgs"] = []
    try:
        captured["overviewSpans"] = p.locator("span").evaluate_all(
            "els => els.map(e => (e.textContent || '').trim()).filter(t => t && t.length <= 60)"
        )
    except Exception:
        captured["overviewSpans"] = []

    # 2. Extract live community reviews from the Reviews ("Bài đánh giá") tab
    recent_reviews: List[Dict[str, Any]] = []
    structured_price: Optional[str] = None
    try:
        tabs = p.locator('button[role="tab"]')
        rev_tab_idx = -1
        for i in range(tabs.count()):
            txt = (tabs.nth(i).inner_text() or "").lower()
            if "đánh giá" in txt or "review" in txt:
                rev_tab_idx = i
                break
        if rev_tab_idx >= 0:
            tabs.nth(rev_tab_idx).click()
            p.wait_for_timeout(1200)

            more_btns = p.locator("div.jftiEf button.w8nwRe")
            for mi in range(min(5, more_btns.count())):
                try:
                    more_btns.nth(mi).click(timeout=500)
                except Exception:
                    pass
            if more_btns.count() > 0:
                p.wait_for_timeout(250)

            cards = p.locator("div.jftiEf")
            for ci in range(min(5, cards.count())):
                card = cards.nth(ci)
                try:
                    author = (card.locator("div.d4r55").first.inner_text() or "").strip() if card.locator("div.d4r55").count() else ""
                    meta = (card.locator("div.RfnDt").first.inner_text() or "").strip() if card.locator("div.RfnDt").count() else ""
                    stars_label = (card.locator("span.kvMYJc").first.get_attribute("aria-label") or "") if card.locator("span.kvMYJc").count() else ""
                    rel_time = (card.locator("span.rsqaWe").first.inner_text() or "").strip() if card.locator("span.rsqaWe").count() else ""
                    comment = (card.locator("span.wiI7pd").first.inner_text() or "").strip() if card.locator("span.wiI7pd").count() else ""
                    extras = [
                        (card.locator("div.PBK6be").nth(k).inner_text() or "").strip()
                        for k in range(card.locator("div.PBK6be").count())
                    ]
                    if not structured_price:
                        for ex in extras:
                            if "₫" in ex or ("giá" in ex.lower() and re.search(r"\d", ex)):
                                m_p = re.search(r"(\d[\d.,\s–-]*\s*₫|₫\s*\d[\d.,\s–-]*)", ex)
                                if m_p:
                                    structured_price = re.sub(r"\s+", " ", m_p.group(1)).strip()
                                    break

                    m_star = re.search(r"(\d+(?:[.,]\d+)?)", stars_label)
                    star_val = float(m_star.group(1).replace(",", ".")) if m_star else 5.0
                    star_val = min(5.0, max(1.0, star_val))

                    if author and comment:
                        recent_reviews.append({
                            "authorName": author[:80],
                            "authorMeta": meta[:120],
                            "role": _map_reviewer_role(meta, comment),
                            "rating": round(star_val, 1),
                            "relativeTime": rel_time[:60] or "Gần đây",
                            "comment": re.sub(r"\s+", " ", comment)[:450],
                        })
                except Exception:
                    continue

            # If default sort only yielded high ratings, fetch lowest-rated reviews too so reviews span worst-to-best
            if recent_reviews and all(r.get("rating", 5.0) >= 4.0 for r in recent_reviews):
                try:
                    sort_btn = p.locator('button[aria-label*="Sắp xếp"], button[data-value="Sort"], button:has-text("Phù hợp nhất")')
                    if sort_btn.count() > 0:
                        sort_btn.first.click(timeout=1200)
                        p.wait_for_timeout(600)
                        menu_items = p.locator('div[role="menuitemradio"], div[role="menuitem"]')
                        switched = False
                        for mi in range(menu_items.count()):
                            lbl = (menu_items.nth(mi).inner_text() or "").lower()
                            if "thấp nhất" in lbl or "lowest" in lbl:
                                menu_items.nth(mi).click(timeout=1200)
                                p.wait_for_timeout(1200)
                                switched = True
                                break
                        if switched:
                            low_more = p.locator("div.jftiEf button.w8nwRe")
                            for mi in range(min(3, low_more.count())):
                                try:
                                    low_more.nth(mi).click(timeout=400)
                                except Exception:
                                    pass
                            if low_more.count() > 0:
                                p.wait_for_timeout(200)
                            low_cards = p.locator("div.jftiEf")
                            seen_authors = {r["authorName"] for r in recent_reviews}
                            added_low = 0
                            for ci in range(min(4, low_cards.count())):
                                if added_low >= 2:
                                    break
                                card = low_cards.nth(ci)
                                try:
                                    author = (card.locator("div.d4r55").first.inner_text() or "").strip() if card.locator("div.d4r55").count() else ""
                                    meta = (card.locator("div.RfnDt").first.inner_text() or "").strip() if card.locator("div.RfnDt").count() else ""
                                    stars_label = (card.locator("span.kvMYJc").first.get_attribute("aria-label") or "") if card.locator("span.kvMYJc").count() else ""
                                    rel_time = (card.locator("span.rsqaWe").first.inner_text() or "").strip() if card.locator("span.rsqaWe").count() else ""
                                    comment = (card.locator("span.wiI7pd").first.inner_text() or "").strip() if card.locator("span.wiI7pd").count() else ""
                                    m_star = re.search(r"(\d+(?:[.,]\d+)?)", stars_label)
                                    star_val = float(m_star.group(1).replace(",", ".")) if m_star else 1.0
                                    star_val = min(5.0, max(1.0, star_val))
                                    if author and comment and author not in seen_authors:
                                        seen_authors.add(author)
                                        recent_reviews.append({
                                            "authorName": author[:80],
                                            "authorMeta": meta[:120],
                                            "role": _map_reviewer_role(meta, comment),
                                            "rating": round(star_val, 1),
                                            "relativeTime": rel_time[:60] or "Gần đây",
                                            "comment": re.sub(r"\s+", " ", comment)[:450],
                                        })
                                        added_low += 1
                                except Exception:
                                    continue
                except Exception:
                    pass
    except Exception:
        pass
    captured["recentReviews"] = recent_reviews
    captured["structuredPrice"] = structured_price

    # 3. Extract multiple gallery images from hero header gallery strip
    gallery_imgs: List[str] = []
    try:
        if p.locator('button[jsaction*="heroHeaderImage"]').count() == 0:
            tabs = p.locator('button[role="tab"]')
            if tabs.count() > 0:
                tabs.nth(0).click()
                p.wait_for_timeout(600)
        hero_btn = p.locator('button[jsaction*="heroHeaderImage"]')
        if hero_btn.count() > 0:
            hero_btn.first.click(timeout=2500)
            p.wait_for_timeout(1200)
            raw_gallery = p.locator('div[role="img"], img').evaluate_all(
                """els => els.map(e => {
                    const bg = getComputedStyle(e).backgroundImage;
                    return e.src || (bg && bg !== 'none' ? bg : '');
                }).filter(Boolean)"""
            )
            if isinstance(raw_gallery, list):
                gallery_imgs = raw_gallery
    except Exception:
        pass
    captured["galleryImgs"] = gallery_imgs


def extract_place_from_page(
    page: Any,
    seed_meta: Optional[Dict[str, Any]] = None,
    captured: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    seed_meta = seed_meta or {}
    captured = captured or {}
    final_url = str(captured.get("finalUrl") or getattr(page, "url", "") or "")

    # 1. Name
    name_candidates = [
        t.strip()
        for t in (
            ([captured["overviewName"]] if captured.get("overviewName") else [])
            + page.css("h1.DUwDvf::text").getall()
            + page.css("h1::text").getall()
        )
        if t and t.strip()
    ]
    scraped_name = name_candidates[0] if name_candidates else ""
    if scraped_name.lower() in {"kết quả", "results", "google maps", ""}:
        scraped_name = ""

    # 2. Coordinates (URL first, then HTML/meta itemprop fallback)
    coords = extract_coords_from_url(final_url)
    if not coords:
        meta_img = page.css('meta[itemprop="image"]::attr(content)').get() or ""
        m_center = re.search(r"center=(-?\d{1,3}\.\d+)(?:%2C|,)(-?\d{1,3}\.\d+)", meta_img)
        if m_center:
            coords = (float(m_center.group(1)), float(m_center.group(2)))
    if not coords:
        html_raw = str(getattr(page, "html_content", "") or "")
        m_html = re.search(r"!3d(21\.\d+)!4d(105\.\d+)", html_raw)
        if m_html:
            coords = (float(m_html.group(1)), float(m_html.group(2)))
    if coords:
        raw_lat, raw_lng = coords
        lat, lng, was_clamped = clamp_to_hoan_kiem(raw_lat, raw_lng)
    else:
        raw_lat = float(seed_meta.get("lat") or 21.0342)
        raw_lng = float(seed_meta.get("lng") or 105.8505)
        lat, lng, was_clamped = clamp_to_hoan_kiem(raw_lat, raw_lng)

    # 3. Rating & review count
    rating: Optional[float] = None
    review_count: Optional[int] = None
    google_reviews_text: Optional[str] = None

    aria_labels: List[str] = []
    for lbl in (captured.get("overviewAriaLabels") or []) + page.css("[aria-label]::attr(aria-label)").getall():
        s = (lbl or "").strip()
        if s and s not in aria_labels:
            aria_labels.append(s)

    for label in aria_labels:
        if rating is None:
            m_star = re.match(r"^(\d+[.,]\d+|\d+)\s*(?:sao|stars?)\b", label, re.IGNORECASE)
            if m_star:
                val = float(m_star.group(1).replace(",", "."))
                if 0 <= val <= 5:
                    rating = round(val, 1)
        if review_count is None:
            m_rev = re.search(r"([\d.,]+)\s*(?:bài đánh giá|bài viết|reviews?)\b", label, re.IGNORECASE)
            if m_rev:
                digits = re.sub(r"[^\d]", "", m_rev.group(1))
                if digits:
                    review_count = int(digits)
                    google_reviews_text = f"{review_count:,}".replace(",", ".") + " bài viết"

    if rating is None:
        for txt in page.css("div.F7nice span[aria-hidden='true']::text").getall():
            m_num = re.match(r"^(\d+[.,]\d+)$", txt.strip())
            if m_num:
                val = float(m_num.group(1).replace(",", "."))
                if 0 <= val <= 5:
                    rating = round(val, 1)
                    break

    # 4. Address
    scraped_address = clean_address(str(captured.get("overviewAddress") or ""))
    if not scraped_address:
        addr_parts = page.css('button[data-item-id="address"]::text').getall() or page.css(
            'button[data-item-id="address"] *::text'
        ).getall()
        scraped_address = clean_address(" ".join(addr_parts))
    if not scraped_address:
        for label in aria_labels:
            if label.lower().startswith("địa chỉ:") or label.lower().startswith("address:"):
                scraped_address = clean_address(label)
                break

    # 5. Phone
    phone: Optional[str] = None
    phone_btn_id = str(captured.get("overviewPhoneId") or page.css('button[data-item-id^="phone:"]::attr(data-item-id)').get() or "")
    if phone_btn_id and "tel:" in phone_btn_id:
        phone_text = clean_icon_prefix(
            str(captured.get("overviewPhone") or " ".join(page.css('button[data-item-id^="phone:"] *::text').getall()))
        )
        phone = phone_text or phone_btn_id.split("tel:", 1)[1].strip()

    # 6. Website
    website: Optional[str] = None
    web_href = str(captured.get("overviewWebsiteHref") or page.css('a[data-item-id="authority"]::attr(href)').get() or "")
    if web_href:
        parsed_web = urllib.parse.urlparse(web_href)
        website = (parsed_web.netloc or web_href).removeprefix("www.")[:160]

    # 7. Category
    google_category: Optional[str] = str(captured.get("overviewCategory") or "").strip()[:100] or None
    if not google_category:
        cat_list = [
            c.strip()
            for c in page.css('button[jsaction*="category"]::text').getall()
            if c and c.strip()
        ]
        google_category = cat_list[0][:100] if cat_list else None

    # 8. Opening Hours (Full weekday & split-shift aware)
    oh_text = clean_icon_prefix(
        str(captured.get("overviewOhText") or " ".join(page.css('button[data-item-id="oh"] *::text').getall()))
    )
    open_hours = _parse_open_hours_from_labels(aria_labels, fallback_oh_text=oh_text)

    # 9. Reviews & Price Range
    recent_reviews: List[Dict[str, Any]] = captured.get("recentReviews") or []
    price_range: Optional[str] = captured.get("structuredPrice")
    if not price_range:
        for label in aria_labels:
            if "₫" in label and ("giá" in label.lower() or "price" in label.lower() or re.search(r"\d", label)):
                cleaned_p = re.sub(r"^Giá:\s*", "", label, flags=re.IGNORECASE).strip()
                if len(cleaned_p) <= 80:
                    price_range = re.sub(r"\s+", " ", cleaned_p)
                    break
    if not price_range:
        for txt in (captured.get("overviewSpans") or []) + page.css("span::text").getall():
            t = txt.strip()
            if "₫" in t and re.search(r"\d", t) and len(t) <= 60:
                price_range = re.sub(r"\s+", " ", t)
                break
    if not price_range and recent_reviews:
        price_range = _extract_prices_from_reviews(recent_reviews)

    # 10. Hero & Gallery Photos
    hero_imgs = page.css('button[jsaction*="heroHeaderImage"] img::attr(src)').getall()
    overview_imgs = captured.get("overviewImgs") or []
    gallery_imgs = captured.get("galleryImgs") or []
    all_imgs = hero_imgs + overview_imgs + gallery_imgs + page.css("img::attr(src)").getall()
    images = collect_photo_urls(all_imgs, limit=8)
    image_url = images[0] if images else ""

    effective_address = scraped_address or str(seed_meta.get("address") or "")
    inferred_zone = infer_zone_from_address(
        effective_address, lat, lng, fallback=str(seed_meta.get("zone") or "Old Quarter")
    )

    return {
        "id": seed_meta.get("id"),
        "pinNumber": seed_meta.get("pinNumber"),
        "ownedName": seed_meta.get("name"),
        "featuredDish": seed_meta.get("featuredDish"),
        "forceReplaceFromLink": bool(seed_meta.get("forceReplaceFromLink")),
        "scrapedName": scraped_name or str(seed_meta.get("name") or ""),
        "address": effective_address,
        "zone": inferred_zone,
        "lat": lat,
        "lng": lng,
        "rawLat": round(raw_lat, 6),
        "rawLng": round(raw_lng, 6),
        "wasClamped": was_clamped,
        "rating": rating,
        "reviewCount": review_count,
        "googleReviewsText": google_reviews_text,
        "googleCategory": google_category,
        "openHours": open_hours,
        "phone": phone,
        "website": website,
        "priceRange": price_range,
        "priceLevel": infer_price_level(price_range),
        "imageUrl": image_url,
        "images": images,
        "recentReviews": recent_reviews,
        "googleMapsUrl": final_url if "/maps/place/" in final_url else None,
        "scrapedAt": datetime.now(timezone.utc).isoformat(),
        "scraperEngine": "Scrapling/StealthySession",
    }


def build_search_url(raw_input: str) -> str:
    trimmed = (raw_input or "").strip()
    if re.match(r"^https?://", trimmed, re.IGNORECASE):
        if "google." in trimmed and "hl=" not in trimmed:
            sep = "&" if "?" in trimmed else "?"
            return f"{trimmed}{sep}hl=vi"
        return trimmed
    query_str = trimmed
    if "hà nội" not in query_str.lower() and "hanoi" not in query_str.lower():
        query_str = f"{query_str}, Hoàn Kiếm, Hà Nội"
    return f"https://www.google.com/maps/search/?api=1&query={urllib.parse.quote(query_str)}&hl=vi"


def _fold_text(text: str) -> str:
    s = unicodedata.normalize("NFD", (text or "").lower())
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    s = s.replace("đ", "d")
    return re.sub(r"[^a-z0-9\s]", " ", s)


def _score_candidate(label: str, card_text: str, seed_meta: Optional[Dict[str, Any]]) -> int:
    combined_folded = _fold_text(f"{label} {card_text}")
    if "duoc tai tro" in combined_folded or "sponsored" in combined_folded:
        return -100
    if not seed_meta:
        return 1

    name_tokens = [t for t in _fold_text(seed_meta.get("name", "")).split() if len(t) >= 2]
    addr_tokens = [t for t in _fold_text(seed_meta.get("address", "")).split() if len(t) >= 1]
    label_folded = _fold_text(label)

    score = 0
    for tok in name_tokens:
        if tok in label_folded:
            score += 4
        elif tok in combined_folded:
            score += 2
    for tok in addr_tokens:
        if tok.isdigit() and tok in combined_folded.split():
            score += 5
        elif len(tok) >= 3 and tok in combined_folded:
            score += 2
    return score


def _is_address_title(title: str) -> bool:
    return bool(re.match(r"^\d+[A-Za-z]?(?:/\d+)?\s+(?:p\.|phố|ngo|ng\.|đ\.|duong|lê|ngô|hàng|trần|lý)", title.strip(), re.IGNORECASE))


def _matches_seed_identity(record: Dict[str, Any], seed_meta: Dict[str, Any]) -> bool:
    if seed_meta.get("forceReplaceFromLink"):
        return bool(record.get("scrapedName") and not record.get("wasClamped"))
    if record.get("wasClamped"):
        return False
    seed_name_tokens = [t for t in _fold_text(seed_meta.get("name", "")).split() if len(t) >= 2]
    scraped_folded = _fold_text(record.get("scrapedName", ""))
    seed_addr_nums = [t for t in _fold_text(seed_meta.get("address", "")).split() if t.isdigit()]
    scraped_addr_words = _fold_text(record.get("address", "")).split()

    name_hits = sum(1 for t in seed_name_tokens if t in scraped_folded)
    addr_num_hit = any(n in scraped_addr_words for n in seed_addr_nums) if seed_addr_nums else False
    return name_hits >= 2 or (name_hits >= 1 and addr_num_hit)


def scrape_one(session: Any, target_url: str, seed_meta: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    captured: Dict[str, Any] = {}

    def _run_action(p: Any) -> None:
        _extract_reviews_and_gallery_via_browser(p, captured)

    page = session.fetch(
        target_url,
        network_idle=False,
        page_action=_run_action,
        wait=300,
        timeout=26000,
    )
    final_url = str(captured.get("finalUrl") or getattr(page, "url", "") or "")

    # If Google Maps returned a list of search results instead of landing on /maps/place/,
    # filter out sponsored ads and follow the highest-scoring candidate inside StealthySession.
    if "/maps/place/" not in final_url:
        links = page.css("a.hfpxzc")
        best_href = ""
        best_score = -999
        for a in links[:8]:
            href = a.attrib.get("href", "") if hasattr(a, "attrib") else ""
            if not href:
                continue
            label = a.attrib.get("aria-label", "") if hasattr(a, "attrib") else ""
            card_text = " ".join(a.parent.css("*::text").getall()) if getattr(a, "parent", None) else ""
            sc = _score_candidate(label, card_text, seed_meta)
            if sc > best_score:
                best_score = sc
                best_href = href

        if best_href and (not seed_meta or best_score >= 3):
            if best_href.startswith("/"):
                best_href = f"https://www.google.com{best_href}"
            best_href = _build_hl_vi_url(best_href)
            captured.clear()
            page = session.fetch(
                best_href,
                network_idle=False,
                page_action=_run_action,
                wait=300,
                timeout=26000,
            )

    record = extract_place_from_page(page, seed_meta=seed_meta, captured=captured)

    # Guard against sponsored / wrong POI capture or address-only geocode borrowing a neighbor's rating
    if seed_meta and not _matches_seed_identity(record, seed_meta):
        addr_query = str(seed_meta.get("address") or "").strip()
        if addr_query:
            addr_url = build_search_url(addr_query)
            addr_captured: Dict[str, Any] = {}
            try:
                addr_page = session.fetch(
                    addr_url,
                    network_idle=False,
                    page_action=lambda p: _extract_reviews_and_gallery_via_browser(p, addr_captured),
                    wait=300,
                    timeout=24000,
                )
                addr_rec = extract_place_from_page(addr_page, seed_meta=seed_meta, captured=addr_captured)
                record["lat"] = addr_rec["lat"]
                record["lng"] = addr_rec["lng"]
                record["rawLat"] = addr_rec["rawLat"]
                record["rawLng"] = addr_rec["rawLng"]
                record["wasClamped"] = addr_rec["wasClamped"]
                record["zone"] = addr_rec["zone"]
                record["address"] = seed_meta.get("address") or addr_rec["address"]
                record["scrapedName"] = seed_meta.get("name") or addr_rec["scrapedName"]
                record["imageUrl"] = addr_rec["imageUrl"] or record["imageUrl"]
                record["images"] = addr_rec["images"] or record["images"]
                record["googleMapsUrl"] = addr_rec["googleMapsUrl"]
                record["rating"] = None
                record["reviewCount"] = None
                record["googleReviewsText"] = None
                record["googleCategory"] = None
                record["openHours"] = None
                record["phone"] = None
                record["website"] = None
                record["recentReviews"] = []
            except Exception:
                pass
    elif _is_address_title(record.get("scrapedName", "")):
        record["rating"] = None
        record["reviewCount"] = None
        record["googleReviewsText"] = None
        record["googleCategory"] = None
        record["recentReviews"] = []

    return record


def run_owned_batch(only_ids: Optional[List[str]] = None) -> None:
    ensure_executable_path()
    from scrapling.fetchers import StealthySession

    if not SEED_PATH.exists():
        print(f"Seed file missing: {SEED_PATH}. Run scripts/export-owned-places.mjs first.", file=sys.stderr)
        sys.exit(1)

    owned_places: List[Dict[str, Any]] = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    existing_map: Dict[str, Dict[str, Any]] = {}
    if only_ids and APP_SCRAPED_PATH.exists():
        for rec in json.loads(APP_SCRAPED_PATH.read_text(encoding="utf-8")):
            if rec.get("id"):
                existing_map[rec["id"]] = rec

    targets = [p for p in owned_places if not only_ids or p.get("id") in only_ids]
    results: List[Dict[str, Any]] = []

    print(f"[Scrapling] Starting StealthySession for {len(targets)} owned places...")
    with StealthySession(headless=True) as session:
        for idx, spot in enumerate(targets, 1):
            spot_id = spot.get("id", f"place-{idx}")
            name = spot.get("name", "").strip()
            address = spot.get("address", "").strip()
            primary_addr = address.split("/")[0].strip() if address else ""
            query = f"{name} {primary_addr}".strip()
            if "hoàn kiếm" not in query.lower() and "hà nội" not in query.lower():
                query = f"{query} Hoàn Kiếm Hà Nội"

            raw_gmaps = str(spot.get("googleMapsUrl") or "").strip()
            if raw_gmaps and (
                "/maps/place/" in raw_gmaps
                or "maps.app.goo.gl/" in raw_gmaps
                or "goo.gl/maps/" in raw_gmaps
            ):
                target_url = build_search_url(raw_gmaps)
            else:
                target_url = build_search_url(query)

            try:
                record = scrape_one(session, target_url, seed_meta=spot)
                if only_ids:
                    existing_map[spot_id] = record
                else:
                    results.append(record)
                print(
                    f"  [{idx}/{len(targets)}] {spot_id} ({name}) -> "
                    f"matched={record['scrapedName']!r}, lat={record['lat']}, lng={record['lng']}, "
                    f"rating={record['rating']}, revs={record['reviewCount']}, "
                    f"hours={record['openHours']!r}, price={record['priceRange']!r}, "
                    f"imgs={len(record.get('images') or [])}, liveRevs={len(record.get('recentReviews') or [])}"
                )
            except Exception as exc:
                print(f"  [{idx}/{len(targets)}] {spot_id} ({name}) ERROR: {exc}", file=sys.stderr)

    if only_ids:
        results = [existing_map[p["id"]] for p in owned_places if p.get("id") in existing_map]

    DATA_PLACES_PATH.parent.mkdir(parents=True, exist_ok=True)
    APP_SCRAPED_PATH.parent.mkdir(parents=True, exist_ok=True)

    DATA_PLACES_PATH.write_text(
        json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    APP_SCRAPED_PATH.write_text(
        json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"[Scrapling] Saved {len(results)} scraped Google Maps records to:")
    print(f"  - {DATA_PLACES_PATH}")
    print(f"  - {APP_SCRAPED_PATH}")


def run_single_json(raw_input: str) -> None:
    ensure_executable_path()
    from scrapling.fetchers import StealthySession

    target_url = build_search_url(raw_input)
    with StealthySession(headless=True) as session:
        record = scrape_one(session, target_url, seed_meta=None)
    print(json.dumps({"ok": True, "place": record}, ensure_ascii=False))


def main() -> None:
    parser = argparse.ArgumentParser(description="Scrapling Google Maps scraper")
    parser.add_argument("--owned", action="store_true", help="Scrape all owned places")
    parser.add_argument("--only", type=str, default="", help="Comma-separated place IDs to re-scrape")
    parser.add_argument("--json", action="store_true", help="Output single JSON object")
    parser.add_argument("--input", type=str, default="", help="Google Maps URL or search query")
    args = parser.parse_args()

    if args.json:
        if not args.input.strip():
            print(json.dumps({"ok": False, "error": "Missing --input"}))
            sys.exit(1)
        run_single_json(args.input.strip())
    else:
        only_ids = [x.strip() for x in args.only.split(",") if x.strip()] if args.only else None
        run_owned_batch(only_ids=only_ids)


if __name__ == "__main__":
    main()
