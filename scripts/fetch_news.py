#!/usr/bin/env python3
"""Pick the day's three most talked-about IT and security stories, each from a different provider.

Reads public RSS/Atom feeds, then ranks the stories of the last day and a half
by two public popularity signals:

  * Hacker News: points and comments of the story's link, from the free
    Algolia search API (https://hn.algolia.com/api).
  * Coverage: how many of the other outlets reported the same story.

News sites don't publish view counts, so these signals stand in for "most read".
Writes data/news.json, which the home page reads. Uses only the Python standard
library, so the GitHub Action needs no pip install.

Run locally:  python scripts/fetch_news.py

With --once-a-day the script stops when today's stories are already there. The workflow
uses it for its scheduled runs: GitHub often starts them hours late, so there are several
starts every night and the first one after 02:00 UTC does the work.
"""

from __future__ import annotations

import json
import math
import re
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html import unescape
from pathlib import Path

FEEDS = [
    ("The Hacker News", "https://feeds.feedburner.com/TheHackersNews"),
    ("BleepingComputer", "https://www.bleepingcomputer.com/feed/"),
    ("Krebs on Security", "https://krebsonsecurity.com/feed/"),
    ("Ars Technica", "https://feeds.arstechnica.com/arstechnica/technology-lab"),
    ("The Register", "https://www.theregister.com/headlines.atom"),
    ("SecurityWeek", "https://www.securityweek.com/feed/"),
    ("SANS ISC", "https://isc.sans.edu/rssfeed_full.xml"),
    ("CISA Advisories", "https://www.cisa.gov/cybersecurity-advisories/all.xml"),
]

PICK = 3                # stories shown on the page, each from a different provider
WINDOW_HOURS = 36       # "today": stories published in the last day and a half
FALLBACK_HOURS = 96     # wider window when fewer than three providers have something new
PER_SOURCE = 25         # newest items considered from each feed
SUMMARY_CHARS = 240     # length of the short summary
DAY_STARTS = 2          # hour (UTC) from which a run counts for the new day
TIMEOUT = 20            # seconds per request
USER_AGENT = "GatewardOps-NewsBot/2.0 (+https://gatewardops.com)"
HN_SEARCH = "https://hn.algolia.com/api/v1/search?"

OUT = Path(__file__).resolve().parent.parent / "data" / "news.json"
ATOM = "{http://www.w3.org/2005/Atom}"
CONTENT = "{http://purl.org/rss/1.0/modules/content/}encoded"
DC_DATE = "{http://purl.org/dc/elements/1.1/}date"

STOP = set("""a an and are as at be been but by can could for from has have how in into is it its
new of on or over says say said that the their this to up was were what when who why will with
after amid about more than you your our not now via all out off just one two first may report reports""".split())


# ----- fetching and parsing -----

def get(url: str, accept: str = "*/*") -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": accept})
    with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
        return resp.read(5_000_000)  # 5 MB cap


def parse_date(text: str | None) -> datetime | None:
    if not text:
        return None
    text = text.strip()
    try:
        d = parsedate_to_datetime(text)  # RFC 822, used by RSS
    except (TypeError, ValueError):
        try:
            d = datetime.fromisoformat(text.replace("Z", "+00:00"))  # ISO 8601, used by Atom
        except ValueError:
            return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=timezone.utc)
    return d.astimezone(timezone.utc)


def clean(text: str | None) -> str:
    text = re.sub(r"<(script|style)\b.*?</\1>", " ", text or "", flags=re.S | re.I)
    text = unescape(re.sub(r"<[^>]+>", " ", text))
    return re.sub(r"\s+", " ", text).strip()


BOILERPLATE = [
    r"The post .*? appeared first on .*?\.?$",
    r"\s*(Continue reading|Read more|Read the full (article|story)).*$",
    r"\s*\[(…|\.\.\.)\]\s*$",
    r"^\s*(by|By) [A-Z][\w.'-]+( [A-Z][\w.'-]+){0,2}\s+(on|-|–)\s+",
]


