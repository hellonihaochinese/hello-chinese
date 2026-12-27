"""Self-reported, unverified source information. This never grants a credit."""

SOURCES = {
    "family": "Hello Chinese family",
    "friend": "Another friend or relative",
    "school": "School or teacher",
    "search": "Online search",
    "social": "Other social media",
    "wechat": "WeChat",
    "event": "Community event",
    "other": "Other",
    "unknown": "Not sure",
}


def discovery_fields(payload):
    """Older trial forms can omit discovery entirely."""
    if "discovery" not in payload:
        return {}
    record = payload["discovery"]
    if not isinstance(record, dict) or not isinstance(record.get("source"), str):
        raise ValueError("Invalid source.")
    source = record["source"].strip()
    if source not in SOURCES:
        raise ValueError("Invalid source.")
    detail = {"family": "referrerName", "other": "other"}.get(source)
    expected = {"source", detail} if detail else {"source"}
    if record.keys() != expected:
        raise ValueError("Invalid source details.")
    clean = {"source": source}
    if detail:
        raw = record[detail]
        if not isinstance(raw, str):
            raise ValueError("Invalid source details.")
        value = raw.replace("\u3000", " ").replace("\xa0", " ").replace("\u202f", " ")
        if not value.isprintable() or not value.strip() or len(value.strip()) > 100:
            raise ValueError("Invalid source details.")
        clean[detail] = value.strip()
    return {"discovery": clean}
