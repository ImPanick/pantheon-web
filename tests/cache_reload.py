# SPDX-License-Identifier: MIT
"""Exercise a normal Chromium reload across two deployments on one origin."""
import argparse
import io
import mimetypes
import re
import subprocess
import threading
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
LEGACY = "2820e9d43b8d800166d4a3c2892cca4fb5ff999bdd5456c9916c25bf42350b5b"
UNVERSIONED = "3d9e1b7fc6e34613b4d762555d37046a099d8648c04fcad06923522cbbdb16c4"


def snapshot(commit):
    archive = subprocess.check_output(
        ["git", "archive", "--format=zip", commit, "public"], cwd=ROOT
    )
    with zipfile.ZipFile(io.BytesIO(archive)) as files:
        return {name.removeprefix("public/"): files.read(name)
                for name in files.namelist() if not name.endswith("/")}


class Site(BaseHTTPRequestHandler):
    """Mirror the apex browser TTL for scripts and styles, even across releases."""

    def do_GET(self):
        files = self.server.files
        name = urlsplit(self.path).path.lstrip("/") or "index.html"
        self.server.requests.append(self.path)
        if name not in files:
            self.send_error(404)
            return
        body = files[name]
        self.send_response(200)
        self.send_header("Content-Type", mimetypes.guess_type(name)[0] or "application/octet-stream")
        self.send_header("Content-Length", str(len(body)))
        cached = name.endswith((".js", ".css"))
        self.send_header("Cache-Control", "public, max-age=14400" if cached else "public, no-cache")
        for line in files["_headers"].decode().splitlines():
            if line.strip().startswith("Content-Security-Policy:"):
                self.send_header("Content-Security-Policy", line.split(":", 1)[1].strip())
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


def controls(page):
    page.locator(".hero a[href='#install']").click()
    expect(page.locator("#to-install")).to_have_attribute("aria-selected", "true")
    page.locator("#to-specs").click()
    expect(page.locator("#install")).to_be_hidden()
    page.locator("#to-install").click()
    expect(page.locator("#single")).to_be_visible()
    page.locator("#t-windows").click()
    expect(page.locator("#p-windows")).to_be_visible()
    expect(page.locator("#p-docker")).to_be_hidden()
    page.locator("#t-docker").click()
    expect(page.locator("#p-docker")).to_be_visible()
    expect(page.locator("#p-windows")).to_be_hidden()

    button = page.locator(".station button")
    image = page.locator(".station img")
    original = image.evaluate("img => img.src")
    button.click()
    expect(button).to_have_text("Hand back")
    expect(image).to_have_attribute("src", re.compile("^data:image/"))
    button.click()
    expect(image).to_have_js_property("src", original)

    launch = page.locator("#apollo .try-request")
    launch.click()
    page.locator("#orb").evaluate("img => img.decode()")
    page.locator(".show-request").click()
    expect(page.locator("#request.guided")).to_be_focused()
    page.keyboard.press("Escape")
    expect(launch).to_be_focused()
    expect(launch).to_have_attribute("aria-expanded", "false")
    expect(page.locator("#orb")).to_have_attribute("src", re.compile(r"lens-needs\.webp$"))


def reload_page(browser, url, server=None, release=None, broken=False):
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    try:
        initial = page.goto(url)
        assert initial.status == 200
        if server:
            for script in ("/assets/site.js", "/assets/hero.js"):
                assert script in server.requests, f"Cache was not primed for {script}"
            server.requests.clear()
            server.files = release
        response = page.reload()
        assert response.status == 200
        assert page.evaluate("performance.getEntriesByType('navigation')[0].type") == "reload"
        if server:
            assert response.body() == release["index.html"]
            assert "/" in server.requests
            for script in ("/assets/site.js", "/assets/hero.js"):
                assert script not in server.requests, f"Unexpected refetch of {script}"
                if not broken:
                    assert any(u.startswith(script + "?v=") for u in server.requests), script
        if broken:
            # The unversioned deployment must really exhibit the old failure.
            cached = page.evaluate("""performance.getEntriesByType('resource')
                .filter(r => r.transferSize === 0 && r.decodedBodySize > 0)
                .map(r => new URL(r.name).pathname)""")
            assert {"/assets/site.js", "/assets/hero.js"}.issubset(cached), cached
            expect(page.locator(".guide-nav [role=tab]")).to_have_count(0)
            expect(page.locator(".station button")).to_have_count(1)
            expect(page.locator(".station button")).to_be_hidden()
            print("Reproduced stale JavaScript on ordinary reload of the unversioned release")
        else:
            controls(page)
            assert not errors, errors
            print(f"PASS {url} ordinary reload, installation tabs, workstation handoff, Apollo guide")
    finally:
        page.close()


def regression(browser):
    legacy = snapshot(LEGACY)
    unversioned = snapshot(UNVERSIONED)
    root = ROOT / "public"
    current = {p.relative_to(root).as_posix(): p.read_bytes() for p in root.rglob("*") if p.is_file()}
    with ThreadingHTTPServer(("127.0.0.1", 0), Site) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            for old, new in [(legacy, unversioned), (legacy, current), (unversioned, current)]:
                print("Priming", LEGACY[:7] if old is legacy else UNVERSIONED[:7],
                      "then serving", UNVERSIONED[:7] if new is unversioned else "public/")
                server.files = old
                server.requests = []
                reload_page(browser, f"http://127.0.0.1:{server.server_port}/",
                            server, new, broken=new is unversioned)
        finally:
            server.shutdown()
            thread.join()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="Only check the two live hosts")
    parser.add_argument("--chromium", help="Path to an installed Chromium executable")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium)
        print("Chromium", browser.version)
        if args.live:
            for site in ("https://getpantheon.ai/", "https://getpantheon.pages.dev/"):
                reload_page(browser, site)
        else:
            regression(browser)
        browser.close()