def summarize(text: str, title: str) -> str:
    """First sentences of the feed's own description, cut at a sentence end where possible."""
    s = clean(text)
    for pat in BOILERPLATE:
        s = re.sub(pat, "", s, flags=re.I).strip()
    if s.lower().startswith(title.lower()):
        s = s[len(title):].lstrip(" .:-–—")
    if len(s) <= SUMMARY_CHARS:
        return s
    cut = s[:SUMMARY_CHARS]
    end = max(cut.rfind(". "), cut.rfind("? "), cut.rfind("! "))
    if end >= 100:
        return cut[:end + 1]
    return cut[:cut.rfind(" ")].rstrip(",;:-–— ") + "…"


def parse_feed(source: str, data: bytes) -> list[dict]:
    root = ET.fromstring(data)
    raw = []
    for it in root.iter("item"):  # RSS 2.0
        desc = it.findtext("description") or it.findtext(CONTENT) or ""
        raw.append((it.findtext("title"), it.findtext("link"), it.findtext("pubDate") or it.findtext(DC_DATE), desc))
    for it in root.iter(ATOM + "entry"):  # Atom
        link = None
        for l in it.findall(ATOM + "link"):
            if l.get("rel", "alternate") == "alternate":
                link = l.get("href")
                break
        desc = it.findtext(ATOM + "summary") or it.findtext(ATOM + "content") or ""
        raw.append((it.findtext(ATOM + "title"), link, it.findtext(ATOM + "published") or it.findtext(ATOM + "updated"), desc))
    out = []
    for title, link, date, desc in raw:
        title, link = clean(title), (link or "").strip()
        if not title or not link.startswith(("https://", "http://")):
            continue
        out.append({"title": title[:200], "link": link, "source": source,
                    "published": parse_date(date), "summary": summarize(desc, title)})
    return out


# ----- popularity -----

def words(title: str) -> set[str]:
    toks = re.findall(r"[a-z0-9][a-z0-9.\-]*[a-z0-9]|[a-z0-9]", title.lower())
    return {t for t in toks if t not in STOP and (len(t) > 2 or t.isdigit())}


def same_story(a: dict, b: dict) -> bool:
    """Two headlines about the same event share a CVE number or most of their key words."""
    cve_a = set(re.findall(r"cve-\d{4}-\d+", a["title"].lower()))
    if cve_a & set(re.findall(r"cve-\d{4}-\d+", b["title"].lower())):
        return True
    wa, wb = a["words"], b["words"]
    if not wa or not wb:
        return False
    shared = wa & wb
    return len(shared) >= 3 and len(shared) / min(len(wa), len(wb)) >= 0.5


def hacker_news(link: str) -> tuple[int, int]:
    """Points and comments of the best Hacker News submission of this exact link."""
    bare = re.sub(r"^https?://(www\.)?", "", link).split("?")[0].rstrip("/")
    q = urllib.parse.urlencode({"query": bare, "restrictSearchableAttributes": "url", "tags": "story", "hitsPerPage": 5})
    try:
        hits = json.loads(get(HN_SEARCH + q, "application/json")).get("hits", [])
    except Exception as exc:
        print(f"WARN Hacker News lookup failed for {link}: {exc}", file=sys.stderr)
        return 0, 0
    best = (0, 0)
    for h in hits:
        url = re.sub(r"^https?://(www\.)?", "", h.get("url") or "").split("?")[0].rstrip("/")
        if url == bare:
            best = max(best, (int(h.get("points") or 0), int(h.get("num_comments") or 0)))
    return best


def rank(items: list[dict], now: datetime) -> list[dict]:
    for it in items:
        it["words"] = words(it["title"])
    # Group headlines about the same event (simple single-link clustering).
    clusters: list[list[dict]] = []
    for it in items:
        for c in clusters:
            if any(same_story(it, other) for other in c):
                c.append(it)
                break
        else:
            clusters.append([it])

    ranked = []
    for c in clusters:
        for it in c:
            if "hn_points" in it:  # already asked for a shorter window
                continue
            it["hn_points"], it["hn_comments"] = hacker_news(it["link"])
        points = sum(i["hn_points"] for i in c)
        comments = sum(i["hn_comments"] for i in c)
        outlets = len({i["source"] for i in c})
        age_h = (now - max(i["published"] for i in c)).total_seconds() / 3600
        # Hacker News activity counts most; each extra outlet covering the story adds weight;
        # a small recency bonus breaks ties between quiet stories.
        score = math.log1p(points + 2 * comments) * 10 + (outlets - 1) * 12 + max(0.0, 6 - age_h / 6)
        best = sorted(c, key=lambda i: (i["hn_points"] + i["hn_comments"], min(len(i["summary"]), SUMMARY_CHARS), i["published"]), reverse=True)
        ranked.append({"score": score, "points": points, "comments": comments, "outlets": outlets, "all": best})
    ranked.sort(key=lambda x: x["score"], reverse=True)
    return ranked


