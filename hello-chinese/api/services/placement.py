"""Spring Placement Days 2027. Only whitelisted, active fields reach staff."""
import os
import re
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

EASTERN = ZoneInfo("America/New_York")
SCHEDULE = {
    "2027-01-10": ("09:00", "10:00", "11:00"),
    "2027-01-17": ("09:00", "10:00"),
}
SLOT_LABELS = {
    "09:00": "9:00–10:00 AM", "10:00": "10:00–11:00 AM", "11:00": "11:00 AM–12:00 PM",
}
YEARS_LABELS = {"<1": "Less than 1 year", "1-2": "1–2 years", "3-4": "3–4 years", "5+": "5+ years"}
GRADES = ("Pre-K", "Kindergarten", "Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Grade 6+")
PROGRAMS = ("Step-In", "Step-Up", "Step-Beyond")
LOCAL_PART = re.compile(r"[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+")
DOMAIN_LABEL = re.compile(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?")


class PlacementClosed(ValueError):
    pass


def _text(data, key, limit=100):
    value = data.get(key)
    if not isinstance(value, str) or not value.strip() or len(value) > limit:
        raise ValueError(f"Invalid {key}.")
    # Accept full-width and nonbreaking spaces in names pasted from school records.
    value = value.replace("\u3000", " ").replace("\xa0", " ")
    if not value.isprintable():
        raise ValueError(f"Invalid {key}.")
    return value.strip()


def _choice(data, key, allowed):
    value = data.get(key)
    if not isinstance(value, str) or value not in allowed:
        raise ValueError(f"Invalid {key}.")
    return value


def _boolean(data, key):
    value = data.get(key)
    if type(value) is not bool:
        raise ValueError(f"Invalid {key}.")
    return value


def normalize_placement(data, now=None):
    if not isinstance(data, dict):
        raise ValueError("Invalid request.")

    date = _choice(data, "date", SCHEDULE)
    slot = _choice(data, "slot", SCHEDULE[date])
    now = now or datetime.now(timezone.utc)
    start = datetime.fromisoformat(f"{date}T{slot}").replace(tzinfo=EASTERN)
    if os.getenv("PLACEMENT_ENABLED", "true").strip().lower() in ("false", "0", "off", "no") or now >= start:
        raise PlacementClosed("This placement session is closed.")

    email = _text(data, "email", 254)
    local, _, domain = email.partition("@")
    if (not LOCAL_PART.fullmatch(local) or local.startswith(".") or local.endswith(".")
            or ".." in local or "." not in domain
            or not all(DOMAIN_LABEL.fullmatch(part) for part in domain.split("."))):
        raise ValueError("Invalid email.")
    age = data.get("age")
    if type(age) not in (int, float) or not 2 <= age <= 13:
        raise ValueError("Invalid age.")

    record = {
        "date": date, "slot": slot, "submittedAt": now.astimezone(timezone.utc).isoformat(),
        "language": _choice(data, "language", ("en", "zh")),
        "parentName": _text(data, "parentName"), "email": email,
        "childName": _text(data, "childName"), "age": age,
        "familyType": _choice(data, "familyType", ("new", "returning")),
        "math": _boolean(data, "math"),
    }
    if record["familyType"] == "new":
        record["school"] = _text(data, "school")
        record["grade"] = _choice(data, "grade", GRADES)
        record["studiedChinese"] = _boolean(data, "studiedChinese")
        if record["studiedChinese"]:
            record["chineseYears"] = _choice(data, "chineseYears", YEARS_LABELS)
    else:
        record["program"] = _choice(data, "program", PROGRAMS)
    if record["math"]:
        record["mathGrade"] = _choice(data, "mathGrade", GRADES)
    return record
