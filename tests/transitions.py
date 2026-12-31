# SPDX-License-Identifier: MIT
"""Check the two SVG connections on a live page through responsive reflows."""
import argparse

from playwright.sync_api import expect, sync_playwright


# Project the actual drawn endpoints into viewport coordinates. Comparing only
# SVG boxes would miss a stretched viewBox or an incorrect stroke transform.
MEASURE = """() => {
  const rect = s => document.querySelector(s).getBoundingClientRect();
  const path = el => {
    const point = t => el.getPointAtLength(el.getTotalLength()*t).matrixTransform(el.getScreenCTM());
    const {a,d} = el.getScreenCTM();
    return [point(0).x,point(0).y,point(1).x,point(1).y,a,d];
  };
  const stacked = innerWidth <= 900;
  return {
    overflow: document.documentElement.scrollWidth > innerWidth,
    source: rect('.map'), controls: rect('.station figcaption'),
    station: rect(stacked ? '#station-heading' : '.station figure'),
    target: rect(stacked ? '#code-title' : '.editing svg'),
    incoming: path(document.querySelector('.transfer .lit')),
    paths: Array.from(document.querySelectorAll('.handoff .stems path'), path),
    heads: Array.from(document.querySelectorAll('.handoff .heads path'), path)
  };
}"""


def center(box):
    return box["left"] + box["width"] / 2


def measure(page, width):
    page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))")
    result = page.evaluate(MEASURE)
    assert not result["overflow"]
    start, controls = result["source"], result["controls"]
    station, target = result["station"], result["target"]
    x, _, end, y, sx, sy = result["incoming"]
    assert sx == sy == 1 and abs(x - center(start)) < 1
    assert station["left"] < end < station["right"] and 0 < station["top"] - y < 20
    paths = result["paths"]
    assert len(paths) == 3 and paths == result["heads"]
    assert paths[0][2] < paths[1][2] < paths[2][2]
    if width > 900:
        assert abs(end - center(station)) < 1
        assert abs(paths[1][2] - center(target)) < 1
    for x, y, end, bottom, sx, sy in paths:
        assert sx == sy == 1 and abs(x - center(controls)) < 1
        assert 0 < y - controls["bottom"] < 24
        assert target["left"] < end < target["right"]
        if width > 900:
            assert 0 < target["top"] + target["height"] * 43 / 460 - bottom < 10
        else:
            assert 0 < target["top"] - bottom < 20
    print(width, "handoff from", round(paths[0][0]), "to", [round(p[2]) for p in paths])


def scroll(page, scene, line, head):
    page.locator(scene).evaluate("e => scrollBy(0, e.getBoundingClientRect().top - innerHeight * .74)")
    distance = round(page.viewport_size["height"] * .16)

    def offsets():
        page.wait_for_timeout(220)
        body, point = page.evaluate("""selectors => selectors.map(s =>
            parseFloat(getComputedStyle(document.querySelector(s)).strokeDashoffset))""", [line, head])
        assert abs(body - point - 99) < .1, "Point has separated from its line"
        return round(body, 1)

    before = offsets()
    page.mouse.wheel(0, distance)
    forward = offsets()
    page.mouse.wheel(0, -distance)
    back = offsets()
    assert 0 < forward < before < 100 and abs(back - before) < .5, (before, forward, back)
    print(scene, "dash offset", before, forward, back)


def check(browser, url):
    page = browser.new_page(reduced_motion="no-preference")
    page.goto(url)
    page.evaluate("document.fonts.ready")
    page.locator(".handoff .stems path[d]").first.wait_for()
    for width, height in [(3440, 1440), (2560, 1080), (2560, 1440), (1920, 1080),
                          (1440, 900), (1366, 768), (901, 720), (900, 720),
                          (768, 1024), (390, 844), (320, 640), (3440, 1440)]:
        page.set_viewport_size({"width": width, "height": height})
        page.locator("#ide").evaluate("e => e.scrollIntoView({block:'center'})")
        measure(page, width)
        if width in (3440, 1366, 390):
            scroll(page, ".transfer", ".lit", ".pulse")
            scroll(page, ".handoff", ".stems", ".heads")

    page.locator("#motion").click()
    expect(page.locator(".handoff")).to_be_hidden()
    page.set_viewport_size({"width": 390, "height": 844})
    page.locator("#motion").click()
    measure(page, 390)
    page.emulate_media(reduced_motion="reduce")
    expect(page.locator(".handoff")).to_be_hidden()
    expect(page.locator(".transfer")).to_be_hidden()
    print("PASS resizing, pause and reduced motion")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url")
    parser.add_argument("--chromium")
    args = parser.parse_args()
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=args.chromium, args=["--disable-webgl"])
        check(chromium, args.url)
        chromium.close()
