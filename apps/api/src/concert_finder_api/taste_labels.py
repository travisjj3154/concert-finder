from __future__ import annotations

import json
from collections import Counter

from concert_finder_shared.models import Artist, EventArtist


def apply_friendly_mode_labels(
    taste_modes: dict,
    ordered_artist_ids: list[str],
    artist_map: dict[str, Artist],
) -> dict:
    """
    Replace raw mode ids like `mode_0` with artist-anchored labels.

    These labels stay understandable even when third-party genre metadata is
    sparse, because they are grounded in artists the user already knows.
    """

    def mode_order(item: tuple[str, dict]) -> tuple[int, int, str]:
        mode_id, mode = item
        return (
            0 if mode.get("is_dominant", False) else 1,
            -len(mode.get("artist_ids", [])),
            mode_id,
        )

    for _mode_id, mode in sorted(taste_modes.items(), key=mode_order):
        lead_artists = _lead_artist_names(
            ordered_artist_ids,
            mode.get("artist_ids", []),
            artist_map,
        )
        mode["label"] = " / ".join(lead_artists) if lead_artists else "Taste cluster"

    return taste_modes


def style_tags_for_event(
    bill: list[tuple[EventArtist, Artist]],
    fallback_label: str,
    fallback_artist: str,
) -> list[str]:
    """
    Derive user-facing tags for filtering.

    Prefer stored artist genres when available; otherwise fall back to the
    artists anchoring the taste cluster that drove the match.
    """
    genre_counts: Counter[str] = Counter()
    for _ea, artist in bill:
        for genre in _json_list(artist.genres):
            cleaned = genre.strip()
            if cleaned:
                genre_counts[cleaned] += 1

    if genre_counts:
        ranked = sorted(
            genre_counts.items(),
            key=lambda item: (-item[1], -len(item[0]), item[0].lower()),
        )
        return [name for name, _count in ranked[:6]]

    fallback_tags: list[str] = []
    normalized_label = fallback_label.split(" - ", 1)[1] if " - " in fallback_label else fallback_label
    fallback_tags.extend(part.strip() for part in normalized_label.split("/") if part.strip())

    if fallback_artist and fallback_artist not in fallback_tags:
        fallback_tags.insert(0, fallback_artist)

    deduped: list[str] = []
    for tag in fallback_tags:
        if tag not in deduped:
            deduped.append(tag)
    return deduped[:4]


def _lead_artist_names(
    ordered_artist_ids: list[str],
    mode_artist_ids: list[str],
    artist_map: dict[str, Artist],
    limit: int = 2,
) -> list[str]:
    members = set(mode_artist_ids)
    names: list[str] = []

    for artist_id in ordered_artist_ids:
        if artist_id not in members:
            continue
        artist = artist_map.get(artist_id)
        if not artist:
            continue
        if artist.name not in names:
            names.append(artist.name)
        if len(names) >= limit:
            return names

    for artist_id in mode_artist_ids:
        artist = artist_map.get(artist_id)
        if not artist:
            continue
        if artist.name not in names:
            names.append(artist.name)
        if len(names) >= limit:
            break

    return names


def _json_list(raw: str | None) -> list[str]:
    if not raw:
        return []
    try:
        value = json.loads(raw)
    except json.JSONDecodeError:
        return []
    return value if isinstance(value, list) else []
