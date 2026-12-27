from datetime import datetime
from html import escape
from zoneinfo import ZoneInfo
import re
from jinja2 import Template
from services.trial_interest import PROGRAMS as TRIAL_PROGRAMS, consent_label
import logging
import resend
import os

EASTERN = ZoneInfo("America/New_York")
# Configure the public logo on the server for all receipts.
LOGO_URL = os.environ.get(
    "HELLO_CHINESE_LOGO_URL", "https://hellochinese.info/assets/logo-panda.png"
)

NOTIFY = "hello.nihao.chinese@gmail.com"

# Trial preferences arrive as normalized descriptions, not course IDs.
# Keep every subject server-defined, including those for the legacy forms.
TRIAL_TITLES = {
    TRIAL_PROGRAMS["dc-the-yard"]: "Sunday Program · The Yard",
    TRIAL_PROGRAMS["georgetown"]: "Weekend Class · Georgetown",
    TRIAL_PROGRAMS["silver-spring"]: "Weekend Class · Silver Spring",
    TRIAL_PROGRAMS["rockville"]: "Weekend Class · Rockville",
    TRIAL_PROGRAMS["online-group"]: "Online Class · Group Chinese",
    TRIAL_PROGRAMS["online-private"]: "Online Class · One-on-One Chinese",
    TRIAL_PROGRAMS["in-person-chinese"]: "In-Person Private Class · Chinese",
    TRIAL_PROGRAMS["in-person-math"]: "In-Person Private Class · Math",
}

resend.api_key= os.environ["RESEND_API_KEY"]
logger = logging.getLogger(__name__)

def _money(value):
    """Render a numeric or string amount as $1,150."""
    if value in (None, ""):
        return ""
    if isinstance(value, str) and value.strip().startswith("$"):
        return value
    try:
        return f"${float(value):,.0f}"
    except (TypeError, ValueError):
        return str(value)


def _format_schedule(schedule):
    """schedule is a list of {time, label, labelKey} dicts."""
    if not schedule:
        return "Schedule to be confirmed"
    if isinstance(schedule, str):
        return schedule
    return " &middot; ".join(
        f"{s.get('time', '')} {s.get('label', '')}".strip() for s in schedule
    )


def _format_installments(installments):
    """installments is a list of {iso, due, label, amount} dicts."""
    if not installments:
        return "Installment plan"
    if isinstance(installments, int):
        return f"Installment plan &middot; {installments} payments"
    parts = ", ".join(
        f"{i.get('due', i.get('label', ''))} {_money(i.get('amount'))}"
        for i in installments
    )
    return f"Installment plan &middot; {len(installments)} payments ({parts})"


def _format_dates(dates):
    """['2026-09-06', ...] -> 'Sep 6, Sep 13, ...'"""
    out = []
    for d in dates or []:
        try:
            dt = datetime.fromisoformat(str(d)[:10])
            out.append(f"{dt.strftime('%b')} {dt.day}")
        except (ValueError, TypeError):
            out.append(str(d))
    return ", ".join(out) if out else "TBD"


def _group_dates_by_month(dates):
    """['2026-09-06', ...] -> 'September: 6, 13, 20, 27<br>October: 4, 18, 25'"""
    months = []
    for d in dates or []:
        try:
            dt = datetime.fromisoformat(str(d)[:10])
            key = dt.strftime("%B")
            day = str(dt.day)
        except (ValueError, TypeError):
            key, day = "", str(d)
        if months and months[-1][0] == key:
            months[-1][1].append(day)
        else:
            months.append([key, [day]])
    if not months:
        return "Dates to be confirmed"
    return "<br>".join(
        (f"{m}: {', '.join(days)}" if m else ", ".join(days)) for m, days in months
    )


def _schedule_lines(schedule):
    """schedule is a list of {time, label} dicts -> one line each."""
    if not schedule:
        return "Schedule to be confirmed"
    if isinstance(schedule, str):
        return escape(schedule)
    return "<br>".join(
        " &mdash; ".join(escape(str(part).strip()) for part in (s.get("time"), s.get("label")) if part)
        for s in schedule
    )


