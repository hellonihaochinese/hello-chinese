"""Standalone registration for the Spring 2027 family celebration."""
import re

from services.spring_registration import EVENT_DATE, TERM, today_et


class EventClosed(ValueError):
    pass


def _text(record, key, limit):
    value = record.get(key) if isinstance(record, dict) else None
    if not isinstance(value, str) or not value.strip() or len(value) > limit or not value.isprintable():
        raise ValueError(f"Invalid {key}.")
    return value.strip()


def normalize_event_registration(data, today=None):
    if not isinstance(data, dict) or data.get("eventDate") != EVENT_DATE:
        raise ValueError("Invalid event date.")
    if (today or today_et()) > EVENT_DATE:
        raise EventClosed("Registration has closed.")
    if data.get("language") not in ("en", "zh"):
        raise ValueError("Invalid language.")
    if type(data.get("enrolled")) is not bool:
        raise ValueError("Please select your enrollment status.")

    parent = data.get("parent")
    name = _text(parent, "name", 100)
    email = _text(parent, "email", 254)
    if not re.fullmatch(r"[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+", email):
        raise ValueError("Invalid email.")
    phone = _text(parent, "phone", 40)
    if not re.fullmatch(r"\+?[0-9(). -]+", phone) or not 7 <= sum(c.isdigit() for c in phone) <= 15:
        raise ValueError("Invalid phone.")

    adults = data.get("adults")
    if type(adults) is not int or not 0 <= adults <= 999:
        raise ValueError("Invalid number of adults.")
    children = data.get("children")
    if not isinstance(children, list) or not 1 <= len(children) <= 50:
        raise ValueError("Invalid number of children.")
    students = []
    for child in children:
        age = child.get("age") if isinstance(child, dict) else None
        if type(age) not in (int, float) or not 0 <= age <= 18:
            raise ValueError("Invalid child age.")
        students.append({"name": _text(child, "name", 100), "age": age,
                         "grade": _text(child, "grade", 50)})

    # Enrollment is self-reported. Derive the household fee and count here,
    # never from a client-supplied amount, payment status or attendee total.
    return {
        "eventDate": EVENT_DATE, "term": TERM, "language": data["language"],
        "parent": {"name": name, "email": email, "phone": phone},
        "adults": adults, "children": students, "enrolled": data["enrolled"],
        "admissionDue": 0 if data["enrolled"] else 20,
    }
