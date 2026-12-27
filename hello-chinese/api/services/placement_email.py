"""Separate family and staff messages for a saved Spring Placement Day RSVP."""
from datetime import datetime, timedelta

from services.email_service import _format_timestamp
from services.receipt import send_receipt
from services.placement import SLOT_LABELS, YEARS_LABELS


VENUE = "The Yard · Eastern Market"
ADDRESS = "700 Pennsylvania Ave. SE, Washington, DC 20003"


def _start(data):
    # All slots use Washington, DC wall time, regardless of the server's zone.
    return datetime.fromisoformat(f"{data['date']}T{data['slot']}")


def send_placement_confirmation(data):
    start = _start(data)
    arrive = start - timedelta(minutes=10)
    parent, child = data["parentName"], data["childName"]
    if data["language"] == "zh":
        program = "春季分班日"
        action = "预约确认"
        detail = f"{start.month} 月 {start.day} 日（周日）上午 {start.hour}:00"
        heading = "春季分班日预约成功"
        intro = [f"{parent}，您好！", f"我们已为{child}预留了春季分班日的名额，期待与您和孩子见面！"]
        rows = [
            ("日期", f"{start.year} 年 {start.month} 月 {start.day} 日（周日）"),
            ("时间", f"{start:%H:%M}–{start + timedelta(hours=1):%H:%M}（美东时间）"),
            ("地点", f"{VENUE}, {ADDRESS}"),
            ("分班项目", "中文和数学" if data["math"] else "仅中文"),
        ]
        notes = [
            f"请提前 10 分钟，于上午 {arrive.hour}:{arrive:%M} 到场签到。"
            + ("老师会先了解孩子的中文水平，再进行数学分班评估。" if data["math"] else "老师会和孩子聊一聊，了解孩子的中文水平。"),
            "签到时，我们会告诉您何时、通过什么方式收到分班建议。春季课程将于 1 月 24 日开课。",
            "如需改期或取消预约，请直接回复这封邮件。",
        ]
    else:
        program = "Spring Placement Day"
        action = "Confirmed"
        detail = f"{start:%a, %b} {start.day} at {start.hour}:00 AM"
        heading = "Spring Placement Day confirmed"
        intro = [f"Hi {parent},", f"Thank you for signing up! We’ve reserved a spot for {child} at The Yard."]
        rows = [
            ("Date", f"{start:%A, %B} {start.day}, {start.year}"),
            ("Time", f"{SLOT_LABELS[data['slot']]} ET"),
            ("Location", f"{VENUE}, {ADDRESS}"),
            ("Placement", "Chinese and math" if data["math"] else "Chinese only"),
        ]
        notes = [
            f"Please arrive 10 minutes early, at {arrive.hour}:{arrive:%M} AM, to check in. "
            + ("We’ll start with Chinese placement, followed by math." if data["math"]
               else "Your child will meet with a teacher for a short Chinese placement session."),
            "At check-in, we’ll let you know how and when to expect your child’s placement recommendation. "
            "Spring classes begin January 24.",
            "To reschedule or cancel, just reply to this email.",
        ]
    send_receipt(
        email=data["email"], internal=False, lang=data["language"], program=program,
        action=action, detail=detail, heading=heading, rows=rows, intro=intro, notes=notes,
    )


def send_placement_notification(data):
    start = _start(data)
    rows = [
        ("Submitted", _format_timestamp(data["submittedAt"])),
        ("Session", f"{data['date']} · {SLOT_LABELS[data['slot']]} ET"),
        ("Location", VENUE),
        ("Parent", data["parentName"]), ("Email", data["email"]),
        ("Child", data["childName"]), ("Age", data["age"]),
        ("Family", "New to Hello Chinese" if data["familyType"] == "new" else "Returning Family"),
    ]
    if data["familyType"] == "new":
        rows.extend([
            ("Current school", data["school"]), ("Grade", data["grade"]),
            ("Studied Chinese", "Yes" if data["studiedChinese"] else "No"),
        ])
        if data["studiedChinese"]:
            rows.append(("Years of Chinese", YEARS_LABELS[data["chineseYears"]]))
    else:
        rows.append(("Current program", data["program"]))
    rows.append(("Math placement", "Yes" if data["math"] else "No"))
    if data["math"]:
        rows.append(("Math grade", data["mathGrade"]))
    send_receipt(
        email=data["email"], internal=True, lang="en", program="Spring Placement Day",
        action="New RSVP", detail=f"{start:%a, %b} {start.day} at {start.hour}:00 AM",
        heading="Spring Placement Day confirmed", rows=rows,
    )