def _format_timestamp(value):
    """Turn an ISO timestamp from the frontend into a readable string."""
    try:
        instant = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if instant.tzinfo is None:
            instant = instant.replace(tzinfo=EASTERN)
        return instant.astimezone(EASTERN).strftime("%B %d, %Y at %I:%M %p %Z")
    except (AttributeError, ValueError, OverflowError):
        return value or ""


def _receipt_html(template, fields, *, html_fields=()):
    """Render tokens once so names and notes always remain plain text."""
    def substitute(match):
        key = match.group()
        value = str(fields[key])
        return value if key in html_fields else escape(value)
    return re.sub(r"{{\w+}}", substitute, template)


class StagingEmailMismatch(RuntimeError):
    """The test inbox is configured, but the supplied address is different."""


def _email_delivery(recipients, subject):
    """Keep test sends confined to a single authorized test inbox.
    Fail closed for the known staging frontend even if APP_ENV was omitted.
    Production recipients and subjects remain unchanged.
    """
    app_env = os.getenv("APP_ENV", "").strip().lower()
    frontend = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
    staging = (app_env == "staging" or
               frontend == "https://hello-chinese-staging-frontend.onrender.com")
    if not staging:
        return recipients, [NOTIFY], subject

    if os.getenv("STAGING_EMAIL_ENABLED", "").strip().lower() != "true":
        raise RuntimeError("Staging email is disabled.")
    test_email = os.getenv("STAGING_TEST_EMAIL", "").strip()
    test_sheet = os.getenv("STAGING_TEST_SHEET_ID", "").strip()
    current_sheet = os.getenv("SHEET_ID", "").strip()
    if not test_sheet or test_sheet != current_sheet:
        raise RuntimeError("Staging test spreadsheet ID is missing or does not match SHEET_ID.")
    if not test_email or not recipients or not isinstance(recipients[0], str):
        raise RuntimeError("Staging email destination unavailable.")
    if recipients[0].strip().casefold() != test_email.casefold():
        raise StagingEmailMismatch("Staging registration is restricted to the configured test email.")
    # Do not include the real notification address in a staging send or reply-to.
    return [test_email], [test_email], "[STAGING TEST] " + subject


def send_email(recipients, html_content, subject):
    recipients, reply_to, subject = _email_delivery(recipients, subject)
    params: resend.Emails.SendParams = {
    "from": "HelloChinese <hello@hellochinese.info>",
    "to": recipients,
    "reply_to": reply_to,
    "subject": subject,
    "html": html_content,
    }

    try:
        email = resend.Emails.send(params)
        logger.info("Resend id=%s", email.get("id"))
        return email
    except Exception:
        logger.error("Resend delivery failed")
        raise

def check_event_destination(email):
    # The standalone route saves before emailing. Apply the existing staging
    # recipient AND spreadsheet checks before that first external write.
    _email_delivery([email], "")


def _guest_list(adults, children, *, zh=False):
    """Both event receipts use the validated RSVP counts, independent of enrollment."""
    total = adults + children
    if zh:
        rows = (f"{adults} 位成人", f"{children} 位孩子", f"共 {total} 人参加")
    else:
        rows = (
            f"{adults} {'adult' if adults == 1 else 'adults'}",
            f"{children} {'child' if children == 1 else 'children'}",
            f"{total} {'attendee' if total == 1 else 'attendees'} in total",
        )
    return (
        '<ul style="margin:8px 0 12px;padding-left:22px;list-style-type:disc">'
        f'<li>{rows[0]}</li><li>{rows[1]}</li><li><strong>{rows[2]}</strong></li></ul>'
    )


