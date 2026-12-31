#!/usr/bin/env python3
"""
Cross-platform automated audit for RealLocal Hoàn Kiếm.

Runs:
1. Static cross-platform invariants (CSP, overflow-x: clip, dark-mode guard, MapLibre try/catch).
2. Live 6-platform Playwright browser matrix across Chromium, Firefox, and WebKit:
   - windows-desktop-chromium (1280x800)
   - desktop-firefox (1280x800)
   - macos-desktop-webkit (1440x900, dark OS scheme check)
   - ios-mobile-webkit (390x844, touch)
   - android-mobile-chromium (412x915, touch)
   - ipados-tablet-webkit (768x1024, touch)

When --url is omitted, serves local dist/ on an ephemeral free port with all
global security headers from vercel.json (including enforcing Content-Security-Policy)
mirrored verbatim.
"""

from __future__ import annotations

import argparse
import functools
import http.server
import json
import mimetypes
import os
import re
import socketserver
import sys
import threading
import urllib.parse
from pathlib import Path
from typing import Any

from playwright.sync_api import sync_playwright

ROOT_DIR = Path(__file__).resolve().parent.parent
DIST_DIR = ROOT_DIR / "dist"
VERCEL_JSON = ROOT_DIR / "vercel.json"
STATIC_PLACES_JSON = ROOT_DIR / "src" / "data" / "scrapedOwnedPlaces.json"


def load_expected_spots_info() -> tuple[int, str]:
    if not STATIC_PLACES_JSON.exists():
        return 0, ""
    raw = json.loads(STATIC_PLACES_JSON.read_text(encoding="utf-8"))
    active = [p for p in raw if isinstance(p, dict) and not p.get("isPlaceholder") and p.get("id")]
    newest_id = str(active[-1]["id"]) if active else ""
    return len(active), newest_id

PROFILES: list[dict[str, Any]] = [
    {
        "name": "windows-desktop-chromium",
        "engine": "chromium",
        "viewport": {"width": 1280, "height": 800},
        "is_mobile": False,
        "has_touch": False,
        "color_scheme": "light",
        "check_reviews_tab": True,
    },
    {
        "name": "desktop-firefox",
        "engine": "firefox",
        "viewport": {"width": 1280, "height": 800},
        "is_mobile": False,
        "has_touch": False,
        "color_scheme": "light",
    },
    {
        "name": "macos-desktop-webkit",
        "engine": "webkit",
        "viewport": {"width": 1440, "height": 900},
        "is_mobile": False,
        "has_touch": False,
        "color_scheme": "dark",
        "check_dark_mode_signin": True,
    },
    {
        "name": "ios-mobile-webkit",
        "engine": "webkit",
        "viewport": {"width": 390, "height": 844},
        "is_mobile": True,
        "has_touch": True,
        "device_scale_factor": 3,
        "color_scheme": "light",
        "check_touch_inputs": True,
        "check_reviews_tab": True,
    },
    {
        "name": "android-mobile-chromium",
        "engine": "chromium",
        "viewport": {"width": 412, "height": 915},
        "is_mobile": True,
        "has_touch": True,
        "device_scale_factor": 2.625,
        "color_scheme": "light",
        "check_touch_inputs": True,
    },
    {
        "name": "ipados-tablet-webkit",
        "engine": "webkit",
        "viewport": {"width": 768, "height": 1024},
        "is_mobile": True,
        "has_touch": True,
        "device_scale_factor": 2,
        "color_scheme": "light",
    },
]


def load_vercel_global_headers() -> list[tuple[str, str]]:
    if not VERCEL_JSON.exists():
        return []
    raw = json.loads(VERCEL_JSON.read_text(encoding="utf-8"))
    for rule in raw.get("headers", []):
        if rule.get("source") == "/(.*)":
            return [
                (h["key"], h["value"])
                for h in rule.get("headers", [])
                if isinstance(h, dict) and "key" in h and "value" in h
            ]
    return []


