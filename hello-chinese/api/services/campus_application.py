"""Weekend campus applications for locations with dates and tuition pending."""
from services.application import (
    CONTACT_FIELDS, CONTACT_HEADERS, append_application, deliver_application_email, normalize_contact,
)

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
    if internal:
        subject = f"New weekend class application | {campus}"
        lines = [
            f'Open the {TAB} tab for request {data["requestId"]}.',
            "Reply to the family when class dates and tuition are available. No seat has been reserved.",
        ]
    elif data["lang"] == "zh":
        subject = f"你好中文 · 已收到您的周末课程报名申请 | {campus}"
        lines = [
            f"我们已收到您在 {campus} 教学点的报名申请。课程日期和学费确定后，老师会通过邮件联系您。",
            "本次申请不收取费用，也不预留名额。",
        ]
    else:
        subject = f"We received your weekend class application | {campus}"
        lines = [
            f"Thank you for applying for weekend classes at {campus}. We’ll email you when dates and tuition are available.",
            "No payment has been taken and no seat has been reserved.",
        ]
    deliver_application_email(data, internal, subject, lines)
