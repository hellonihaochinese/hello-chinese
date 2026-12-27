"""Separate family and staff messages for a saved Spring Placement Day RSVP."""
from datetime import datetime, timedelta
from html import escape

import resend

from services.email_service import _email_delivery
from services.placement import SLOT_LABELS, YEARS_LABELS


VENUE = "The Yard · Eastern Market"
ADDRESS = "700 Pennsylvania Ave. SE, Washington, DC 20003"
SIGNATURE = "Hello Chinese 你好中文"


def _send(data, subject, heading, rows, *, intro=(), notes=(), internal=False):
    # The existing delivery gate returns the parent and team mailboxes in
    # production. On staging both must resolve to the authorized test inbox.
    family, team, subject = _email_delivery([data["email"]], subject)
    lang = "en" if internal else data["language"]
    lines = "\n".join(f"{label} — {value}" for label, value in rows)
    text = "\n\n".join([heading, *intro, lines, *notes, SIGNATURE])
    details = "".join(
        '<tr><th scope="row" style="padding:6px 12px 6px 0;text-align:left;'
        f'vertical-align:top;color:#244b3e">{escape(label)}</th>'
        f'<td style="padding:6px 0;overflow-wrap:anywhere">{escape(str(value))}</td></tr>'
        for label, value in rows
    )

    def paragraphs(items):
        return "".join(f"<p>{escape(item)}</p>" for item in items)

    html = f"""<div lang="{lang}" style="max-width:560px;margin:auto;padding:24px;
        background:#f7f1e7;color:#20201f;font:16px/1.55 Arial,sans-serif;overflow-wrap:anywhere">
      <h1 style="font:700 28px/1.2 Georgia,serif;color:#a72620">{escape(heading)}</h1>
      {paragraphs(intro)}
      <div style="background:#fffdf8;border:1px solid #d7cbb3;border-radius:12px;padding:14px">
        <table width="100%" style="font:15px/1.5 Arial,sans-serif;color:#20201f">{details}</table>
      </div>
      {paragraphs(notes)}
      <p style="border-top:1px solid #d7cbb3;padding-top:16px;color:#244b3e"><strong>{SIGNATURE}</strong></p>
    </div>"""
    # Avoid the generic helper's recipient logging for these child records.
    resend.Emails.send({
        "from": "HelloChinese <hello@hellochinese.info>",
        "to": team if internal else family,
        "reply_to": family if internal else team,
        "subject": subject, "html": html, "text": text,
    })


def _start(data):
    # All slots use Washington, DC wall time, regardless of the server's zone.
    return datetime.fromisoformat(f"{data['date']}T{data['slot']}")


def send_placement_confirmation(data):
    start = _start(data)
    arrive = start - timedelta(minutes=10)
    parent, child = data["parentName"], data["childName"]
    if data["language"] == "zh":
        subject = f"你好中文春季分班日预约确认 — {start.month} 月 {start.day} 日（周日）上午 {start.hour}:00"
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
        subject = f"Your Spring Placement Day is confirmed — {start:%a, %b} {start.day} at {start.hour}:00 AM"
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
    _send(data, subject, heading, rows, intro=intro, notes=notes)


def send_placement_notification(data):
    start = _start(data)
    rows = [
        ("Submitted", data["submittedAt"]),
        ("Session", f"{data['date']} · {SLOT_LABELS[data['slot']]} ET"),
        ("Location", VENUE),
        ("Parent", data["parentName"]), ("Email", data["email"]),
        ("Child", data["childName"]), ("Age", data["age"]),
        ("Language", "Chinese" if data["language"] == "zh" else "English"),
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
    subject = f"Spring Placement Day RSVP confirmed — {start:%a, %b} {start.day} at {start.hour}:00 AM"
    _send(data, subject, "Spring Placement Day confirmed", rows, internal=True)