def send_event_registration_email(payload):
    # Keep children's names, ages and grades in the registration sheet only.
    adults, children = payload["adults"], len(payload["children"])
    due = payload["admissionDue"]
    zh = payload["language"] == "zh"
    if zh:
        subject = "你好中文 | 羊年春节活动 — 报名确认"
        title = "期待与您一起迎接羊年！"
        date = "2027 年 2 月 7 日，星期日"
        guests = "已收到您一家的报名。以下是您登记的参加人数。"
        cost = f"您家应付的入场费为 {due} 美元，按家庭收取。报名时未扣款，请回复此邮件了解付款方式。" if due else "已报名的你好中文家庭免费参加。"
        note = "每个参加活动的家庭都将收到一份你好中文羊年大礼包。欢迎全家免费品尝中国零食和饮品，参与现场文化活动。"
        contact = "如需更改参加人数，请直接回复本邮件。"
    else:
        subject = "Hello Chinese | Chinese New Year — Registration Confirmed"
        title = "Let’s welcome the Year of the Goat together!"
        date = "Sunday, February 7, 2027"
        guests = "We’ve received your family’s registration."
        cost = (f"Admission for your family is ${due}. No payment was taken. Please reply for payment details."
                if due else "Admission is free for enrolled Hello Chinese families.")
        note = ("Every family attending will receive a Hello Chinese Year of the Goat gift bag. "
                "Enjoy Chinese snacks, drinks and cultural activities at no extra cost.")
        contact = "To update your guest count, please reply to this email."
    html = f"""
        <div style="max-width:560px;margin:auto;padding:24px;background:#f7f1e7;color:#20201f;font:16px/1.55 Arial,sans-serif">
            <strong style="color:#244b3e">Hello Chinese · 你好中文</strong>
            <h2 style="color:#a72620">{title}</h2>
            <p><strong>{date}</strong><br>The Yard · Eastern Market, Washington, DC</p>
            <p>{guests}</p>
            {_guest_list(adults, children, zh=zh)}
            <p><strong>{cost}</strong></p>
            <p>{note}</p>
            <p>{contact}</p>
        </div>"""
    send_email([payload["parent"]["email"], NOTIFY], html, subject)


def send_saturday_interest_email(payload):
    with open("templates/saturday_interest_list_notification.html", "r", encoding="utf-8") as f:
        html_content = f.read()

    fields = {
        "{{parentName}}": payload.get("parentName") or "",
        "{{email}}": payload.get("email") or "",
        "{{childAgeGrade}}": payload.get("childAgeGrade") or "",
        "{{programInterest}}": payload.get("programInterest") or "",
        "{{preferredTime}}": payload.get("preferredTime") or "No preference given",
        "{{comments}}": payload.get("comments") or "No comments provided.",
        "{{ctaHref}}": f"mailto:{payload.get('email')}" if payload.get("email") else "https://hellochinese.info/",
        "{{ctaLabel}}": f"Reply to {payload.get('parentName')}" if payload.get("parentName") else "Browse our programs",
        "{{logoUrl}}": LOGO_URL,
        "{{submittedAt}}": _format_timestamp(payload.get("submittedAt")),
    }
    html_content = _receipt_html(html_content, fields)

    program = {
        "English Language Learning": "Saturday English Language Learning",
        "English-Led Math Enrichment": "Saturday Math Enrichment",
        "Both": "Saturday English and Math",
    }.get(str(payload.get("programInterest")), "Saturday Classes")
    subject = f"Hello Chinese | {program} — Interest List Confirmation"
    recipients = [r for r in [payload.get("email"), NOTIFY] if r]

    send_email(recipients, html_content, subject)
        


