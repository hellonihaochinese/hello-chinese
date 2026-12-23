"""Validate the undated V3 request. Existing dated trial endpoint is unchanged."""
import re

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
    age = field("age", 2, True)
    if not age.isascii() or not age.isdigit() or not 1 <= int(age) <= 18:
        raise ValueError("Invalid age.")
    program = field("program", 40, True)
    if program not in PROGRAMS:
        raise ValueError("Invalid program.")
    return {
        "type": "trial-interest",
        "parent": {"name": name, "email": email, "phone": field("phone", 40)},
        "child": {"name": field("childName", 100, True), "age": age},
        "trialPreference": PROGRAMS[program],
        "trialDateLabel": "To be arranged — not yet confirmed",
        "notes": field("notes", 1000),
    }
