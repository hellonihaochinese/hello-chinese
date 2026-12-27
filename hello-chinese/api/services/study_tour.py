"""Validate and acknowledge a family's interest in the Summer 2027 China Study Tour."""
import re
from datetime import datetime, timezone

from services.receipt import send_receipt
from services.study_tour_sheet import TAB

GRADES = {
    "not-yet": "Not yet in school", "pre-k": "Pre-K", "k": "Kindergarten", "other": "Other",
    **{str(n): f"Grade {n}" for n in range(1, 13)},
}


def _text(body, key, limit):
    value = body.get(key, "")
    if not isinstance(value, str) or len(value) > limit:
        raise ValueError(f"Invalid {key}.")
    value = value.replace("\u3000", " ").replace("\xa0", " ")
    if key == "notes":
        value = value.replace("\r\n", "\n").replace("\r", "\n")
        if any(not line.isprintable() for line in value.split("\n")):
            raise ValueError("Invalid notes.")
    elif not value.isprintable() or not value.strip():
        raise ValueError(f"Invalid {key}.")
    return value.strip()


def _child(child):
    if not isinstance(child, dict) or child.keys() != {"name", "age", "school", "grade"}:
        raise ValueError("Invalid child details.")
    age, grade = child["age"], child["grade"]
    if type(age) is not int or not 0 <= age <= 17:
        raise ValueError("Invalid child age.")
    if not isinstance(grade, str) or grade not in GRADES:
        raise ValueError("Invalid grade.")
    return {
        "name": _text(child, "name", 100), "age": age,
        "school": _text(child, "school", 150), "grade": GRADES[grade],
    }


def normalize_tour_interest(body):
    if not isinstance(body, dict) or body.get("website", "") != "":
        raise ValueError("Invalid request.")
    if body.get("language") not in ("en", "zh"):
        raise ValueError("Invalid language.")
    email = _text(body, "email", 254)
    local, _, domain = email.partition("@")
    if (not re.fullmatch(r"[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}", local)
            or local.startswith(".") or local.endswith(".") or ".." in local
            or "." not in domain or not all(
                re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?", label)
                for label in domain.split("."))):
        raise ValueError("Invalid email.")
    for key, minimum in (("adults", 1), ("children", 0)):
        count = body.get(key)
        if type(count) is not int or not minimum <= count <= 20:
            raise ValueError(f"Invalid number of {key}.")
    phone = _text(body, "phone", 30)
    if not re.fullmatch(r"\+?[0-9 ().-]+", phone) or not 7 <= sum(c.isdigit() for c in phone) <= 15:
        raise ValueError("Invalid phone number.")
    details = body.get("childDetails")
    if not isinstance(details, list) or len(details) != body["children"]:
        raise ValueError("Enter details for each child.")

    return {
        "submittedAt": datetime.now(timezone.utc).isoformat(),
        "name": _text(body, "name", 100), "email": email, "phone": phone,
        "adults": body["adults"], "children": body["children"],
        "total": body["adults"] + body["children"],
        "childDetails": [_child(child) for child in details],
        "notes": _text(body, "notes", 600), "language": body["language"],
    }


def send_tour_email(contact, *, internal):
    # Children's details and free-form notes stay in the team's workbook.
    zh = not internal and contact["language"] == "zh"
    adults, children, total = contact["adults"], contact["children"], contact["total"]
    if zh:
        heading = "北京与山东"
        rows = [("预计同行人数", f"共 {total} 人同行，其中成人 {adults} 位，孩子 {children} 位。")]
        notes = [
            "感谢您对北京与山东游学的关注！后续行程确定后，我们会通过邮件与您联系。",
            "这次登记仅用于了解意向，尚未预订名额。如需更改信息，请直接回复这封邮件。",
        ]
    else:
        heading = "Beijing & Shandong Province"
        rows = [("Travelers", f"Adults — {adults} · Children — {children} · Total — {total}")]
        if internal:
            rows.extend([
                ("Contact", contact["name"]), ("Email", contact["email"]),
                ("Preferred language", "Chinese" if contact["language"] == "zh" else "English"),
            ])
            notes = [f"See the {TAB} tab for family details. Reply to this email to follow up."]
        else:
            notes = [
                "Thank you for your interest in exploring Beijing and Shandong Province with us! "
                "We’ll email you as we finalize the itinerary.",
                "This application does not reserve a spot. To update your details, just reply to this email.",
            ]
    send_receipt(
        email=contact["email"], internal=internal, lang=contact["language"],
        program="2027 暑期中国游学" if zh else "Summer 2027 China Study Tour",
        action="已收到意向登记" if zh else ("New Inquiry" if internal else "Interest Received"),
        heading=heading, rows=rows, notes=notes,
    )
