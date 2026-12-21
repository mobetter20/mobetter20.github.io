"""Build the native first visit and the small, browser-local return plan."""
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re

CATEGORIES = ("opener", "regular", "deep", "archive")
INTRO = ("skip-silence", "about", "secondnest-pelican-55")
PAIR = ("against-my-better-judgment", "without-my-better-judgment")
SCRIPT = Path(__file__).with_name("browse_visits.js")


def prose_opening(item, excerpt):
    """Keep existing handcrafted openings. New prose can use its published excerpt."""
    title = escape(item["title"])
    url = escape(item["url"], quote=True)
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", excerpt or "")
    return ('<div class="manuscript excerpt"><p class="writing-label">is writing</p>'
            f'<h1>{title}</h1><div class="prose"><p>{escape(text)}</p></div>'
            f'<a href="{url}" target="_blank" rel="noopener" class="continue">'
            'Continue reading →</a></div>')


def assign(saved, entries, prose):
    """The explicit review wins. Ordinary additions need no secondary hand-edited list."""
    roles = saved["categories"]
    for slug, role in roles.items():
        if slug == "about" or role not in CATEGORIES:
            raise ValueError(f"Invalid browse category for {slug}: {role}")
    for slug, item in entries.items():
        if slug == "about":
            continue
        role = roles.get(slug, "archive" if item.get("archive_viewer") else "regular")
        item["category"] = role
        if role == "archive":
            # Preserve published links and readers even for a retired cartoon.
            if item.get("art") or item.get("opening") or item.get("frame") or item.get("clipping"):
                item["archive_viewer"] = True
            if not item.get("archive_viewer"):
                continue
        if slug in prose and not item.get("opening"):
            item["opening"] = prose_opening(item, prose[slug])
        if not any(item.get(k) for k in ("art", "opening", "frame", "clipping")):
            raise ValueError(f"{slug}: provide a viewer opening or set its category to archive")
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", slug):
            raise ValueError(f"Bad viewer ID {slug}")


def units(order):
    """Keep the introduction and the four-position follow-up gap intact."""
    protected = {}
    for start, end in (INTRO[::2], PAIR):
        if start in order and end in order:
            i, j = order.index(start), order.index(end)
            group = order[i:j+1]
            if (start == INTRO[0] and tuple(group) != INTRO) or (start == PAIR[0] and j-i != 4):
                raise ValueError(f"Broken viewer grouping at {start}")
            protected[start] = group
    i = 0
    while i < len(order):
        group = protected.get(order[i], [order[i]])
        yield group
        i += len(group)


def first_visit(saved, entries):
    base = saved["sequence"]
    if not base or len(base) != len(set(base)):
        raise ValueError("The editorial sequence must contain distinct IDs")
    active = {slug for slug, item in entries.items() if item.get("category") != "archive"}
    baseline = [slug for slug in base if slug in active]
    # An edited title/date never turns an original work into a new release.
    releases = [s for s in entries if s in active and s not in base]
    releases.sort(key=lambda s: (entries[s].get("day") or "", entries[s].get("release_order", 0)),
                  reverse=True)
    # A future downgrade should also move an early piece past the introduction.
    deferred = [s for s in baseline[:6] if entries[s].get("category") == "deep"]
    if deferred:
        baseline = [s for s in baseline if s not in deferred]
        baseline[10:10] = deferred
    # If an original opener moves category, promote the next eligible original.
    opening = next((s for s in baseline if entries[s].get("category") == "opener"), None)
    if not opening:
        raise ValueError("Choose an opener in the editorial sequence")
    baseline.remove(opening)
    baseline.insert(0, opening)
    early = [s for s in releases if entries[s]["category"] != "deep"]
    head = baseline[:10]
    for index, slug in zip((4, 8), early):
        if index < len(head):
            head[index] = slug
    pending = [s for s in releases if s not in head]
    result = list(head)
    # Displaced pieces remain in circulation. Start at #13, then every fifth place.
    next_slot = 13
    for group in units([s for s in baseline if s not in head]):
        if pending and len(result)+1 >= next_slot:
            result.append(pending.pop(0))
            next_slot = len(result) + 5
        result.extend(group)
    result.extend(pending)
    if len(result) != len(active) or set(result) != active:
        raise ValueError("A viewer entry was lost or repeated")
    list(units(result))
    return result, releases


def compile_plan(saved, entries, order, releases):
    # The first-visit pager is fully static. Return navigation needs only IDs and link labels.
    plan = dict(first=order, releases=releases,
                openers=[s for s in dict.fromkeys(saved["return_openers"] + order)
                         if s in order and entries[s].get("category") == "opener"],
                deep=[s for s in order if entries[s].get("category") == "deep"],
                mix=[s for s in saved["return_mix"] if s in order],
                intro=INTRO, pair=PAIR, titles=[entries[s]["title"] for s in order])
    data = json.dumps(plan, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    js = SCRIPT.read_text().replace("/* PLAN */", data)
    version = sha256(js.encode()).hexdigest()[:12]
    for slug, item in entries.items():
        if slug in order or item.get("archive_viewer"):
            item["rotation_version"] = version
    entries[order[0]]["rotation_source"] = js
    return js


def head(item, home=False):
    if home:
        # Decide before the first paint or any analytics. No network request on Home.
        return '<script data-home-visit>' + item["rotation_source"] + '</script>'
    if "rotation_version" not in item:
        return ""
    return f'<script defer src="/browse/rotation.js?v={item["rotation_version"]}"></script>'
