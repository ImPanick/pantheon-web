# SPDX-License-Identifier: MIT
"""Test visible idle loops and the visitor's motion controls in Chromium."""
import argparse

from playwright.sync_api import expect, sync_playwright


def check(page, url):
    page.goto(url)
    scene = page.locator("#scene.live")
    scene.wait_for()
    pause = page.locator("#motion")
    # Keep the pointer still. The old hero stopped drawing after 4.6 s.
    clip = scene.bounding_box()
    page.wait_for_timeout(11000)
    before = page.screenshot(clip=clip)
    page.wait_for_timeout(2300)
    assert page.screenshot(clip=clip) != before, "Idle atlas stopped moving"
    pause.click()
    page.wait_for_timeout(400)
    paused = page.screenshot(clip=clip)
    page.wait_for_timeout(1000)
    assert page.screenshot(clip=clip) == paused, "Atlas moved while paused"
    pause.click()
    page.wait_for_timeout(700)
    assert page.screenshot(clip=clip) != paused, "Play did not restart the atlas"

    def center(selector):
        page.locator(selector).evaluate("e => e.scrollIntoView({block:'center'})")

    center(".editing svg")
    expect(page.locator("#scene.playing")).to_have_count(0)
    expect(pause).to_be_in_viewport()
    edits = page.locator(".editing button")
    expect(edits).to_have_text("Replay edits")
    expect(edits).to_have_text("Show final edit", timeout=11000)
    expect(edits).to_have_text("Replay edits", timeout=6000)

    center(".deployment canvas")
    state = page.locator(".layout-state")
    expect(state).to_have_text("Separating services")
    expect(state).to_have_text("Example team deployment", timeout=7000)
    expect(state).to_have_text("Returning to one computer", timeout=12000)
    expect(state).to_have_text("Separating services")
    change = page.locator(".deployment button")
    change.click()
    expect(state).to_have_text("Example team deployment")
    change.click()
    expect(state).to_have_text("Single-host setup")
    pause.click()
    expect(page.locator(".playing")).to_have_count(0)
    pause.click()
    expect(state).to_have_text("Single-host setup")

    center(".workflow")
    layers = page.locator(".workflow .starlight g")
    expect(layers.first).to_be_attached()
    read = "groups => groups.map(g => Number(getComputedStyle(g).opacity))"
    first = layers.evaluate_all(read)
    page.wait_for_timeout(700)
    changes = [b - a for a, b in zip(first, layers.evaluate_all(read))]
    assert min(changes) < -.03 and max(changes) > .03, "Expected independent star fades"
    pause.click()
    assert not any(layers.evaluate_all(read)), "Paused highlights are still visible"
    pause.click()
    center(".monitor")
    page.wait_for_function("""() => !document.querySelector('.workflow .starlight')
        .getAnimations({subtree:true}).length""")
    expect(page.locator(".monitor.playing")).to_be_in_viewport()
    page.emulate_media(reduced_motion="reduce")
    expect(pause).to_be_hidden()
    expect(page.locator(".playing")).to_have_count(0)
    page.wait_for_function("!document.getAnimations().length")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", help="Homepage URL, including scheme")
    parser.add_argument("--chromium", help="Use an installed Chromium executable")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=args.chromium, args=["--enable-unsafe-swiftshader"]
        )
        check(browser.new_page(viewport={"width": 1260, "height": 800}), args.url)
        print("PASS idle atlas, pause, replay cycles, manual selection and reduced motion")
        browser.close()
