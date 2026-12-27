"""Validate and acknowledge a family's interest in the Summer 2027 China Study Tour."""
import re
from datetime import datetime, timezone
from html import escape

import resend

from services.email_service import _email_delivery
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
    lang = "en" if internal else contact["language"]
    adults, children, total = contact["adults"], contact["children"], contact["total"]
    counts = f"Adults — {adults} · Children — {children} · Total — {total}"
    if internal:
        subject = "New inquiry · Summer 2027 China Study Tour"
        lines = [
            f"See the {TAB} tab for family details. Reply to this email to follow up.",
            f'{contact["name"]} · {contact["email"]}',
            counts,
            "Preferred language — " + ("Chinese" if contact["language"] == "zh" else "English"),
        ]
    elif lang == "zh":
        subject = "你好中文 · 已收到您的 2027 暑期中国游学意向登记"
        lines = [
            "感谢您对北京与山东游学的关注！我们已收到您的家庭游学申请，后续行程确定后会通过邮件与您联系。",
            f"预计共 {total} 人同行，其中成人 {adults} 位，孩子 {children} 位。",
            "这次登记仅用于了解意向，尚未预订名额。如需更改信息，请直接回复这封邮件。",
        ]
    else:
        subject = "We received your Summer 2027 China Study Tour application"
        lines = [
            "Thank you for your interest in exploring Beijing and Shandong Province with us! "
            "We’ll email you as we finalize the itinerary.",
            counts,
            "This application does not reserve a spot. To update your details, just reply to this email.",
        ]

    family, team, subject = _email_delivery([contact["email"]], subject)
    signature = "Hello Chinese 你好中文"
    paragraphs = "".join(f'<p style="white-space:pre-line">{escape(line)}</p>' for line in lines)
    html = f"""<div lang="{lang}" style="max-width:560px;margin:auto;padding:24px;
        background:#f7f1e7;color:#20201f;font:16px/1.55 Arial,sans-serif;overflow-wrap:anywhere">
      <strong style="color:#244b3e">{signature}</strong>
      <h1 style="font:700 25px/1.2 Georgia,serif;color:#a72620">{escape(subject)}</h1>
      {paragraphs}
    </div>"""
    resend.Emails.send({
        "from": "HelloChinese <hello@hellochinese.info>",
        "to": team if internal else family,
        "reply_to": family if internal else team,
        "subject": subject, "html": html, "text": "\n\n".join([subject, *lines, signature]),
    })