class StaticDistHandler(http.server.SimpleHTTPRequestHandler):
    security_headers: list[tuple[str, str]] = []

    def end_headers(self) -> None:
        for k, v in self.security_headers:
            self.send_header(k, v)
        super().end_headers()

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path.startswith("/api/"):
            # Static preview does not mount serverless functions; return valid empty JSON without 404 console noise
            if parsed.path == "/api/daily-sync":
                body = json.dumps(
                    {
                        "ok": True,
                        "date": "",
                        "syncedAt": "",
                        "engine": "static-preview",
                        "firecrawlConfigured": False,
                        "updatedCount": 0,
                        "totalPlaces": 0,
                        "overrides": {},
                    }
                ).encode("utf-8")
                self.send_response(200)
            else:
                body = json.dumps({"ok": False, "error": "static-preview"}).encode("utf-8")
                self.send_response(404)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        candidate = (DIST_DIR / parsed.path.lstrip("/")).resolve()
        if not str(candidate).startswith(str(DIST_DIR.resolve())) or not candidate.is_file():
            self.path = "/index.html"
        return super().do_GET()

    def log_message(self, format: str, *args: Any) -> None:
        return


def start_dist_server() -> tuple[socketserver.TCPServer, str]:
    if not DIST_DIR.exists() or not (DIST_DIR / "index.html").exists():
        raise SystemExit("dist/index.html missing. Run `npm run build` first.")
    mimetypes.add_type("application/javascript", ".js")
    mimetypes.add_type("application/javascript", ".mjs")
    headers = load_vercel_global_headers()

    class BoundHandler(StaticDistHandler):
        security_headers = headers

    handler = functools.partial(BoundHandler, directory=str(DIST_DIR))
    server = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{port}"


def run_static_checks() -> list[dict[str, Any]]:
    issues: list[dict[str, Any]] = []

    index_css = (ROOT_DIR / "src" / "index.css").read_text(encoding="utf-8")
    body_block = re.search(r"body\s*\{([^}]*)\}", index_css)
    if not body_block or "overflow-x: clip" not in body_block.group(1):
        issues.append(
            {
                "check": "css-body-overflow-clip",
                "severity": "error",
                "detail": "src/index.css body block must use `overflow-x: clip` to keep position: sticky working.",
            }
        )

    vercel_raw = VERCEL_JSON.read_text(encoding="utf-8")
    if "Content-Security-Policy-Report-Only" in vercel_raw and "report-to" not in vercel_raw:
        issues.append(
            {
                "check": "csp-report-only-no-report-to",
                "severity": "error",
                "detail": "vercel.json delivers Content-Security-Policy-Report-Only without report-to (triggers Safari/WebKit console errors).",
            }
        )

    for map_file in ("PlaceDetailOsmMap.tsx", "TripadvisorOsmMap.tsx"):
        text = (ROOT_DIR / "src" / "components" / map_file).read_text(encoding="utf-8")
        idx = text.find("new maplibregl.Map(")
        if idx == -1:
            issues.append({"check": f"map-init-{map_file}", "severity": "error", "detail": f"Missing MapLibre init in {map_file}"})
        else:
            preceding = text[max(0, idx - 200) : idx]
            if "try {" not in preceding:
                issues.append(
                    {
                        "check": f"map-try-catch-{map_file}",
                        "severity": "error",
                        "detail": f"{map_file} constructs maplibregl.Map without a surrounding try/catch guard.",
                    }
                )

    return issues


def is_ignored_local_console_error(text: str, using_local_static: bool) -> bool:
    if not using_local_static:
        return False
    return bool(
        re.search(r"/api/daily-sync", text)
        or (re.search(r"status of 404", text) and "daily-sync" in text)
        or re.search(r"Failed to load resource: the server responded with a status of 404 \(File not found\)", text)
    )