def send_free_trial_email(payload):
    with open("templates/free_trial_request_notification.html", "r", encoding="utf-8") as f:
        template = Template(f.read(), autoescape=True)

    parent = payload.get("parent") or {}
    child = payload.get("child") or {}
    dated = payload.get("type") == "free-trial"
    program = TRIAL_TITLES[TRIAL_PROGRAMS["dc-the-yard"]] if dated else TRIAL_TITLES.get(
        payload.get("trialPreference"), "Free Trial"
    )
    html_content = template.render(
        dated=dated,
        program=program,
        parentName=parent.get("name") or "",
        parentPhone=parent.get("phone") or "",
        parentEmail=parent.get("email") or "",
        childName=child.get("name") or "",
        childAge=child.get("age") or "",
        childGrade=child.get("grade") or "Not specified",
        childExperience={
            "none": "No prior Chinese learning experience", "lt1": "Less than 1 year",
            "1-2": "1–2 years", "3+": "3+ years",
        }.get(child.get("experience"), child.get("experience") or "Not specified"),
        trialPreference=payload.get("trialPreference") or "No preference given",
        chinesePlacementConsent=consent_label(payload.get("chinesePlacementConsent")),
        mathInterest=payload.get("mathInterest") or "Not answered",
        mathPlacementConsent=consent_label(payload.get("mathPlacementConsent")),
        trialDateLabel=payload.get("trialDateLabel") or payload.get("trialDate") or "TBD",
        notes=payload.get("notes") or "No notes provided.",
        logoUrl=LOGO_URL,
        submittedAt=_format_timestamp(datetime.now(EASTERN).isoformat()),
    )

    subject = ("Hello Chinese | Free Trial — Request Received" if program == "Free Trial"
               else f"Hello Chinese | {program} — Trial Request Received")
    recipients = [r for r in [parent.get("email"), NOTIFY] if r]

    send_email(recipients, html_content, subject)


def send_private_lessons_email(payload):
    with open("templates/private_lessons_inquiry_notification.html", "r", encoding="utf-8") as f:
        html_content = f.read()

    days = payload.get("preferredDays") or []
    enrolled = payload.get("currentlyEnrolled")

    fields = {
        "{{parentName}}": payload.get("parentName") or "",
        "{{email}}": payload.get("email") or "",
        "{{phone}}": payload.get("phone") or "",
        "{{childName}}": payload.get("childName") or "",
        "{{dob}}": payload.get("dob") or "",
        "{{age}}": payload.get("age") or "",
        "{{currentlyEnrolled}}": enrolled.title() if enrolled else "Not answered",
        "{{currentClass}}": payload.get("currentClass") or "—",
        "{{lessonType}}": payload.get("lessonType") or "",
        "{{lessonLength}}": payload.get("lessonLength") or "",
        "{{format}}": payload.get("format") or "No preference",
        "{{preferredDays}}": ", ".join(days) if days else "No preference",
        "{{preferredTime}}": payload.get("preferredTime") or "No preference",
        "{{specificTimes}}": payload.get("specificTimes") or "—",
        "{{experience}}": payload.get("experience") or "Not provided.",
        "{{goals}}": payload.get("goals") or "Not provided.",
        "{{logoUrl}}": LOGO_URL,
        "{{submittedAt}}": _format_timestamp(payload.get("submittedAt")),
    }
    html_content = _receipt_html(html_content, fields)

    program = {
        "Group Class Reinforcement": "In-Person Private Class · Group Class Reinforcement",
        "Standalone One-on-One Chinese": "In-Person Private Class · Chinese",
    }.get(str(payload.get("lessonType")), "In-Person Private Class")
    subject = f"Hello Chinese | {program} — Inquiry Received"
    recipients = [r for r in [payload.get("email"), NOTIFY] if r]

    send_email(recipients, html_content, subject)


