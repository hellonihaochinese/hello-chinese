"""Enrollment applications for paid online and in-person private classes."""
from services.application import (
    CONTACT_FIELDS, CONTACT_HEADERS, append_application, deliver_application_email, normalize_contact,
)

TAB = "Personalized Applications"
HEADERS = CONTACT_HEADERS + [
    "Course", "Sessions", "Tuition (USD)", "Payment Preference", "Preferred Schedule",
    "Language", "Request ID",
]
FIELDS = CONTACT_FIELDS | {"course", "plan", "payment", "day"}
# The browser chooses a course and plan. Only the server prices an application.
TUITION = {
    "group": {"single": 40, "package": 350},
    "onlineIndividual": {"single": 60, "package": 550},
    "chinese": {"single": 80, "package": 720},
    "math": {"single": 80, "package": 720},
}
COURSES = {
    "group": ("Online Group Chinese", "线上中文小组课"),
    "onlineIndividual": ("Online One-on-One Chinese", "线上一对一中文课"),
    "chinese": ("In-Person Private Chinese", "线下一对一中文课"),
    "math": ("In-Person Private Math", "线下一对一数学课"),
}
SCHEDULES = {
    "tuesday": ("Tuesday at 6:30 PM ET", "周二美东时间晚上 6:30"),
    "thursday": ("Thursday at 6:30 PM ET", "周四美东时间晚上 6:30"),
    "bothDays": ("Tuesday and Thursday at 6:30 PM ET", "周二和周四美东时间晚上 6:30"),
    "": ("To be arranged", "与老师另约时间"),
}


def normalize_application(body):
    data = normalize_contact(body, FIELDS)
    if data["course"] not in TUITION:
        raise ValueError("Invalid course.")
    prices = TUITION[data["course"]]
    if data["plan"] not in prices or data["payment"] not in ("full", "installments"):
        raise ValueError("Invalid plan or payment method.")
    if data["plan"] == "single" and data["payment"] != "full":
        raise ValueError("Installments apply to packages only.")
    if data["day"] not in SCHEDULES or bool(data["day"]) != (data["course"] == "group"):
        raise ValueError("Invalid day selection.")
    data["tuition"] = prices[data["plan"]]
    data["sessions"] = 10 if data["plan"] == "package" else 1
    return data


def _payment(data, zh=False):
    if data["payment"] == "full":
        return "一次性付款" if zh else "Pay in full"
    half = data["tuition"] // 2
    return f"分两期，每期 ${half}" if zh else f"2 payments of ${half}"


def save_application(data):
    return append_application(
        data, tab=TAB, headers=HEADERS, fields=FIELDS, namespace="hc_application_",
        details=[COURSES[data["course"]][0], data["sessions"], data["tuition"],
                 _payment(data), SCHEDULES[data["day"]][0]],
    )


# The program and specific subject appear in both the inbox and the receipt.
CLASS_TOPICS = {
    "group": (("Online Class", "Group Chinese"), ("线上课程", "中文小组课")),
    "onlineIndividual": (("Online Class", "One-on-One Chinese"), ("线上课程", "一对一中文课")),
    "chinese": (("In-Person Private Class", "Chinese"), ("线下一对一课程", "中文课")),
    "math": (("In-Person Private Class", "Math"), ("线下一对一课程", "数学课")),
}


def send_application_email(data, *, internal):
    # Names, ages and free-form details stay in the workbook.
    zh = not internal and data["lang"] == "zh"
    program, detail = CLASS_TOPICS[data["course"]][int(zh)]
    course = COURSES[data["course"]][int(zh)]
    schedule = SCHEDULES[data["day"]][int(zh)]
    if zh:
        action = "已收到报名申请"
        rows = [
            ("课次", f'{data["sessions"]} 节课'), ("学费总额", f'${data["tuition"]}'),
            ("付款方式", _payment(data, True)), ("上课时间意向", schedule),
        ]
        notes = [
            "感谢您报名！老师会通过邮件与您确认名额和上课时间。",
            "本次申请未扣款，名额尚未确认。如需更改信息，请直接回复这封邮件。",
        ]
    else:
        action = "New Application" if internal else "Application Received"
        rows = [
            ("Plan", "Single session" if data["sessions"] == 1 else "10-session package"),
            ("Total tuition", f'${data["tuition"]}'), ("Payment preference", _payment(data)),
            ("Preferred schedule", schedule),
        ]
        notes = (["Reply to the family to confirm availability and arrange the first class.",
                  "No payment was taken."] if internal else [
            "Thank you for applying! We’ll email you to confirm availability and arrange your first class.",
            "No payment was taken. If you need to change anything, just reply to this email.",
        ])
    deliver_application_email(data, internal, tab=TAB, program=program, detail=detail,
                              action=action, heading=course, rows=rows, notes=notes)
