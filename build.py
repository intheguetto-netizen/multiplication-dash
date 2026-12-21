#!/usr/bin/env python3
"""Build index.html from src/mdash-body.html.

The game is written once, in src/mdash-body.html, and shipped two ways.

  * As a Claude artifact, where the page is published WITHOUT a document
    skeleton: the artifact runtime supplies <!doctype>, <html>, <head> and
    <body> itself, so src/mdash-body.html must not contain them. Publish
    that file as-is.

  * As a standalone page -- GitHub Pages, or a file copied onto a
    Chromebook and opened offline -- which does need the skeleton. That is
    what this script adds, writing index.html at the repo root.

Run it after every edit to the source:

    python3 build.py

It is deliberately dumb: a string splice, no templating, no dependencies.
Keep it that way, so that what ships is what you wrote.
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src" / "mdash-body.html"
OUT = ROOT / "index.html"

HEAD = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="A free times-tables runner for classrooms: every fork asks a multiplication or a division, and only the right lane stays open. No sign-up, nothing leaves the device. English, Español, Català.">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icon-192.png">
<meta property="og:type" content="website">
<meta property="og:title" content="Multiplication Dash">
<meta property="og:description" content="Times tables you have to run through. Free for classrooms, no sign-up. English, Español, Català.">
<meta property="og:url" content="https://intheguetto-netizen.github.io/multiplication-dash/">
<meta property="og:image" content="https://intheguetto-netizen.github.io/multiplication-dash/cover.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<style>:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>
"""

MARK = "\n<div id=\"app\">"


def build(body: str) -> str:
    if MARK not in body:
        sys.exit("src/mdash-body.html has no '<div id=\"app\">' to split on")
    i = body.index(MARK)
    return HEAD + body[:i] + "\n</head>\n<body>\n" + body[i:] + "\n</body>\n</html>\n"


def main() -> None:
    body = SRC.read_text(encoding="utf-8")
    for bad in ("<!doctype", "<html", "<head>", "<body>"):
        if bad in body.lower():
            sys.exit(f"src/mdash-body.html must not contain {bad!r}: "
                     "the artifact runtime adds the skeleton, this script adds it "
                     "for the standalone page, and two of them is a broken page.")
    OUT.write_text(build(body), encoding="utf-8")
    print(f"index.html  {OUT.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
