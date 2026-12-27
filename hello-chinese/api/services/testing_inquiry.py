"""YCT and HSK inquiries, including requests for a short placement assessment."""
import re

from services.application import (
    CONTACT_FIELDS, append_application, deliver_application_email, normalize_contact,
)

TAB = "Testing Inquiries"
FIELDS = (CONTACT_FIELDS - {"age"}) | {
    "contactType", "phone", "grade", "program", "years", "exam", "level", "placement", "notes",
}
HEADERS = [
    "Submitted At (UTC)", "Contact Name", "Contact Email", "Student Name", "Contact Type",
    "Phone", "Grade", "In a Chinese Program", "Years Studying Chinese", "Exam", "Level",
    "Placement Requested", "Notes", "Language", "Request ID",
]
GRADES = {
    "pre-k": "Pre-K", "k": "Kindergarten", "college": "College", "adult": "Adult", "other": "Other",
    **{str(n): f"Grade {n}" for n in range(1, 13)},
}
LEVELS = {
    "yct": {"1", "2", "3", "4", "speaking-basic", "speaking-intermediate", "unsure"},
    "hsk": {"1", "2", "3", "4", "5", "6", "7-9", "unsure"},
    "unsure": {"unsure"},
}
LEVEL_LABELS = {
    "unsure": ("Level undecided", "级别待定"),
    "speaking-basic": ("Speaking (elementary)", "初级口试"),
    "speaking-intermediate": ("Speaking (intermediate)", "中级口试"),
    "7-9": ("Levels 7–9", "七至九级"),
}


def normalize_application(body):
    data = normalize_contact(body, FIELDS)
    if data["contactType"] not in ("parent", "self") or (
            data["contactType"] == "self" and data["parentName"] != data["studentName"]):
        raise ValueError("Invalid contact.")
    phone = data["phone"].strip(" ")
    if (len(data["phone"]) > 30 or not re.fullmatch(r"\+?[0-9 ().-]+", phone)
            or not 7 <= sum(c.isdigit() for c in phone) <= 15):
        raise ValueError("Invalid phone number.")
    data["phone"] = phone
    if data["grade"] not in GRADES or data["program"] not in ("yes", "no"):
        raise ValueError("Invalid learning background.")
    if not re.fullmatch(r"[0-9]{1,3}(?:\.[0-9])?", data["years"]) or float(data["years"]) > 100:
        raise ValueError("Invalid years of study.")
    if data["level"] not in LEVELS.get(data["exam"], ()) or data["placement"] not in ("yes", "no"):
        raise ValueError("Invalid testing preference.")
    notes = data["notes"].replace("\u3000", " ").replace("\xa0", " ").replace("\r\n", "\n")
    if len(notes) > 500 or not notes.replace("\n", "").isprintable():
        raise ValueError("Invalid notes.")
    data["notes"] = notes.strip()
    return data


def _level(data, zh=False):
    level = data["level"]
    if level in LEVEL_LABELS:
        return LEVEL_LABELS[level][int(zh)]
    return f"{level} 级" if zh else f"Level {level}"


def save_application(data):
    return append_application(
        data, tab=TAB, headers=HEADERS, fields=FIELDS, namespace="hc_testing_",
        details=[
            data["contactType"].title(), data["phone"], GRADES[data["grade"]],
            data["program"].title(), float(data["years"]),
            data["exam"].upper() if data["exam"] != "unsure" else "Undecided",
            _level(data), data["placement"].title(), data["notes"],
        ],
    )


def send_application_email(data, *, internal):
    # Student details and open-ended notes stay in the workbook.
    zh = not internal and data["lang"] == "zh"
    placement = data["placement"] == "yes"
    if data["exam"] == "unsure":
        preference = "考试类别和级别待定" if zh else "Exam and level undecided"
    else:
        preference = f'{data["exam"].upper()} · {_level(data, zh)}'
    if internal:
        subject = "New YCT / HSK inquiry | Hello Chinese"
        lines = [
            preference,
            "Please arrange a short placement assessment." if placement else "No placement assessment requested.",
            f'Open the {TAB} tab for request {data["requestId"]}. Reply to contact the applicant.',
        ]
    elif zh:
        subject = "你好中文 · 已收到您的 YCT / HSK 考试咨询"
        lines = [
            "感谢您联系你好中文！", preference,
            ("老师会联系您安排一次简短的中文水平测评，并根据测评结果推荐适合的考试和级别。"
             if placement else "老师会联系您，解答您的考试问题并介绍后续安排。"),
            "目前尚未完成正式考试报名或预约测评时间。如需补充信息，请直接回复这封邮件。",
        ]
    else:
        subject = "We received your YCT / HSK inquiry | Hello Chinese"
        lines = [
            "Thank you for reaching out to Hello Chinese!", preference,
            ("We’ll contact you to arrange a short placement assessment and recommend the right exam and level."
             if placement else "We’ll contact you to answer your questions and share the next steps."),
            "No exam or assessment has been booked. You can reply to this email with any questions.",
        ]
    deliver_application_email(data, internal, subject, lines)
