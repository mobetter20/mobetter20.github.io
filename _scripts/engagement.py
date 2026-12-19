"""Shared static markup for piece-level reader actions."""
from html import escape
from hashlib import sha256
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://ajin.im"
SHARE = ('<svg viewBox="0 0 24 24" aria-hidden="true">'
         '<path d="M18.6 4.9L5.35 12l13.25 7.1" stroke-width="1.45"/>'
         '<g stroke="none" fill="currentColor"><circle cx="18.6" cy="4.9" r="2.95"/>'
         '<circle cx="18.6" cy="19.1" r="2.95"/>'
         '<circle cx="5.35" cy="12" r="2.95" fill="var(--share-red,#8d3e2c)"/></g></svg>')


def cartoon_url(slug):
    # Home changes as new cartoons are published. Each viewer URL stays put.
    return f"{ORIGIN}/browse/{slug}.html"


def attributes(slug, kind, surface):
    fmt = re.sub(r"[^a-z0-9]+", "-", kind.lower()).strip("-")
    return (f' data-piece-id="{escape(slug, quote=True)}" data-piece-format="{escape(fmt, quote=True)}"'
            f' data-piece-surface="{escape(surface, quote=True)}"')

def asset(path):
    version = sha256((ROOT / path).read_bytes()).hexdigest()[:10]
    return f"/{path}?v={version}"

def assets():
    return (f'<link rel="stylesheet" href="{asset("assets/paper/engagement.css")}">'
            f'<script src="{asset("assets/paper/share.js")}" defer></script>'
            f'<script src="{asset("assets/paper/engagement.js")}" defer></script>')

def control(slug, title, url):
    return (f'<div class="piece-share piece-engagement" role="group" aria-label="Share this piece" data-share-id="{escape(slug, quote=True)}" hidden>'
            '<span class="share-status" role="status" aria-atomic="true"></span>'
            f'<button type="button" class="share-button" data-share-icon data-share-title="{escape(title, quote=True)}"'
            f' data-share-url="{escape(url, quote=True)}" aria-label="Share" hidden>{SHARE}</button></div>')
