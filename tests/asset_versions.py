# SPDX-License-Identifier: MIT
"""Check local JS and CSS cache keys, including shared and lazy-loaded modules."""
import hashlib
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

PUBLIC = Path(__file__).resolve().parents[1] / "public"
THREE = PUBLIC / "assets/vendor/three.module.min.js"

# The site uses literal module specifiers and stylesheet URLs.
IMPORT = re.compile(r"""\b(?:from\s+|import\s*(?:\(\s*)?)["']([^"']+)["']""")
CSS_IMPORT = re.compile(r"""@import\s+(?:url\(\s*)?["']?([^"')\s]+)""")


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "script" and attrs.get("src"):
            self.urls.append(attrs["src"])
        if tag == "link" and attrs.get("href"):
            rel = attrs.get("rel", "").lower().split()
            if ("stylesheet" in rel or "modulepreload" in rel
                    or ("preload" in rel and attrs.get("as") in ("script", "style"))):
                self.urls.append(attrs["href"])


def references(source):
    text = source.read_text(encoding="utf-8")
    if source.suffix == ".html":
        parser = Links()
        parser.feed(text)
        return parser.urls
    return (CSS_IMPORT if source.suffix == ".css" else IMPORT).findall(text)


def check():
    errors = []
    count = 0
    for source in sorted(PUBLIC.rglob("*")):
        if source == THREE or source.suffix not in {".html", ".js", ".css"}:
            continue
        for ref in references(source):
            url = urlsplit(ref)
            if url.scheme or url.netloc:
                continue
            path = unquote(url.path)
            base = PUBLIC if path.startswith("/") else source.parent
            asset = (base / path.lstrip("/")).resolve()
            label = f"{source.relative_to(PUBLIC)} -> {ref}"
            if not asset.is_relative_to(PUBLIC) or not asset.is_file():
                errors.append(f"{label} (missing or outside public/)")
            elif asset != THREE:
                count += 1
                version = hashlib.sha256(asset.read_bytes()).hexdigest()[:12]
                if url.query != f"v={version}":
                    errors.append(f"{label} (expected ?v={version})")
    if errors:
        raise SystemExit("\n".join(errors))
    if not count:
        raise SystemExit("No local asset references found")
    print(f"PASS {count} versioned script and stylesheet references")


if __name__ == "__main__":
    check()
