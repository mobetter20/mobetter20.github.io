"""Shared static markup for piece-level reader actions."""
from html import escape
from hashlib import sha256
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://ajin.im"
HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.6c0 4.2-8.8 9.2-8.8 9.2s-8.8-5-8.8-9.2a4.5 4.5 0 0 1 8.8-1.5 4.5 4.5 0 0 1 8.8 1.5Z"/></svg>'
SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M7 11H5v9h14v-9h-2"/></svg>'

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
    return (f'<div class="piece-share piece-engagement" role="group" aria-label="Respond to this piece" hidden>'
            '<span class="share-status" role="status" aria-atomic="true"></span>'
            f'<button type="button" data-like="{escape(slug, quote=True)}" aria-label="Like" aria-pressed="false" title="Like">{HEART}</button>'
            f'<button type="button" class="share-button" data-share-icon data-share-title="{escape(title, quote=True)}"'
            f' data-share-url="{escape(url, quote=True)}" aria-label="Share" hidden>{SHARE}</button></div>')
