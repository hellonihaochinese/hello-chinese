"""Branded, bilingual receipts and separate staff notifications."""
from pathlib import Path

import resend
from jinja2 import Environment, FileSystemLoader, StrictUndefined

from services.email_service import LOGO_URL, _email_delivery

_TEMPLATES = Environment(
    loader=FileSystemLoader(Path(__file__).resolve().parents[1] / "templates"),
    autoescape=True, undefined=StrictUndefined, trim_blocks=True, lstrip_blocks=True,
)


def send_receipt(*, email, internal, lang, program, action, heading, rows,
                 detail="", intro=(), notes=(), reference=None):
    """Build the subject from program labels, never from applicant-supplied text."""
    lang = "en" if internal else lang
    prefix = "[Staff] " if internal else ""
    brand = "你好中文" if lang == "zh" else "Hello Chinese"
    topic = f"{program} · {detail}" if detail else program
    title = f"{prefix}{brand} | {topic} — {action}"
    family, team, subject = _email_delivery([email], title)
    # The staging subject prefix belongs only in the inbox. A workbook reference
    # belongs only in the notification for staff.
    reference = reference if internal else None
    html = _TEMPLATES.get_template("receipt.html").render(
        lang=lang, logo=LOGO_URL, internal=internal, program=program, action=action,
        heading=heading, rows=rows, intro=intro, notes=notes, reference=reference,
    )
    details = "\n".join(f"{label} — {value}" for label, value in rows)
    sections = [title, heading, *intro, details, *notes]
    if reference:
        sections.append(f"Workbook — {reference[0]}\nRequest ID — {reference[1]}")
    sections.append("Hello Chinese 你好中文")
    resend.Emails.send({
        "from": "HelloChinese <hello@hellochinese.info>",
        "to": team if internal else family, "reply_to": family if internal else team,
        "subject": subject, "html": html, "text": "\n\n".join(sections),
    })