def send_sunday_program_email(payload):
    """Expected payload:
    {
      "term": "Spring Term 2027",
      "parent": {"name","email","phone"},
      "children": [
        {"student": {"name","age"}, "levelName", "placementStatus",
         "enrollmentLabel" (or "planName"),
         "schedule": [{"time","label"}],
         "sessionDates": ["2027-01-24", ...],
         "pricing": {"total": 520}}
      ],
      "householdSubtotal", "packageSavings", "siblingDiscount", "householdTotal",
      "payment": {"method": "plan"|"full", "planName",
                  "installments": [{"due","amount"}], "amount"},
      "eventRsvp": {"eventDate","attending","adults","children","total"},
      "policyAcknowledged": bool, "privacy": {"mediaConsent": bool},
      "submittedAt": ISO string
    }
    """
    with open("templates/sunday_program_enrollment_confirmation.html", "r", encoding="utf-8") as f:
        html_content = f.read()

    child_card = """
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="border-line bg-tint" style="border: 1px solid #efe3cf; border-radius: 12px; background-color:#fdf8ef; margin-bottom: 14px;">
<tr><td style="padding: 16px 20px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr>
<td width="30" valign="top" style="padding-right: 10px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td align="center" width="26" height="26" bgcolor="#a72620" style="background-color:#a72620; border-radius: 13px; font-family: Arial, Helvetica, sans-serif; font-size: 13px; font-weight: 700; color: #fffdf8; line-height: 26px;">{index}</td>
</tr></table>
</td>
<td valign="top">
<div class="text-main" style="font-family: Georgia, 'Times New Roman', serif; font-size: 18px; font-weight: 700; color: #20201f; margin-bottom: 4px;">{name}</div>
<div class="text-main" style="font-family: Arial, Helvetica, sans-serif; font-size: 13px; color: #20201f;"><strong>Level:</strong> {levelName}</div>
<div style="font-family: Arial, Helvetica, sans-serif; font-size: 13px; font-style: italic; color: #a72620; margin-top: 2px;">Placement Status: {placementStatus}</div>
</td>
<td align="right" valign="top" class="text-soft" style="font-family: Arial, Helvetica, sans-serif; font-size: 13px; color: #5b5348;">Age: {age}</td>
</tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 12px; border-top: 1px solid #e7d9c2;">
<tr><td style="padding: 10px 0 0 0;">
<div class="text-main" style="font-family: Arial, Helvetica, sans-serif; font-size: 13px; font-weight: 700; color: #20201f;">Enrollment:</div>
<div class="text-soft" style="font-family: Arial, Helvetica, sans-serif; font-size: 13px; line-height: 1.6; color: #5b5348; margin-bottom: 10px;">{enrollmentLabel}</div>
<div class="text-main" style="font-family: Arial, Helvetica, sans-serif; font-size: 13px; font-weight: 700; color: #20201f;">Sunday Schedule:</div>
<div class="text-soft" style="font-family: Arial, Helvetica, sans-serif; font-size: 13px; line-height: 1.6; color: #5b5348; margin-bottom: 10px;">{schedule}</div>
<div class="text-main" style="font-family: Arial, Helvetica, sans-serif; font-size: 13px; font-weight: 700; color: #20201f;">{sessions} Sundays Selected:</div>
<div class="text-soft" style="font-family: Arial, Helvetica, sans-serif; font-size: 13px; line-height: 1.6; color: #5b5348;">{dates}</div>
</td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 12px; border-top: 1px solid #e7d9c2;">
<tr>
<td class="text-main" style="padding: 10px 0 0 0; font-family: Arial, Helvetica, sans-serif; font-size: 13px; font-weight: 700; color: #20201f;">Student Tuition:</td>
<td align="right" style="padding: 10px 0 0 0; font-family: Arial, Helvetica, sans-serif; font-size: 18px; font-weight: 700; color: #a72620;">{price}</td>
</tr>
</table>
</td></tr>
</table>"""

    summary_row = """
<tr>
<td class="border-line" style="padding: 12px 18px; border-bottom: 1px solid #efe3cf;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td class="text-soft" style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; color: #5b5348;">{label}</td>
<td align="right" style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; color: {color};">{value}</td>
</tr></table>
</td>
</tr>"""

    installment_row = """
<tr>
<td class="border-line" style="padding: 11px 18px; border-bottom: 1px solid #efe3cf;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td class="text-soft" style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; color: #5b5348;">{due}</td>
<td align="right" class="text-main" style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; color: #20201f;">{amount}</td>
</tr></table>
</td>
</tr>"""

    event_block = """
<tr>
<td class="bg-card fluid-pad" style="background-color:#fffdf8; padding: 8px 34px 0 34px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="border-line bg-tint" style="border: 1px solid #efe3cf; border-radius: 12px; background-color:#fdf6ec;">
<tr><td style="padding: 18px 22px;">
<div style="font-family: Georgia, 'Times New Roman', serif; font-size: 17px; font-weight: 700; color: #a72620; margin: 0 0 6px 0;">{title}</div>
<div class="text-soft" style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.65; color: #5b5348;">{guests}{note}</div>
</td></tr>
</table>
</td>
</tr>"""

    cards = ""
    for i, c in enumerate(payload.get("children", []), start=1):
        student = c.get("student") or {}
        dates = c.get("sessionDates") or []
        pricing = c.get("pricing") or {}
        cards += child_card.format(
            index=i,
            name=escape(str(student.get("name", ""))),
            age=escape(str(student.get("age", ""))),
            levelName=escape(str(c.get("levelName", ""))),
            placementStatus=escape(str(c.get("placementStatus") or "Pending Review")),
            enrollmentLabel=escape(str(c.get("enrollmentLabel") or c.get("planName") or "")),
            schedule=_schedule_lines(c.get("schedule")),
            sessions=len(dates),
            dates=_group_dates_by_month(dates),
            price=_money(pricing.get("total")),
        )

    parent = payload.get("parent") or {}
    payment = payload.get("payment") or {}
    package_savings = payload.get("packageSavings")
    sibling_discount = payload.get("siblingDiscount")
    # Package savings are already included in the validated subtotal. Show
    # the full tuition first so each deduction appears exactly once.
    standard_tuition = payload["householdSubtotal"] + package_savings
    savings_total = package_savings + sibling_discount

    def _savings_row(label, amount):
        if not amount:
            return ""
        return summary_row.format(
            label=label, value=f"&minus;{_money(amount)}", color="#a72620"
        )

    installments = payment.get("installments") or []
    if payment.get("method") == "plan" and installments:
        plan_line = payment.get("planName") or f"You selected the {len(installments)}-Payment Installment Plan."
        installment_rows = "".join(
            installment_row.format(
                due=escape(str(i.get("due", i.get("label", "")))), amount=_money(i.get("amount"))
            )
            for i in installments
        )
    else:
        plan_line = payment.get("planName") or "You selected to pay in full."
        installment_rows = installment_row.format(
            due="Payment in full selected", amount=_money(payment.get("amount") or payload.get("householdTotal"))
        )

    event = payload.get("eventRsvp") or {}
    event_html = ""
    if event:
        if event.get("attending"):
            guests = _guest_list(event["adults"], event["children"])
            note = "The celebration is free and does not count toward your class sessions or tuition."
        else:
            guests = ""
            note = "Your family has not signed up for the celebration. Your class sessions and tuition are unchanged."
        event_html = event_block.format(
            title="February 7, 2027 — Free Chinese New Year Celebration", guests=guests, note=note
        )

    fields = {
        "{{children_cards}}": cards,
        "{{term}}": payload.get("term") or "Spring Term 2027",
        "{{standardTuition}}": _money(standard_tuition),
        "{{packageSavingsRow}}": _savings_row("Package Savings", package_savings),
        "{{siblingDiscountRow}}": _savings_row("Sibling Discount", sibling_discount),
        "{{paymentPlanLine}}": plan_line,
        "{{installment_rows}}": installment_rows,
        "{{eventRsvpBlock}}": event_html,
        "{{householdTotal}}": _money(payload.get("householdTotal")),
        "{{householdSavings}}": _money(savings_total) or "$0",
        "{{parentName}}": parent.get("name") or "",
        "{{parentEmail}}": parent.get("email") or "",
        "{{parentPhone}}": parent.get("phone") or "",
        "{{policyAcknowledged}}": "Accepted" if payload.get("policyAcknowledged") else "Not accepted",
        "{{mediaConsent}}": "Granted" if (payload.get("privacy") or {}).get("mediaConsent") is True else "Declined",
        "{{logoUrl}}": LOGO_URL,
        "{{submittedAt}}": _format_timestamp(payload.get("submittedAt")),
    }
    html_content = _receipt_html(html_content, fields, html_fields={
        "{{children_cards}}", "{{packageSavingsRow}}", "{{siblingDiscountRow}}",
        "{{installment_rows}}", "{{eventRsvpBlock}}",
    })

    subject = "Hello Chinese | Sunday Program — Enrollment Received"
    recipients = [r for r in [parent.get("email"), NOTIFY] if r]

    send_email(recipients, html_content, subject)