def audit_profile(
    browsers: dict[str, Any],
    playwright_obj: Any,
    prof: dict[str, Any],
    base_url: str,
    using_local_static: bool,
) -> dict[str, Any]:
    eng = prof["engine"]
    if eng not in browsers:
        browsers[eng] = getattr(playwright_obj, eng).launch(headless=True)

    ctx_kwargs: dict[str, Any] = {
        "viewport": prof["viewport"],
        "has_touch": prof["has_touch"],
        "color_scheme": prof.get("color_scheme", "light"),
    }
    if eng != "firefox":
        ctx_kwargs["is_mobile"] = prof["is_mobile"]
        if "device_scale_factor" in prof:
            ctx_kwargs["device_scale_factor"] = prof["device_scale_factor"]

    context = browsers[eng].new_context(**ctx_kwargs)
    page = context.new_page()
    page.set_default_timeout(6000)

    console_errors: list[str] = []
    page_errors: list[str] = []
    first_party_failures: list[dict[str, Any]] = []
    third_party_warnings: list[dict[str, Any]] = []
    origin = urllib.parse.urlparse(base_url).netloc

    def on_console(msg: Any) -> None:
        if msg.type != "error":
            return
        txt = msg.text[:260]
        if is_ignored_local_console_error(txt, using_local_static):
            return
        console_errors.append(txt)

    def on_response(resp: Any) -> None:
        if resp.status < 400:
            return
        parsed = urllib.parse.urlparse(resp.url)
        if using_local_static and parsed.netloc == origin and parsed.path.startswith("/api/"):
            return
        entry = {"url": resp.url[:140], "status": resp.status}
        if parsed.netloc == origin:
            first_party_failures.append(entry)
        else:
            third_party_warnings.append(entry)

    page.on("console", on_console)

    def on_pageerror(err: Any) -> None:
        msg = str(err)[:240]
        # WebKit occasionally surfaces an aborted Firestore long-polling Listen URL when navigating mid-stream
        if "firestore.googleapis.com" in msg and "/Listen/channel" in msg:
            third_party_warnings.append({"url": msg[:140], "status": "aborted-listen"})
            return
        page_errors.append(msg)

    page.on("pageerror", on_pageerror)
    page.on("response", on_response)

    failures: list[str] = []
    warnings: list[str] = []
    details: dict[str, Any] = {}

    try:
        page.goto(base_url, wait_until="domcontentloaded", timeout=25000)
        page.wait_for_timeout(3000)

        initial = page.evaluate(
            """() => {
                const docEl = document.documentElement;
                const body = document.body;
                const imgs = Array.from(document.querySelectorAll('img'));
                const brokenImgs = imgs.filter(i => i.complete && i.naturalWidth === 0).map(i => i.src.slice(0, 100));
                const listItems = document.querySelectorAll('[data-testid^="map-list-item-"]').length;
                const c = document.querySelector('.maplibregl-canvas');
                const cr = c ? c.getBoundingClientRect() : null;
                const fallback = !!document.querySelector('[data-testid="osm-map-fallback"]');
                return {
                    innerWidth: window.innerWidth,
                    scrollWidth: docEl.scrollWidth,
                    overflowX: docEl.scrollWidth > window.innerWidth,
                    bodyOverflowX: getComputedStyle(body).overflowX,
                    listItems,
                    mapCanvas: cr ? { w: Math.round(cr.width), h: Math.round(cr.height) } : null,
                    mapFallback: fallback,
                    brokenImgsCount: brokenImgs.length,
                    brokenImgs: brokenImgs.slice(0, 3),
                };
            }"""
        )
        details["initial"] = initial

        if initial["overflowX"]:
            failures.append(f"Horizontal overflow on initial load ({initial['scrollWidth']} > {initial['innerWidth']})")
        if initial["bodyOverflowX"] == "hidden":
            failures.append("document.body computed overflow-x is 'hidden' (breaks position: sticky)")
        if initial["listItems"] == 0:
            failures.append("Zero map list items rendered")
        if initial["brokenImgsCount"] > 0:
            warnings.append(f"{initial['brokenImgsCount']} broken images detected (3rd-party CDN check)")

        # Desktop map check (including deep interactive checks)
        if prof["viewport"]["width"] >= 1024:
            has_canvas = initial["mapCanvas"] and initial["mapCanvas"]["w"] > 0 and initial["mapCanvas"]["h"] > 0
            if not has_canvas and not initial["mapFallback"]:
                failures.append("Desktop MapLibre canvas missing and no fallback rendered")

            if prof["name"] == "windows-desktop-chromium":
                expected_count, newest_id = load_expected_spots_info()
                pin_info = page.evaluate(
                    """(newestId) => {
                        const pins = Array.from(document.querySelectorAll('[data-testid^="osm-pin-"]'));
                        const hasNewest = newestId
                            ? !!document.querySelector(`[data-testid="osm-pin-${newestId}"]`)
                            : false;
                        return { pinCount: pins.length, hasNewest, newestId };
                    }""",
                    newest_id,
                )
                details["mapPins"] = pin_info
                if pin_info["pinCount"] == 0:
                    if not initial["mapFallback"]:
                        failures.append("Zero MapLibre pins ([data-testid^='osm-pin-']) rendered")
                elif using_local_static:
                    if expected_count > 0 and pin_info["pinCount"] != expected_count:
                        failures.append(
                            f"Map pin count mismatch on local dist/: rendered {pin_info['pinCount']}, expected {expected_count}"
                        )
                    if newest_id and not pin_info["hasNewest"]:
                        failures.append(f"Newest spot pin osm-pin-{newest_id} missing from DOM")
                elif expected_count > 0 and pin_info["pinCount"] != expected_count:
                    warnings.append(
                        f"Live map pin count {pin_info['pinCount']} differs from local dataset {expected_count} (pending deploy?)"
                    )

                # Pin click -> preview card check
                if pin_info["pinCount"] > 0:
                    target_pin = (
                        page.locator(f'[data-testid="osm-pin-{newest_id}"]')
                        if newest_id and pin_info["hasNewest"]
                        else page.locator('[data-testid^="osm-pin-"]').first
                    )
                    try:
                        target_pin.click(force=True, timeout=4000)
                        page.wait_for_timeout(450)
                        preview = page.evaluate(
                            """() => {
                                const card = document.querySelector('[data-testid="osm-preview-card"]');
                                return { visible: !!card, textLen: card ? card.textContent.trim().length : 0 };
                            }"""
                        )
                        details["mapPreviewCard"] = preview
                        if not preview["visible"] or preview["textLen"] == 0:
                            failures.append("Clicking map pin did not display non-empty osm-preview-card")
                    except Exception as exc:
                        warnings.append(f"Map pin click check warning: {str(exc)[:120]}")

                # Map style toggle check
                style_trigger = page.locator('[data-testid="osm-style-trigger"]')
                if style_trigger.count() > 0:
                    try:
                        style_trigger.first.click(timeout=3000)
                        page.wait_for_timeout(300)
                        style_opts = page.locator('[data-testid^="osm-style-option-"]')
                        if style_opts.count() > 1:
                            style_opts.nth(1).click(timeout=3000)
                            page.wait_for_timeout(500)
                        elif style_opts.count() == 1:
                            style_opts.first.click(timeout=3000)
                            page.wait_for_timeout(400)
                        details["mapStyleToggle"] = {"triggerFound": True, "options": style_opts.count()}
                    except Exception as exc:
                        warnings.append(f"Map style toggle warning: {str(exc)[:120]}")
                else:
                    details["mapStyleToggle"] = {"triggerFound": False}

                # Public Add-Spot removal assertion on local dist/
                if using_local_static:
                    add_spot_count = page.evaluate(
                        """() => ({
                            heroAddBtn: document.querySelectorAll('[data-testid="hero-add-spot-btn"]').length,
                            placeModal: document.querySelectorAll('[data-testid="place-modal"]').length
                        })"""
                    )
                    details["addSpotRemoved"] = add_spot_count
                    if add_spot_count["heroAddBtn"] > 0 or add_spot_count["placeModal"] > 0:
                        failures.append(f"Public Add-Spot UI still present: {add_spot_count}")

        # Dark-mode OS GoogleSignInButton check (9e01e43 intentionally supports OS dark mode)
        if prof.get("check_dark_mode_signin"):
            btn_bg = page.evaluate(
                """() => {
                    const btn = document.querySelector('[data-testid="header-google-signin-btn"]');
                    return btn ? getComputedStyle(btn).backgroundColor : null;
                }"""
            )
            details["googleSignInBgInDarkMode"] = btn_bg
            if not btn_bg or btn_bg in ("transparent", "rgba(0, 0, 0, 0)"):
                failures.append(f"GoogleSignInButton missing or transparent ({btn_bg}) under OS dark mode")

        # Touch input font-size check (>= 16px prevents iOS Safari forced zoom)
        if prof.get("check_touch_inputs"):
            small_inputs = page.evaluate(
                """() => {
                    const els = Array.from(document.querySelectorAll('input, select, textarea')).filter(el => {
                        const type = (el.getAttribute('type') || '').toLowerCase();
                        if (['checkbox','radio','hidden','file','range','button','submit'].includes(type)) return false;
                        const r = el.getBoundingClientRect();
                        return r.width > 0 && r.height > 0;
                    });
                    return els.map(el => ({
                        id: el.id || el.getAttribute('data-testid') || el.tagName,
                        fontSize: parseFloat(getComputedStyle(el).fontSize)
                    })).filter(x => x.fontSize < 16);
                }"""
            )
            details["smallTouchInputs"] = small_inputs
            if small_inputs:
                failures.append(f"Touch inputs < 16px (causes iOS zoom): {small_inputs}")

        # A-Z tab check
        az_btn = page.locator('[data-testid="view-mode-az"]')
        if az_btn.count() > 0:
            az_btn.first.click()
            page.wait_for_timeout(400)
            az_info = page.evaluate(
                "({overflowX: document.documentElement.scrollWidth > window.innerWidth, buckets: document.querySelectorAll('[data-testid^=\"az-bucket-\"]').length})"
            )
            details["azMode"] = az_info
            if az_info["overflowX"]:
                failures.append("Horizontal overflow in A-Z directory mode")
            page.locator('[data-testid="view-mode-map"]').first.click()
            page.wait_for_timeout(350)

        # Mobile / Tablet Map pane toggle
        if prof["viewport"]["width"] < 1024:
            map_toggle = page.locator('[data-testid="mobile-pane-map"]')
            if map_toggle.count() > 0:
                map_toggle.first.click()
                page.wait_for_timeout(2400)
                mob_map = page.evaluate(
                    """() => {
                        const c = document.querySelector('.maplibregl-canvas');
                        const r = c ? c.getBoundingClientRect() : null;
                        const fallback = !!document.querySelector('[data-testid="osm-map-fallback"]');
                        return {
                            hasCanvas: !!(r && r.width > 0 && r.height > 0),
                            w: r ? Math.round(r.width) : 0,
                            h: r ? Math.round(r.height) : 0,
                            fallback,
                            overflowX: document.documentElement.scrollWidth > window.innerWidth
                        };
                    }"""
                )
                details["mobileMap"] = mob_map
                if mob_map["overflowX"]:
                    failures.append("Horizontal overflow in mobile Map view")
                if not mob_map["hasCanvas"] and not mob_map["fallback"]:
                    failures.append("Mobile MapLibre canvas missing and no fallback rendered")
                page.locator('[data-testid="mobile-pane-list"]').first.click()
                page.wait_for_timeout(300)

        # Place Detail Modal + Scroll Lock + Mini-Map check
        detail_btn = page.locator('[data-testid^="map-list-detail-btn-"], [data-testid^="map-list-item-"] button').first
        if detail_btn.count() > 0:
            detail_btn.click()
            page.wait_for_timeout(1200)
            modal_info = page.evaluate(
                """() => {
                    const m = document.querySelector('[data-testid="place-detail-modal"]');
                    const panel = m ? m.firstElementChild : null;
                    const r = panel ? panel.getBoundingClientRect() : null;
                    const mini = m ? m.querySelector('.maplibregl-canvas') : null;
                    const mr = mini ? mini.getBoundingClientRect() : null;
                    const miniFallback = m ? !!m.querySelector('[data-testid="detail-osm-map-fallback"]') : false;
                    return {
                        opened: !!m,
                        panelH: r ? Math.round(r.height) : 0,
                        winH: window.innerHeight,
                        overflowX: document.documentElement.scrollWidth > window.innerWidth,
                        scrollLocked: document.documentElement.dataset.scrollLocked === 'true',
                        miniCanvas: !!(mr && mr.width > 0 && mr.height > 0),
                        miniW: mr ? Math.round(mr.width) : 0,
                        miniH: mr ? Math.round(mr.height) : 0,
                        miniFallback
                    };
                }"""
            )
            details["modal"] = modal_info
            if not modal_info["opened"]:
                failures.append("PlaceDetailModal failed to open")
            else:
                if modal_info["overflowX"]:
                    failures.append("Horizontal overflow inside PlaceDetailModal")
                if modal_info["panelH"] > modal_info["winH"] + 2:
                    failures.append(f"PlaceDetailModal taller than viewport ({modal_info['panelH']} > {modal_info['winH']})")
                if not modal_info["scrollLocked"]:
                    failures.append("Body scroll lock (data-scroll-locked) not active while modal open")
                if not modal_info["miniCanvas"] and not modal_info["miniFallback"]:
                    failures.append("PlaceDetailOsmMap mini-map canvas collapsed (0px) without fallback")
                if prof["name"] == "windows-desktop-chromium":
                    dir_btn = page.locator('[data-testid="modal-directions-osm-btn"]')
                    if dir_btn.count() > 0:
                        try:
                            dir_btn.first.click(timeout=3000)
                            page.wait_for_timeout(2500)
                            route_visible = page.locator('[data-testid="modal-osm-route-summary"]').count() > 0
                            details["modalRouteCheck"] = {"btnFound": True, "routeSummaryVisible": route_visible}
                            if not route_visible:
                                warnings.append("modal-osm-route-summary not rendered within 2.5s (external routing API/location may be unavailable)")
                        except Exception as exc:
                            warnings.append(f"Modal directions click warning: {str(exc)[:120]}")
                    else:
                        details["modalRouteCheck"] = {"btnFound": False}
                page.locator('[data-testid="close-place-detail-modal"]').first.click()
                page.wait_for_timeout(300)
                unlocked = page.evaluate("document.documentElement.dataset.scrollLocked === undefined")
                if not unlocked:
                    failures.append("Body scroll lock remained stuck after closing PlaceDetailModal")

        # Standalone Reviews tab check on key desktop + iOS profiles
        if prof.get("check_reviews_tab"):
            sep = "&" if "?" in base_url else "?"
            page.goto(f"{base_url}{sep}reviewsTab=1", wait_until="domcontentloaded", timeout=20000)
            page.wait_for_timeout(1200)
            rev_info = page.evaluate(
                """() => ({
                    rendered: !!document.querySelector('[data-testid="reviews-standalone-tab-view"]'),
                    overflowX: document.documentElement.scrollWidth > window.innerWidth
                })"""
            )
            details["reviewsTab"] = rev_info
            if not rev_info["rendered"]:
                failures.append("Standalone ?reviewsTab=1 view failed to render")
            if rev_info["overflowX"]:
                failures.append("Horizontal overflow on ?reviewsTab=1")

        if console_errors:
            failures.append(f"{len(console_errors)} console error(s): {console_errors[0]}")
        if page_errors:
            failures.append(f"{len(page_errors)} uncaught pageerror(s): {page_errors[0]}")
        if first_party_failures:
            failures.append(f"{len(first_party_failures)} first-party HTTP error(s): {first_party_failures[0]}")
        if third_party_warnings:
            warnings.append(f"{len(third_party_warnings)} third-party HTTP warning(s)")

    except Exception as exc:
        failures.append(f"Exception: {str(exc)[:220]}")
    finally:
        context.close()

    return {
        "profile": prof["name"],
        "engine": eng,
        "viewport": f"{prof['viewport']['width']}x{prof['viewport']['height']}",
        "status": "PASS" if not failures else "FAIL",
        "failures": failures,
        "warnings": warnings,
        "consoleErrors": console_errors,
        "pageErrors": page_errors,
        "firstPartyFailures": first_party_failures,
        "thirdPartyWarnings": third_party_warnings,
        "details": details,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="RealLocal 6-platform Playwright & static audit")
    parser.add_argument("--url", help="Target URL (if omitted, serves local dist/ with vercel.json headers)")
    parser.add_argument("--json-out", help="Optional path to save JSON report")
    parser.add_argument("--skip-static", action="store_true", help="Skip static invariant checks")
    args = parser.parse_args()

    static_issues = [] if args.skip_static else run_static_checks()
    server = None
    using_local_static = False
    base_url = args.url

    try:
        if not base_url:
            server, base_url = start_dist_server()
            using_local_static = True

        profile_results: list[dict[str, Any]] = []
        with sync_playwright() as p:
            browsers: dict[str, Any] = {}
            try:
                for prof in PROFILES:
                    res = audit_profile(browsers, p, prof, base_url, using_local_static)
                    profile_results.append(res)
                    print(
                        f"[{res['status']}] {res['profile']} ({res['engine']} {res['viewport']})"
                        + (f" — {len(res['failures'])} failure(s)" if res["failures"] else ""),
                        flush=True,
                    )
                    for fail in res["failures"]:
                        print(f"    FAIL: {fail}", flush=True)
                    for warn in res["warnings"]:
                        print(f"    WARN: {warn}", flush=True)
            finally:
                for b in browsers.values():
                    b.close()

        summary = {
            "targetUrl": base_url,
            "mode": "local-dist-with-vercel-csp" if using_local_static else "live-url",
            "staticIssues": static_issues,
            "passedProfiles": sum(1 for r in profile_results if r["status"] == "PASS"),
            "totalProfiles": len(profile_results),
            "profiles": profile_results,
        }

        if args.json_out:
            out_path = Path(args.json_out)
            out_path.parent.mkdir(parents=True, exist_ok=True)
            out_path.write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")

        if static_issues:
            print(f"\nStatic checks FAILED ({len(static_issues)}):")
            for issue in static_issues:
                print(f"  - [{issue['check']}] {issue['detail']}")

        all_ok = (len(static_issues) == 0) and all(r["status"] == "PASS" for r in profile_results)
        print(f"\nSummary: {summary['passedProfiles']}/{summary['totalProfiles']} platforms PASS, {len(static_issues)} static issue(s).")
        return 0 if all_ok else 1
    finally:
        if server is not None:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    raise SystemExit(main())
