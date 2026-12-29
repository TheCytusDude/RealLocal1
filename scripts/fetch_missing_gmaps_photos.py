"""
Fetch Google Maps photo URLs for places in src/data/scrapedOwnedPlaces.json
that are currently missing `imageUrl`, using the locally installed Playwright Chromium.

Usage:
  py scripts/fetch_missing_gmaps_photos.py --limit 1   # smoke test
  py scripts/fetch_missing_gmaps_photos.py             # all missing places
"""

from __future__ import annotations

import argparse
import json
import re
import time
import urllib.parse
from pathlib import Path
from typing import List

from playwright.sync_api import sync_playwright

ROOT_DIR = Path(__file__).resolve().parent.parent
SCRAPED_PATH = ROOT_DIR / "src" / "data" / "scrapedOwnedPlaces.json"

PHOTO_URL_RE = re.compile(
    r"https://lh[3-6]\.googleusercontent\.com/(?:p|gps-cs-s|grass-cs)/[A-Za-z0-9_\-]+"
)
MAX_PHOTOS_PER_PLACE = 4


def normalize_photo_url(raw: str) -> str:
    base = raw.split("=", 1)[0]
    return f"{base}=w800-h500-k-no"


def extract_photos_from_page(page) -> List[str]:
    seen = set()
    urls: List[str] = []

    # 1. Check rendered <img> tags first (highest relevance to the opened place)
    try:
        imgs = page.eval_on_selector_all(
            "img",
            "els => els.map(e => ({src: e.currentSrc || e.src || '', w: e.naturalWidth || 0}))",
        )
    except Exception:
        imgs = []

    for item in imgs:
        src = item.get("src") or ""
        if "googleusercontent.com" not in src:
            continue
        if any(skip in src for skip in ("=s32-", "=s36-", "=s40-", "=s44-", "=s64-", "=w32-", "=w40-", "=w44-")):
            continue
        m = PHOTO_URL_RE.search(src)
        if not m:
            continue
        norm = normalize_photo_url(m.group(0))
        if norm not in seen:
            seen.add(norm)
            urls.append(norm)
            if len(urls) >= MAX_PHOTOS_PER_PLACE:
                return urls

    # 2. Fallback: scan page HTML for high-res place photo URLs
    try:
        html = page.content()
    except Exception:
        html = ""
    for m in PHOTO_URL_RE.finditer(html):
        norm = normalize_photo_url(m.group(0))
        if norm not in seen:
            seen.add(norm)
            urls.append(norm)
            if len(urls) >= MAX_PHOTOS_PER_PLACE:
                break

    return urls


def has_captcha_or_block(page) -> bool:
    url = (page.url or "").lower()
    if "sorry/index" in url or "/recaptcha" in url:
        return True
    try:
        text = (page.inner_text("body") or "").lower()[:2000]
    except Exception:
        return False
    return "unusual traffic" in text or "verify you are human" in text


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=0, help="Max missing places to process (0 = all)")
    args = parser.parse_args()

    places = json.loads(SCRAPED_PATH.read_text(encoding="utf-8"))
    missing_indices = [
        i for i, p in enumerate(places) if not (p.get("imageUrl") or "").strip()
    ]
    if args.limit > 0:
        missing_indices = missing_indices[: args.limit]

    print(f"Total places: {len(places)} | To fetch: {len(missing_indices)}")
    if not missing_indices:
        return

    updated = 0
    failed = []

    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        context = browser.new_context(
            viewport={"width": 1280, "height": 860},
            locale="vi-VN",
            user_agent=(
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
            ),
        )
        page = context.new_page()
        page.set_default_timeout(20000)

        for count, idx in enumerate(missing_indices, start=1):
            p = places[idx]
            name = p.get("ownedName") or p.get("scrapedName") or p.get("id")
            query = f"{name} {p.get('address') or 'Hoàn Kiếm Hà Nội'}"
            url = (p.get("googleMapsUrl") or "").strip() or (
                f"https://www.google.com/maps/search/?api=1&query={urllib.parse.quote(query)}"
            )
            print(f"[{count}/{len(missing_indices)}] {p.get('id')}: {name} ...", flush=True)

            try:
                page.goto(url, wait_until="domcontentloaded", timeout=25000)
                page.wait_for_timeout(2600)

                # If Google shows a cookie consent button ("Accept all" / "Chấp nhận tất cả"), leave alone
                if has_captcha_or_block(page):
                    print("STOPPED: Google Maps presented a CAPTCHA or unusual traffic check.", flush=True)
                    failed.append((p.get("id"), name, "captcha_or_block"))
                    break

                # If search returned a list of results instead of opening the first place directly,
                # click the first place link.
                if "/maps/search/" in page.url:
                    first_link = page.locator("a[href*='/maps/place/']").first
                    if first_link.count() > 0:
                        try:
                            first_link.click(timeout=5000)
                            page.wait_for_timeout(2800)
                        except Exception:
                            pass

                # Wait briefly for hero image to settle
                page.wait_for_timeout(1200)
                photos = extract_photos_from_page(page)

                if photos:
                    p["imageUrl"] = photos[0]
                    p["images"] = photos
                    updated += 1
                    print(f"  -> OK ({len(photos)} photos)", flush=True)
                else:
                    failed.append((p.get("id"), name, "no_photos_found"))
                    print("  -> NO PHOTOS FOUND", flush=True)

            except Exception as exc:
                failed.append((p.get("id"), name, str(exc)[:120]))
                print(f"  -> ERROR: {str(exc)[:120]}", flush=True)

            # Save incrementally every 3 places
            if updated > 0 and (count % 3 == 0 or count == len(missing_indices)):
                SCRAPED_PATH.write_text(
                    json.dumps(places, ensure_ascii=False, indent=2) + "\n",
                    encoding="utf-8",
                )

            time.sleep(0.8)

        browser.close()

    if updated > 0:
        SCRAPED_PATH.write_text(
            json.dumps(places, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )

    print(f"\nDone! Updated: {updated}/{len(missing_indices)} | Missing/Failed: {len(failed)}")
    if failed:
        for item in failed:
            print("  FAIL:", item)


if __name__ == "__main__":
    main()