def choose(ranked: list[dict]) -> list[dict]:
    """The highest-ranked stories, each from a different provider.

    A story that several providers reported can be shown with any of their articles, the best one
    if possible. A story is skipped only when none of its providers can be made free.
    """
    shown = {}  # provider -> (story, its article)

    def place(story, tried):
        for article in story["all"]:
            if article["source"] not in shown:
                shown[article["source"]] = (story, article)
                return True
        for article in story["all"]:  # all taken: can one of those stories move to another provider?
            provider = article["source"]
            if provider not in tried:
                tried.add(provider)
                if place(shown[provider][0], tried):
                    shown[provider] = (story, article)
                    return True
        return False

    for story in ranked:
        if len(shown) < PICK:
            place(story, set())
    return sorted(({**story, "lead": article} for story, article in shown.values()), key=lambda c: c["score"], reverse=True)


def select(items: list[dict], now: datetime) -> list[dict]:
    """Three stories from three providers: from the last day and a half if possible, otherwise from further back."""
    for hours in (WINDOW_HOURS, FALLBACK_HOURS, None):
        window = [e for e in items if hours is None or e["published"] >= now - timedelta(hours=hours)]
        if len({e["source"] for e in window}) >= PICK:
            chosen = choose(rank(window, now))
            if len(chosen) == PICK:
                return chosen
    return []


def done_today(now: datetime) -> bool:
    """True if data/news.json was already written in the current news day."""
    try:
        last = parse_date(json.loads(OUT.read_text(encoding="utf-8"))["updated"])
    except (OSError, ValueError, KeyError, TypeError):
        return False  # missing or damaged file: write a new one
    shift = timedelta(hours=DAY_STARTS)
    return last is not None and last <= now and (last - shift).date() == (now - shift).date()


def main() -> int:
    now = datetime.now(timezone.utc)
    if "--once-a-day" in sys.argv and done_today(now):
        print("Today's stories are already there. Nothing to do.")
        return 0
    collected, failures = [], 0
    for source, url in FEEDS:
        try:
            entries = parse_feed(source, get(url, "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.5"))
        except Exception as exc:  # one broken feed must not stop the others
            failures += 1
            print(f"WARN {source}: {exc}", file=sys.stderr)
            continue
        dated = sorted((e for e in entries if e["published"]), key=lambda e: e["published"], reverse=True)
        print(f"OK   {source}: {len(entries)} entries")
        collected.extend(dated[:PER_SOURCE])

    if failures == len(FEEDS):
        print("ERROR: every feed failed; keeping the previous news.json", file=sys.stderr)
        return 1

    seen, items = set(), []
    for e in collected:
        if e["link"] not in seen:
            seen.add(e["link"])
            items.append(e)

    chosen = select(items, now)
    if not chosen:
        print(f"ERROR: fewer than {PICK} providers have stories; keeping the previous news.json", file=sys.stderr)
        return 1

    picked = []
    for c in chosen:
        lead = c["lead"]
        others = [i["source"] for i in c["all"] if i["source"] != lead["source"]]
        picked.append({
            "title": lead["title"],
            "summary": lead["summary"],
            "link": lead["link"],
            "source": lead["source"],
            "published": lead["published"].strftime("%Y-%m-%dT%H:%M:%SZ"),
            "hn_points": c["points"],
            "hn_comments": c["comments"],
            "also": sorted(set(others)),
        })
        print(f"PICK {c['score']:6.1f}  {c['points']:4} pts {c['comments']:4} comments {c['outlets']} outlets  {lead['source']}: {lead['title']}")

    OUT.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps({"updated": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "items": picked}, indent=2, ensure_ascii=False) + "\n"
    OUT.write_bytes(text.encode("utf-8"))  # the same line ends on every system
    print(f"Wrote {len(picked)} stories to {OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
