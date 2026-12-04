"""Extract canonical card seed data from the legacy Django deckbuilder.

The legacy source of truth is the Python card classes under
``conquestdb/conquestdb/cardscode`` (``CardClasses.py`` + ``Inits/*.py``).
This script imports them read-only (no bytecode is written into the legacy
tree) and produces:

    web/data/seed/cycles.json
    web/data/seed/packs.json
    web/data/seed/cards.json
    web/data/seed/planets.json
    web/data/seed/errata.json
    web/data/seed/tts.json
    web/data/seed/slug-report.md
    web/data/rules/{faq,clarifications}/<slug>/<n>.md   (unless --skip-rules)
    web/data/images/{cards,planets,backs}/...           (unless --skip-images)
    web/data/banlist.md                                 (only if it does not exist yet)

Re-running is safe: UUIDs already present in the existing JSON files are kept
(matched by slug), so ids are stable across runs. New records get a fresh
UUIDv7 (``uuid.uuid7()`` needs Python >= 3.14).

Run it inside Docker from the repository root:

    docker run --rm -v "$PWD":/repo -w /repo python:3.14-slim \
        python -I -B web/scripts/legacy/extract_cards.py

Options:
    --skip-images   do not copy card/planet/back images
    --skip-rules    do not copy FAQ / clarification markdown (use this once
                    web/data/rules has been edited by hand)
    --check         validate only; write nothing, exit 1 on problems

Nothing under conquestdb/ is modified.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
import unicodedata
import uuid
from collections import Counter, defaultdict
from pathlib import Path

sys.dont_write_bytecode = True

REPO = Path(__file__).resolve().parents[3]
LEGACY = REPO / "conquestdb"
CARDSCODE_PARENT = LEGACY / "conquestdb"
IMAGES_SRC = LEGACY / "staticfiles" / "images" / "CardImages"
RULES_SRC = LEGACY / "rules"
TTS_SRC = LEGACY / "api" / "imagelinkslookup" / "all"

WEB_DATA = REPO / "web" / "data"
SEED = WEB_DATA / "seed"
RULES_OUT = WEB_DATA / "rules"
IMAGES_OUT = WEB_DATA / "images"
BANLIST_OUT = WEB_DATA / "banlist.md"

sys.path.insert(0, str(CARDSCODE_PARENT))
from cardscode import Initfunctions  # noqa: E402

# --------------------------------------------------------------------------- #
# Static legacy data
# --------------------------------------------------------------------------- #

# conquestdb/cards/views.py sorter_cycles()
CYCLE_ORDER = [
    "Core Set", "Warlord Cycle", "The Great Devourer", "Planetfall Cycle",
    "Legions of Death", "Death World Cycle", "Navida Prime Cycle",
    "Defenders of the Faith", "Confrontation Cycle", "Chronicles of Heroes",
    "Bloodied Path Cycle",
]

# Cycles published by Fantasy Flight Games (shared/rules/formats.ts FFG_CYCLES); every other
# cycle comes from the Apoka community project (conquestdb/templates/play_formats.html).
FFG_CYCLE_NAMES = {
    "Core Set", "Warlord Cycle", "The Great Devourer", "Planetfall Cycle",
    "Legions of Death", "Death World Cycle",
}

# conquestdb/cards/views.py sorter_warpacks(); "Last Stand" is missing there
# and is appended at the end (it is the 4th Bloodied Path pack in SetData.py).
PACK_ORDER = [
    "Core Set",
    "The Howl of Blackmane", "The Scourge", "Gift of the Ethereals",
    "Zogwort's Curse", "The Threat Beyond", "Descendants of Isha",
    "The Great Devourer",
    "Decree of Ruin", "Boundless Hate", "Deadly Salvage",
    "What Lurks Below", "Wrath of the Crusaders", "The Final Gambit",
    "Legions of Death",
    "Jungles of Nectavus", "Unforgiven", "Slash and Burn",
    "Searching for Truth", "Against the Great Enemy", "The Warp Unleashed",
    "Enemy Territory", "Promise of War", "Aligned Stars",
    "Overrun", "Breaching the Veil",
    "Defenders of the Faith",
    "By Imperial Decree", "A Mask Falls Off", "The Laughing God",
    "Chronicles of Heroes",
    "The Shadow in the Warp", "Herald of the Plague God", "For the Enclaves",
    "Last Stand",
]

# conquestdb/cards/views.py:67-70 and conquestdb/api/views.py:31
BANNED_CARDS = [
    "Bonesinger Choir", "Squiggoth Brute", "Corrupted Teleportarium", "Gun Drones", "Archon's Palace",
    "Land Speeder Vengeance", "Sowing Chaos", "Smasha Gun Battery", "The Prince's Might",
    "Purveyor of Hubris", "Doom", "Exterminatus", "Mind Shackle Scarab",
    "Crypt of Saint Camila", "Warpstorm",
]

FACTIONS = {
    "Space Marines": "space-marines", "Astra Militarum": "astra-militarum", "Orks": "orks",
    "Chaos": "chaos", "Dark Eldar": "dark-eldar", "Eldar": "eldar", "Tau": "tau",
    "Tyranids": "tyranids", "Necrons": "necrons", "Neutral": "neutral",
}

# Non-ASCII characters that NFKD + combining-mark stripping cannot turn into
# ASCII. Anything else non-ASCII makes the script fail loudly.
SYMBOL_WORDS = {"Ω": "omega", "ω": "omega"}  # Ω (also U+2126 via NFKD), ω
APOSTROPHES = "'’‘ʼ`"

# Data errors in the legacy code, corrected in the output only.
# (match on legacy name) -> (field, legacy value, fixed value, reason)
CARD_FIXES = [
    ("idden Base", "name", "idden Base", "'idden Base",
     "Leading apostrophe lost in OrksCardsInit.py; printed name is “'idden Base”."),
    ("Rok Bombardment", "loyalty", "Orks", "Loyal",
     "Loyalty field holds the faction name. The card image (Rok_Bombardment.jpg) shows the "
     "loyal icon, identical to Battle Cry (Loyal) and absent on Snotling Attack (Common)."),
    ("Bloodied Reavers", "text",
     "No Wargear AttachmentsThis unit gets +2 ATK while it is at a planet with a warlord.",
     "No Wargear Attachments\nThis unit gets +2 ATK while it is at a planet with a warlord.",
     "Line break between the keyword and the ability lost in DarkEldarCardsInit.py."),
]


# --------------------------------------------------------------------------- #
# Helpers
# --------------------------------------------------------------------------- #

def slugify(name: str) -> str:
    s = unicodedata.normalize("NFKD", name)
    s = "".join(ch for ch in s if not unicodedata.combining(ch))
    for sym, word in SYMBOL_WORDS.items():
        s = s.replace(sym, f" {word} ")
    for ch in APOSTROPHES:
        s = s.replace(ch, "")
    bad = sorted({ch for ch in s if ord(ch) > 127})
    if bad:
        raise SystemExit(f"slugify: unmapped non-ASCII {bad!r} in {name!r}; add to SYMBOL_WORDS")
    s = s.lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def slug_special_reasons(name: str) -> list[str]:
    reasons = []
    nfkd = unicodedata.normalize("NFKD", name)
    if any(unicodedata.combining(ch) for ch in nfkd):
        stripped = sorted({ch for ch in name if any(unicodedata.combining(c)
                                                     for c in unicodedata.normalize("NFKD", ch))})
        reasons.append("diacritics stripped (" + ", ".join(f"{c}→"
                       + unicodedata.normalize("NFKD", c)[0] for c in stripped) + ")")
    syms = sorted({ch for ch in nfkd if ch in SYMBOL_WORDS})
    if syms:
        reasons.append("symbol mapped (" + ", ".join(f"{c}→{SYMBOL_WORDS[c]}" for c in syms) + ")")
    if any(ch in APOSTROPHES for ch in name):
        reasons.append("apostrophe removed")
    other = sorted({ch for ch in name if not ch.isalnum() and ch not in " -" and ch not in APOSTROPHES
                    and ord(ch) < 128})
    if other:
        reasons.append("punctuation collapsed (" + " ".join(other) + ")")
    return reasons


def nfc(s):
    return unicodedata.normalize("NFC", s) if isinstance(s, str) else s


def none_if(value, *sentinels):
    return None if value in sentinels else value


def split_traits(traits: str) -> list[str]:
    return [t.strip() for t in re.split(r"\.", traits or "") if t.strip()]


def text_or_none(s: str):
    s = nfc(s)
    return s if s else None


def load_json(path: Path):
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return None


def dump_json(path: Path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def existing_ids(path: Path, key="slug") -> dict:
    data = load_json(path) or []
    return {rec[key]: rec["id"] for rec in data if "id" in rec}


def new_id(prev: dict, key: str) -> str:
    return prev.get(key) or str(uuid.uuid7())


# --------------------------------------------------------------------------- #
# Build
# --------------------------------------------------------------------------- #

KEYWORD_FLAGS = [  # (attribute, keyword id, numeric?)
    ("limited", "limited", False),
    ("preparation", "preparation", False),
    ("ambush", "ambush", False),
    ("armorbane", "armorbane", False),
    ("brutal", "brutal", False),
    ("no_attachments", "no-attachments", False),
    ("mobile", "mobile", False),
    ("ranged", "ranged", False),
    ("flying", "flying", False),
    ("lumbering", "lumbering", False),
    ("has_hive_mind", "hive-mind", False),
    ("unstoppable", "unstoppable", False),
    ("bloodthirst", "bloodthirst", False),
    ("goes_fasta", "goes-fasta", False),
    ("sweep", "sweep", True),
    ("retaliate", "retaliate", True),
    ("area_effect", "area-effect", True),
]


def keywords_of(c) -> list[dict]:
    out = []
    for attr, kw, numeric in KEYWORD_FLAGS:
        if not hasattr(c, attr):
            continue
        v = getattr(c, attr)
        if numeric:
            if v:
                out.append({"keyword": kw, "value": int(v)})
        elif v:
            out.append({"keyword": kw, "value": None})
    if getattr(c, "deepstrike", -1) is not None and c.deepstrike > -1:
        out.append({"keyword": "deep-strike", "value": int(c.deepstrike)})
    if hasattr(c, "wargear_attachments_permitted") and not c.wargear_attachments_permitted:
        out.append({"keyword": "no-wargear-attachments", "value": None})
    return sorted(out, key=lambda k: k["keyword"])


def attachment_restrictions(c) -> dict:
    unit_types = [t.strip(" .").lower() for t in c.type_of_units_allowed_for_attachment.split("/") if t.strip(" .")]
    req = [t.strip() for t in re.split(r"[/.]", c.required_traits or "") if t.strip()]
    forb = [] if c.forbidden_traits == "NO FORBIDDEN TRAITS" else \
        [t.strip() for t in re.split(r"[/.]", c.forbidden_traits) if t.strip()]
    icons = [n for n, flag in (("material", c.red_required), ("technology", c.blue_required),
                               ("strongpoint", c.green_required)) if flag]
    return {
        "target": "planet" if c.planet_attachment else "unit",
        "unitTypes": [] if c.planet_attachment else sorted(unit_types),
        "requiredTraitsAnyOf": req,
        "forbiddenTraits": forb,
        "mustBeUnique": bool(c.unit_must_be_unique),
        "mustMatchFaction": bool(c.unit_must_match_faction),
        "mustBeOwnUnit": bool(c.must_be_own_unit),
        "mustBeEnemyUnit": bool(c.must_be_enemy_unit),
        "limitOnePerUnit": bool(c.limit_one_per_unit),
        "requiredPlanetIcons": icons,
        "modifiers": {"attack": int(c.extra_attack), "health": int(c.extra_health),
                      "command": int(c.extra_command)},
    }


SQUAD_RE = re.compile(r"^\s*(\d+)\s*x\s+(.+?)\s*$")


def build_card(c, slug_by_name, problems) -> dict:
    ctype = c.card_type.lower()
    is_unit = ctype in ("warlord", "army", "synapse", "token")
    card = {
        "id": None,
        "slug": slugify(c.name),
        "name": nfc(c.name),
        "faction": FACTIONS[c.faction],
        "loyalty": c.loyalty.lower(),
        "type": ctype,
        "isPledge": "Pledge" in split_traits(c.traits),
        "cost": none_if(c.cost, -1),
        "command": none_if(c.command, -1) if is_unit else None,
        "attack": none_if(c.attack, -1) if is_unit else None,
        "health": none_if(c.health, -1) if is_unit else None,
        "shields": c.shields if ctype in ("event", "attachment") else None,
        "unique": bool(c.unique),
        "text": text_or_none(c.text),
        "traits": split_traits(c.traits),
        "keywords": keywords_of(c),
        "pack": slugify(c.war_pack),
        "quantityInPack": int(c.quantity),
        "deckLimit": None,  # filled in later
        "legacyCode": c.image_name,
        "imageFile": None,  # filled in later
    }
    if ctype == "warlord":
        squad = []
        for entry in c.signature_squad:
            m = SQUAD_RE.match(entry)
            member = slug_by_name.get(m.group(2)) if m else None
            if not member:
                problems.append(f"Unresolved signature squad entry {entry!r} on {c.name}")
                continue
            squad.append({"slug": member, "quantity": int(m.group(1))})
        card["warlord"] = {
            "bloodiedAttack": c.bloodied_attack,
            "bloodiedHealth": c.bloodied_health,
            "bloodiedText": text_or_none(c.bloodied_text),
            "startingCards": c.starting_cards,
            "startingResources": c.starting_resources,
            "signatureSquad": squad,
            "bloodiedImageFile": None,
        }
    if ctype == "attachment":
        card["attachment"] = attachment_restrictions(c)
    return card


def compute_deck_limit(card, squad_qty) -> int:
    """Mirror of the legacy `useful_quantities` (cards/views.py save_as_csv),
    but matching signature squad members by exact name instead of substring."""
    if card["type"] in ("warlord", "synapse"):
        return 1
    if card["type"] == "token":
        return 10
    if card["isPledge"]:
        return 1
    if card["loyalty"] == "signature":
        return squad_qty.get(card["slug"], 3)
    return 3


def build_planet(p) -> dict:
    return {
        "id": None,
        "slug": slugify(p.name),
        "name": nfc(p.name),
        "sector": p.sector,
        "icons": {"material": bool(p.red), "technology": bool(p.blue), "strongpoint": bool(p.green)},
        "resources": int(p.resources),
        "cards": int(p.cards),
        "text": text_or_none(p.text),
        "commitText": text_or_none(p.commit_text),
        "cycle": None,
        "pack": None,
        "legacyCode": p.image_name,
        "imageFile": None,
    }


# --------------------------------------------------------------------------- #
# Main
# --------------------------------------------------------------------------- #

def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--skip-images", action="store_true")
    ap.add_argument("--skip-rules", action="store_true")
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args(argv)
    write = not args.check

    problems: list[str] = []       # hard validation failures
    notes: list[str] = []          # informational
    fixes_applied: list[str] = []

    legacy_cards = Initfunctions.init_player_cards()
    legacy_planets = Initfunctions.init_planet_cards()
    legacy_errata = Initfunctions.init_apoka_errata_cards()

    # ---- data fixes (output only) ----
    for c in legacy_cards:
        for match, field, old, new, reason in CARD_FIXES:
            if c.name == match and getattr(c, field) == old:
                setattr(c, field, new)
                shown = lambda v: str(v).replace("\n", "\\n")  # noqa: E731
                fixes_applied.append(
                    f"**{match}** — `{field}`: `{shown(old)}` → `{shown(new)}`. {reason}"
                )
    for p in legacy_planets:
        if p.cycle == "Confrontation":
            p.cycle = "Confrontation Cycle"
            p.war_pack = ""
    if any(p.sector in ("Gardis", "Veros") for p in legacy_planets):
        fixes_applied.append(
            "**Planets in sectors Gardis and Veros** (20) — cycle `Confrontation` → "
            "`Confrontation Cycle` (matches the card cycle name). The legacy data also copied the cycle "
            "name into the war-pack field; the real pack is unknown, so `pack` is `null` and `cycle` is "
            "`confrontation-cycle`.")
    unicode_fixed = [c.name for c in legacy_cards + legacy_planets if nfc(c.name) != c.name]
    for n in unicode_fixed:
        fixes_applied.append(
            f"**{n}** — name NFC-normalised (U+2126 OHM SIGN → U+03A9 GREEK CAPITAL OMEGA, "
            "canonically equivalent).")

    # ---- slugs / collisions ----
    slug_owners: dict[str, list[str]] = defaultdict(list)
    for c in legacy_cards:
        slug_owners[slugify(c.name)].append(f"{c.name} (card, {c.card_type})")
    for p in legacy_planets:
        slug_owners[slugify(p.name)].append(f"{p.name} (planet)")
    collisions = {s: o for s, o in slug_owners.items() if len(o) > 1}
    for s, owners in collisions.items():
        problems.append(f"Slug collision `{s}`: " + "; ".join(owners))
    slug_by_name = {c.name: slugify(c.name) for c in legacy_cards}

    # ---- cycles / packs ----
    pack_cycle = {}
    for c in legacy_cards:
        pack_cycle.setdefault(c.war_pack, c.cycle)
    for name in PACK_ORDER:
        if name not in pack_cycle:
            problems.append(f"Pack {name!r} in release order has no cards")
    for name in pack_cycle:
        if name not in PACK_ORDER:
            problems.append(f"Pack {name!r} missing from release order")
    cycles = [{"slug": slugify(n), "name": n, "releaseOrder": i + 1,
               "source": None if n in FFG_CYCLE_NAMES else "Apoka"}
              for i, n in enumerate(CYCLE_ORDER)]
    for cyc in set(pack_cycle.values()):
        if cyc not in CYCLE_ORDER:
            problems.append(f"Cycle {cyc!r} missing from cycle order")
    packs = [{"slug": slugify(n), "name": n, "cycle": slugify(pack_cycle[n]), "releaseOrder": i + 1}
             for i, n in enumerate(PACK_ORDER) if n in pack_cycle]

    # ---- cards ----
    card_ids = existing_ids(SEED / "cards.json")
    cards = [build_card(c, slug_by_name, problems) for c in legacy_cards]
    squad_qty = {}
    for card in cards:
        if card["type"] == "warlord":
            for m in card["warlord"]["signatureSquad"]:
                squad_qty[m["slug"]] = m["quantity"]
    for card in cards:
        card["deckLimit"] = compute_deck_limit(card, squad_qty)
        card["id"] = new_id(card_ids, card["slug"])

    # ---- planets ----
    planet_ids = existing_ids(SEED / "planets.json")
    planets = []
    for p in legacy_planets:
        rec = build_planet(p)
        rec["cycle"] = slugify(p.cycle)
        rec["pack"] = slugify(p.war_pack) if p.war_pack else None
        if rec["pack"] and rec["pack"] not in {pk["slug"] for pk in packs}:
            problems.append(f"Planet {p.name}: unknown pack {rec['pack']}")
        rec["id"] = new_id(planet_ids, rec["slug"])
        planets.append(rec)

    # ---- errata ----
    card_by_slug = {c["slug"]: c for c in cards}
    errata_ids = existing_ids(SEED / "errata.json", key="card")
    errata = []
    compare_keys = ["name", "faction", "loyalty", "type", "isPledge", "cost", "command", "attack", "health",
                    "shields", "unique", "text", "traits", "keywords", "attachment", "warlord"]
    # `pack` on an errata record is where the errata was published, not a change to the card;
    # `quantityInPack` is not computed for errata in the legacy code, so it is not compared.
    for e in legacy_errata:
        rec = build_card(e, slug_by_name, problems)
        base = card_by_slug.get(rec["slug"])
        if not base:
            problems.append(f"Errata {e.name!r} has no base card")
            continue
        changes = {k: rec.get(k) for k in compare_keys if rec.get(k) != base.get(k)}
        errata.append({"id": new_id(errata_ids, rec["slug"]), "card": rec["slug"], "source": "apoka",
                       "publishedIn": rec["pack"], "changes": changes, "imageFile": None, "legacyCode": e.image_name + "_apoka"})

    # ---- images ----
    files = {unicodedata.normalize("NFC", f.stem): f for f in IMAGES_SRC.glob("*.jpg")}
    used = set()
    missing_images = []
    copies = []  # (src, dest)

    def take(stem, dest_rel):
        src = files.get(unicodedata.normalize("NFC", stem))
        if src is None:
            return None
        used.add(src.name)
        copies.append((src, IMAGES_OUT / dest_rel))
        return f"images/{dest_rel}"

    for card in cards:
        card["imageFile"] = take(card["legacyCode"], f"cards/{card['slug']}.jpg")
        if card["imageFile"] is None:
            missing_images.append(f"{card['name']} (card front, expected `{card['legacyCode']}.jpg`)")
        if card["type"] == "warlord":
            card["warlord"]["bloodiedImageFile"] = take(card["legacyCode"] + "_bloodied",
                                                        f"cards/{card['slug']}.bloodied.jpg")
            if card["warlord"]["bloodiedImageFile"] is None:
                missing_images.append(f"{card['name']} (bloodied)")
    for rec in errata:
        rec["imageFile"] = take(rec["legacyCode"], f"cards/{rec['card']}.errata-apoka.jpg")
        if rec["imageFile"] is None:
            missing_images.append(f"{rec['card']} (apoka errata)")
    for rec in planets:
        rec["imageFile"] = take(rec["legacyCode"], f"planets/{rec['slug']}.jpg")
        if rec["imageFile"] is None:
            missing_images.append(f"{rec['name']} (planet)")
    backs = []
    for stem, f in sorted(files.items()):
        if "cardback" in stem.lower():
            back_slug = slugify(re.sub(r"(?<=[a-z])(?=[A-Z0-9])", " ", stem))
            used.add(f.name)
            copies.append((f, IMAGES_OUT / "backs" / f"{back_slug}.jpg"))
            backs.append((f.name, f"images/backs/{back_slug}.jpg"))
    stray_images = sorted(f.name for f in files.values() if f.name not in used)

    # ---- legacy code -> slug (for rules) ----
    code_to_slug = {c["legacyCode"]: c["slug"] for c in cards}
    code_to_slug.update({p["legacyCode"]: p["slug"] for p in planets})
    code_to_slug_ci = {k.lower(): v for k, v in code_to_slug.items()}

    def resolve_code(code):
        return code_to_slug.get(code) or code_to_slug_ci.get(code.lower())

    rules_out = []  # (dest path, content)
    unresolved_rules = []
    for kind in ("faq", "clarifications"):
        for d in sorted(p for p in (RULES_SRC / kind).iterdir() if p.is_dir()):
            slug = resolve_code(d.name)
            if not slug:
                unresolved_rules.append(f"{kind}/{d.name}/ (folder does not match any card or planet)")
                continue
            for f in sorted(d.iterdir()):
                if not f.is_file():
                    continue
                raw = f.read_text(encoding="utf-8")
                head, sep, body = raw.replace("\r\n", "\n").partition("\n---\n")
                if sep:
                    lines = []
                    for line in head.split("\n"):
                        key, colon, value = line.partition(":")
                        if colon and key.strip().lower() == "related":
                            codes = [x.strip() for x in value.split(",") if x.strip()]
                            new = []
                            for code in codes:
                                s = resolve_code(code)
                                if s:
                                    new.append(s)
                                else:
                                    unresolved_rules.append(f"{kind}/{d.name}/{f.name}: related `{code}`")
                                    new.append(code)
                            line = "related: " + ", ".join(new) if new else "related:"
                        lines.append(line)
                    raw = "\n".join(lines) + sep + body
                rules_out.append((RULES_OUT / kind / slug / f.name, raw))

    # ---- TTS ----
    tts_fields = ["front", "back", "card_id", "deck_id", "width", "height", "hidden", "unique", "desc"]
    tts_raw = {k: json.loads((TTS_SRC / f"{k}.json").read_text(encoding="utf-8")) for k in tts_fields}
    tts = {}
    unmatched_tts = []
    camel = {"card_id": "cardId", "deck_id": "deckId"}
    for key in sorted(tts_raw["front"]):
        is_errata = key.endswith(" (Errata)")
        base_name = key[: -len(" (Errata)")] if is_errata else key
        slug = slugify(base_name)
        if slug not in card_by_slug:
            unmatched_tts.append(key)
            continue
        rec = {camel.get(f, f): tts_raw[f].get(key) for f in tts_fields}
        entry = tts.setdefault(slug, {})
        if is_errata:
            entry["errataApoka"] = rec
        else:
            entry.update(rec)
    tts = {k: tts[k] for k in sorted(tts)}
    cards_without_tts = sorted(c["slug"] for c in cards if c["slug"] not in tts or "front" not in tts[c["slug"]])

    # ---- ban list ----
    lower_name_to_slug = {c["name"].lower(): c["slug"] for c in cards}
    banned = []
    for n in BANNED_CARDS:
        s = lower_name_to_slug.get(n.lower())
        if not s:
            problems.append(f"Banned card {n!r} does not resolve")
        banned.append((n, s))

    # ---- legacy CSV deckLimit comparison (informational) ----
    import csv
    csv_qty = {}
    with open(LEGACY / "conquestdb_card_data.csv", encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            csv_qty[slugify(row["name"])] = int(row["useful_quantities"])
    deck_limit_diffs = [(c["name"], csv_qty.get(c["slug"]), c["deckLimit"]) for c in cards
                        if c["slug"] in csv_qty and csv_qty[c["slug"]] != c["deckLimit"]]

    # ---- validation ----
    for card in cards:
        if card["type"] == "warlord":
            for m in card["warlord"]["signatureSquad"]:
                if m["slug"] not in card_by_slug:
                    problems.append(f"{card['name']}: squad member {m['slug']} unknown")
        if card["pack"] not in {p["slug"] for p in packs}:
            problems.append(f"{card['name']}: unknown pack {card['pack']}")
    pledge_types = Counter(c["type"] for c in cards if c["isPledge"])
    if set(pledge_types) - {"support"}:
        notes.append(f"Pledge cards of non-support type: {dict(pledge_types)}")

    sort = lambda xs, k="slug": sorted(xs, key=lambda r: r[k])  # noqa: E731
    cards, planets, cycles, packs = sort(cards), sort(planets), sort(cycles), sort(packs)
    errata = sort(errata, "card")

    # ---- report ----
    special = []
    for name in sorted({nfc(c.name) for c in legacy_cards} | {nfc(p.name) for p in legacy_planets},
                       key=slugify):
        reasons = slug_special_reasons(name)
        if reasons:
            special.append((name, slugify(name), reasons))
    non_ascii = sorted({ch for c in legacy_cards + legacy_planets for ch in nfc(c.name) if ord(ch) > 127})

    R = []
    R.append("# Card seed extraction report\n")
    R.append("Generated by `web/scripts/legacy/extract_cards.py` from the legacy Python card classes.\n")
    R.append("## Counts\n")
    type_counts = Counter(c["type"] for c in cards)
    R.append(f"- Player cards (incl. tokens): **{len(cards)}** "
             f"({', '.join(f'{t} {n}' for t, n in sorted(type_counts.items()))})")
    R.append(f"- Pledge cards (`isPledge`): {sum(c['isPledge'] for c in cards)}")
    R.append(f"- Planets: **{len(planets)}**")
    R.append(f"- Apoka errata: **{len(errata)}**")
    R.append(f"- Cycles: {len(cycles)}; packs: {len(packs)}")
    R.append(f"- Slug namespace (cards + planets): {len(slug_owners)} distinct slugs for "
             f"{len(legacy_cards) + len(legacy_planets)} records")
    R.append(f"- TTS entries: {len(tts)} cards ({sum('errataApoka' in v for v in tts.values())} with an "
             f"Apoka errata variant)")
    R.append(f"- FAQ / clarification files: {sum(1 for p, _ in rules_out if '/faq/' in p.as_posix())} / "
             f"{sum(1 for p, _ in rules_out if '/clarifications/' in p.as_posix())}")
    R.append(f"- Images copied: {len(copies)}\n")

    R.append("## Slug collisions\n")
    if collisions:
        for s, owners in sorted(collisions.items()):
            R.append(f"- `{s}`: " + "; ".join(owners) + " — proposed resolution: suffix the planet or "
                     "token with its type (e.g. `-planet`); **not applied**.")
    else:
        R.append("None. Every player card, token and planet has a unique slug.")
    R.append("")

    R.append("## Non-ASCII characters in names\n")
    for ch in non_ascii:
        R.append(f"- `{ch}` U+{ord(ch):04X} {unicodedata.name(ch, '?')} → "
                 f"`{SYMBOL_WORDS.get(unicodedata.normalize('NFKD', ch)[0], unicodedata.normalize('NFKD', ch)[0])}`")
    R.append("")

    R.append("## Names whose slug needed special handling\n")
    R.append("Plain names (letters, digits, spaces, hyphens only) are omitted.\n")
    R.append("| Name | Slug | Handling |")
    R.append("| --- | --- | --- |")
    for name, s, reasons in special:
        R.append(f"| {name.replace('|', '\\|')} | `{s}` | {'; '.join(reasons)} |")
    R.append("")

    R.append("## Data fixes applied (output only; legacy code untouched)\n")
    for f in fixes_applied:
        R.append(f"- {f}")
    R.append("")

    R.append("## Deck limit vs legacy CSV `useful_quantities`\n")
    if deck_limit_diffs:
        R.append("The legacy CSV matched signature cards by substring, so some values were wrong. "
                 "`deckLimit` uses exact name matching:\n")
        for n, old, new in deck_limit_diffs:
            R.append(f"- {n}: CSV {old} → {new}")
    else:
        R.append("No differences.")
    R.append("")

    R.append("## Images\n")
    R.append("### Cards / planets without an image\n")
    R.extend([f"- {m}" for m in missing_images] or ["None."])
    R.append("\n### Images without a matching card (not copied)\n")
    R.extend([f"- `{s}`" for s in stray_images] or ["None."])
    R.append("\n### Card backs\n")
    R.extend([f"- `{a}` → `{b}`" for a, b in backs])
    R.append("")

    R.append("## Unresolved references\n")
    R.extend([f"- {u}" for u in unresolved_rules] or ["- Rules: none (every FAQ folder and `related:` code resolves)."])
    R.append(f"- TTS keys not matching a card: {', '.join(f'`{k}`' for k in unmatched_tts) or 'none'}")
    R.append(f"- Cards with no TTS entry: {', '.join(f'`{k}`' for k in cards_without_tts) or 'none'}")
    R.append("\nThe three stray images/TTS keys `First Dawn`, `Last Dawn` and `Virgin Dusk` are Apoka "
             "\u201cCycle\u201d event cards that are not in the legacy card classes. Together they ban exactly "
             "the 15 cards in the hard-coded ban list (First Dawn: Bonesinger Choir, Squiggoth Brute, "
             "Corrupted Teleportarium, Gun Drones, Archon's Palace, Land Speeder Vengeance; Last Dawn: "
             "Sowing Chaos, Smasha Gun Battery, The Prince's Might, Purveyor of Hubris; Virgin Dusk: Doom, "
             "Exterminatus, Mind Shackle Scarab, Crypt of Saint Camila, Warpstorm). `'idden_Base.jpg` and "
             "`Subject_Omega-X62113*.jpg` are byte-identical duplicates of the images used.")
    if problems:
        R.append("\n## Problems\n")
        R.extend(f"- {p}" for p in problems)
    if notes:
        R.append("\n## Notes\n")
        R.extend(f"- {n}" for n in notes)
    report = "\n".join(R) + "\n"

    # ---- banlist (only created once; hand-edited afterwards) ----
    banlist = [
        "---",
        "format: Standard",
        "updated: 2026-11-30",
        "source: conquestdb/cards/views.py (hard-coded banned_cards)",
        "---",
        "",
        "# Ban list",
        "",
        "Cards that may not be included in a deck. To edit, add or remove a bullet: one card per line,",
        "the card name followed by its slug in backticks (the slug is what the app reads; see",
        "`web/data/seed/cards.json`). Update `updated:` in the front matter when you change the list.",
        "",
        "Provenance: the Apoka \u201cCycle\u201d cards First Dawn, Last Dawn and Virgin Dusk, whose combined",
        "text bans exactly these 15 cards.",
        "",
    ] + [f"- {n} `{s}`" for n, s in sorted(banned, key=lambda x: x[1] or x[0])]

    if write:
        dump_json(SEED / "cycles.json", cycles)
        dump_json(SEED / "packs.json", packs)
        dump_json(SEED / "cards.json", cards)
        dump_json(SEED / "planets.json", planets)
        dump_json(SEED / "errata.json", errata)
        dump_json(SEED / "tts.json", tts)
        (SEED / "slug-report.md").write_text(report, encoding="utf-8")
        if not BANLIST_OUT.exists():
            BANLIST_OUT.write_text("\n".join(banlist) + "\n", encoding="utf-8")
        if not args.skip_rules:
            for dest, content in rules_out:
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_text(content, encoding="utf-8")
        if not args.skip_images:
            for src, dest in copies:
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(src, dest)

    print(f"cards={len(cards)} planets={len(planets)} errata={len(errata)} cycles={len(cycles)} "
          f"packs={len(packs)} tts={len(tts)} rules={len(rules_out)} images={len(copies)}")
    for p in problems:
        print("PROBLEM:", p, file=sys.stderr)
    for u in unresolved_rules:
        print("UNRESOLVED:", u, file=sys.stderr)
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
