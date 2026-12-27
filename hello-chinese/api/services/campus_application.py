"""Weekend class applications outside The Yard."""
from services.application import (
    CONTACT_FIELDS, CONTACT_HEADERS, append_application, deliver_application_email, normalize_contact,
)
from services.campus_age import month_age_label

TAB = "Campus Applications"
FIELDS = CONTACT_FIELDS | {"campus"}
HEADERS = CONTACT_HEADERS + ["Campus", "Language", "Request ID"]
# The Yard has a separate Sunday program enrollment.
CAMPUSES = {
    "georgetown": "Georgetown, Washington DC",
    "silver-spring": "Silver Spring, MD",
    "rockville": "Rockville Town Center, MD",
}


def normalize_application(body):
    if isinstance(body, dict) and "ageMonths" in body:
        age = month_age_label(body, body.get("campus"))
        contact = body.copy()
        del contact["ageMonths"]
        data = normalize_contact(contact, FIELDS - {"age"})
        data["age"] = age
    else:
        # Older forms submit age in years.
        data = normalize_contact(body, FIELDS)
    if data["campus"] not in CAMPUSES:
        raise ValueError("Invalid campus.")
    return data


def save_application(data):
    return append_application(
        data, tab=TAB, headers=HEADERS, fields=FIELDS, namespace="hc_campus_",
        details=[CAMPUSES[data["campus"]]],
    )


def send_application_email(data, *, internal):
    campus = CAMPUSES[data["campus"]]
    pending = data["campus"] == "rockville"
    zh = not internal and data["lang"] == "zh"
    if internal:
        notes = [
            ("Reply to the family when class dates and tuition are available." if pending
             else "Reply to the family to confirm availability and class details."),
            "No payment has been taken and no seat has been reserved.",
        ]
    elif zh:
        notes = [
            ("课程日期和学费确定后，老师会通过邮件联系您。" if pending
             else "老师会通过邮件与您确认名额和上课安排。"),
            "本次申请不收取费用，也不预留名额。如需更改信息，请直接回复这封邮件。",
        ]
    else:
        notes = [
            ("We’ll email you when dates and tuition are available." if pending
             else "We’ll email you to confirm availability and class details."),
            "No payment has been taken and no seat has been reserved. You can reply to this email with any questions.",
        ]
    deliver_application_email(
        data, internal, tab=TAB, program="周末课程" if zh else "Weekend Classes",
        detail=campus.split(",")[0],
        action="已收到报名申请" if zh else ("New Application" if internal else "Application Received"),
        heading="周末中文课" if zh else "Weekend Chinese Classes",
        rows=[("教学点" if zh else "Campus", campus)], notes=notes,
    )
