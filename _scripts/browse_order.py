"""Preserve one editorial order across publications and visits."""
from html import escape
import json
import re

CATEGORIES = ("opener", "regular", "deep", "archive")
INTRO = ("skip-silence", "about", "secondnest-pelican-55")
PAIR = ("against-my-better-judgment", "without-my-better-judgment")
REVIEW_AFTER = 10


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


def shared_order(saved, entries, record):
    """Replay previous insertions, then place only works joining this edition.

    The record is a private working copy. Only the normal viewer build saves it.
    Keep absent anchors during replay so a withdrawal cannot move their neighbours.
    """
    order = saved["sequence"].copy()
    if not order or len(set(order)) != len(order):
        raise ValueError("The editorial sequence must contain distinct IDs")
    published = record["published"]
    insertions = record["insertions"]
    known = set(order) | set(record["prior_archive"]) | set(published)
    for slug, anchor in insertions.items():
        if slug in order or (anchor is not None and anchor not in order):
            raise ValueError(f"Broken placement for {slug} after {anchor}")
        order.insert(0 if anchor is None else order.index(anchor) + 1, slug)

    active = {s for s, item in entries.items() if item.get("category") != "archive"}
    order = [s for s in order if s in active]
    # Dates only order additions within this batch. Correcting a date later is safe.
    pending = [s for s in entries if s not in known or (s in active and s not in order)]
    pending.sort(key=lambda s: (entries[s].get("day") or "", entries[s].get("release_order", 0)),
                 reverse=True)
    for slug in reversed(pending):
        role = entries[slug]["category"]
        if slug not in known:
            published[slug] = role
        if role == "archive":
            continue
        anchor = saved.get("place_after", {}).get(slug)
        if role == "opener":
            if anchor is not None:
                raise ValueError(f"{slug}: a new opener always starts the sequence")
            index = 0
        else:
            # Insert after a complete group. Record the actual neighbour once.
            minimum = 10 if role == "deep" else 1
            target = 14 if role == "deep" else 6
            gaps = []
            index = 0
            for group in units(order):
                index += len(group)
                gaps.append(index)
            if anchor is not None:
                if anchor not in order or order.index(anchor)+1 not in gaps:
                    raise ValueError(f"{slug}: unavailable or protected placement after {anchor}")
                index = order.index(anchor)+1
                if index < minimum:
                    raise ValueError(f"{slug}: place Deep work after the first ten stops")
            else:
                index = next((i for i in gaps if i >= target), len(order))
                anchor = order[index-1] if index else None
        insertions[slug] = anchor
        order.insert(index, slug)

    # Only withdrawing or reclassifying the lead can require a replacement.
    lead = next((s for s in order if entries[s].get("category") == "opener"), None)
    if lead is None:
        raise ValueError("Choose an opener in the editorial sequence")
    if order[0] != lead:
        order.remove(lead)
        order.insert(0, lead)
    if len(order) != len(active) or set(order) != active:
        raise ValueError("A viewer entry was lost or repeated")
    list(units(order))
    return order


def review_status(record):
    count = len(record["published"])
    if record.get("reviewed"):
        return "Archive indicator review completed."
    if count >= REVIEW_AFTER:
        return (f"REVIEW DUE after {count} publications. Revisit the Archive indication "
                "with Ajin (VIEWER.md, option C). No automatic UI change.")
    return f"Archive indicator review (C): {count}/{REVIEW_AFTER} new publications."
