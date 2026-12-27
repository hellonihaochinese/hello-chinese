"""Separate a dated Chinese class trial at The Yard from undated inquiries."""
import re
from datetime import date

from services.campus_age import month_age_label
from services.placement import DOMAIN_LABEL, GRADES, LOCAL_PART
from services.spring_registration import validate_trial_date


def consent_label(value):
    """Never infer permission from interest, a missing answer or a truthy string."""
    if value is True:
        return "Yes"
    if value is False:
        return "No"
    return "Not applicable"


def _dated_text(record, key, limit):
    value = record.get(key, "")
    if not isinstance(value, str) or len(value) > limit:
        raise ValueError(f"Invalid {key}.")
    value = value.replace("\u3000", " ").replace("\xa0", " ")
    if key == "notes":
        value = value.replace("\r\n", "\n").replace("\r", "\n")
        if not value.replace("\n", "").isprintable():
            raise ValueError("Invalid notes.")
    elif not value.strip() or not value.isprintable():
        raise ValueError(f"Invalid {key}.")
    return value.strip()


def normalize_dated_trial(data):
    if not isinstance(data, dict) or data.get("type") != "free-trial":
        raise ValueError("Invalid trial request.")
    allowed = {"type", "parent", "child", "trialPreference", "trialDate", "trialDateLabel",
               "chinesePlacementConsent", "mathInterest", "mathPlacementConsent", "notes"}
    if data.keys() - allowed or data.get("trialPreference") != "Chinese Class Trial":
        raise ValueError("Invalid trial class.")
    if not validate_trial_date(data.get("trialDate")):
        raise ValueError("Please select an available Spring 2027 class date.")
    # The date shown to staff and parents must match the validated Sunday.
    day = date.fromisoformat(data["trialDate"])
    parent, child = data.get("parent"), data.get("child")
    if not isinstance(parent, dict) or parent.keys() != {"name", "email", "phone"}:
        raise ValueError("Invalid parent information.")
    if not isinstance(child, dict) or child.keys() != {"name", "age", "grade", "experience"}:
        raise ValueError("Invalid child information.")
    email = _dated_text(parent, "email", 254)
    local, _, domain = email.partition("@")
    if (not LOCAL_PART.fullmatch(local) or len(local) > 64 or local.startswith(".")
            or local.endswith(".") or ".." in local or "." not in domain
            or not all(DOMAIN_LABEL.fullmatch(label) for label in domain.split("."))):
        raise ValueError("Invalid email.")
    age = _dated_text(child, "age", 2)
    if not age.isascii() or not age.isdigit() or not 1 <= int(age) <= 18:
        raise ValueError("Invalid age.")
    if child["grade"] not in GRADES:
        raise ValueError("Please select your child's current grade.")
    if child["experience"] not in ("none", "lt1", "1-2", "3+"):
        raise ValueError("Invalid Chinese learning experience.")
    if type(data.get("chinesePlacementConsent")) is not bool:
        raise ValueError("Please answer the Chinese placement question.")
    if data.get("mathInterest") not in ("Yes", "No"):
        raise ValueError("Please indicate your interest in math.")
    if data["mathInterest"] == "Yes":
        if type(data.get("mathPlacementConsent")) is not bool:
            raise ValueError("Please answer the math placement question.")
    elif "mathPlacementConsent" in data:
        raise ValueError("Math placement does not apply without math interest.")

    return {
        **data,
        "parent": {"name": _dated_text(parent, "name", 100), "email": email,
                   "phone": _dated_text(parent, "phone", 40)},
        "child": {**child, "name": _dated_text(child, "name", 100), "age": age},
        "trialDateLabel": f"{day:%b} {day.day}, {day.year}",
        "notes": _dated_text(data, "notes", 1000),
    }


PROGRAMS = {
    "dc-the-yard": "DC East Market (The Yard)",
    "georgetown": "Georgetown",
    "silver-spring": "Silver Spring",
    "rockville": "Rockville",
    "online-group": "Online group Chinese",
    "online-private": "Online private Chinese",
    "in-person-chinese": "In-person private Chinese",
    "in-person-math": "In-person private math",
    "unsure": "Not sure yet",
}

def normalize_trial_interest(data):
    if not isinstance(data, dict):
        raise ValueError("Invalid request.")
    def field(key, limit, required=False):
        raw = data.get(key, "")
        if not isinstance(raw, str):
            raise ValueError(f"Invalid {key}.")
        value = raw.strip()
        if len(value) > limit or (required and not value):
            raise ValueError(f"Invalid {key}.")
        return value

    name = field("parentName", 100, True)
    email = field("email", 254, True)
    if not re.fullmatch(r"[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+", email):
        raise ValueError("Invalid email.")
    program = field("program", 40, True)
    if program not in PROGRAMS:
        raise ValueError("Invalid program.")
    if "ageMonths" in data:
        age = month_age_label(data, program)
    else:
        age = field("age", 2, True)
        if not age.isascii() or not age.isdigit() or not 1 <= int(age) <= 18:
            raise ValueError("Invalid age.")
    return {
        "type": "trial-interest",
        "parent": {"name": name, "email": email, "phone": field("phone", 40)},
        "child": {"name": field("childName", 100, True), "age": age},
        "trialPreference": PROGRAMS[program],
        "trialDateLabel": "To be arranged — not yet confirmed",
        "notes": field("notes", 1000),
    }
