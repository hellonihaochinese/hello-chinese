import hashlib
import json
import secrets
import logging
import os
from datetime import datetime, timezone

from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

from services.discovery import SOURCES
from services.trial_interest import consent_label

logger = logging.getLogger(__name__)

SCOPES = ["https://www.googleapis.com/auth/spreadsheets"]
SHEET_ID = os.getenv("SHEET_ID")

SUNDAY_TAB = "Sunday Enrollment"
SATURDAY_TAB = "Saturday Interest List"
PRIVATE_TAB = "Private Lessons Inquiries"
FREE_TRIAL_TAB = "Free Trial Requests"
EVENT_TAB = "Spring 2027 Event RSVP"
EVENT_HEADERS = ["Submitted At", "Term", "Parent Name", "Parent Email", "Event Date",
                 "Attending", "Adults", "Children", "Total Attendees"]
EVENT_FORM_HEADERS = ["Parent Phone", "Child Details (Name | Grade | Age)",
                      "Enrolled (Self-Reported)", "Admission Due (USD)", "Source"]

SUNDAY_HEADERS = [
    "Submitted At", "Language",
    "Parent Name", "Parent Email", "Parent Phone", "Parent Notes",
    "Child #", "Children In Household",
    "Student Name", "Date of Birth", "Student Age", "Grade", "School",
    "Chinese Background", "Level", "Placement Status",
    "Package", "Sunday Schedule", "Sessions Selected", "Session Dates",
    "Student Tuition",
    "Household Subtotal", "Package Savings", "Sibling Discount", "Extra Bonus",
    "Coupon Code", "Coupon Discount", "Household Total", "Household Savings",
    "Payment Method", "Installments",
    "Media Consent", "Terms Accepted", "Terms Version",
]

SATURDAY_HEADERS = [
    "Submitted At", "Parent Name", "Email",
    "Child Age / Grade", "Program Interest", "Preferred Time", "Comments",
]

PRIVATE_HEADERS = [
    "Submitted At", "Parent Name", "Email", "Phone",
    "Child Name", "Date of Birth", "Age",
    "Currently Enrolled", "Current Class",
    "Lesson Type", "Lesson Length", "Format",
    "Preferred Days", "Preferred Time", "Specific Times",
    "Experience", "Goals",
]

LEGACY_TRIAL_HEADERS = [
    "Submitted At", "Parent Name", "Parent Email", "Parent Phone",
    "Child Name", "Child Age", "Experience",
    "Trial Preference", "Math Interest", "Trial Date", "Notes",
]
FREE_TRIAL_HEADERS = LEGACY_TRIAL_HEADERS + [
    "Grade", "Chinese Placement Consent", "Math Placement Consent",
]

# A–N remain compatible with pre-referral records (including undated trials).
DISCOVERY_HEADERS = ["How did you hear about Hello Chinese?", "Referring parent or student", "Other source"]

# payload sends a short key; the sheet should read like the form did.
BACKGROUND_LABELS = {
    "home": "Speaks Chinese at home",
    "some": "Some exposure",
    "none": "No prior exposure",
}


def _sheets():
    """None when creds are missing, so a bad deploy logs instead of 500ing."""
    raw = os.getenv("GOOGLE_SERVICE_ACCOUNT_JSON")
    if not raw or not SHEET_ID:
        logger.warning("Sheets skipped: GOOGLE_SERVICE_ACCOUNT_JSON or SHEET_ID unset")
        return None
    creds = service_account.Credentials.from_service_account_info(
        json.loads(raw), scopes=SCOPES
    )
    return build("sheets", "v4", credentials=creds, cache_discovery=False).spreadsheets()


def _num(value):
    """Raw numbers keep the money columns summable in Sheets."""
    try:
        return float(value)
    except (TypeError, ValueError):
        return ""


def _text(value):
    """Leading apostrophe stops Sheets parsing a version string like
    '2026-08-16' into a date serial."""
    return f"'{value}" if value else ""


def _schedule(blocks):
    parts = [
        f"{(b.get('time') or '').strip()} {(b.get('label') or '').strip()}".strip()
        for b in blocks or []
    ]
    return " | ".join(p for p in parts if p)


def _installments(payment):
    return " | ".join(
        f"{r.get('due', '')}: ${r.get('amount', '')}"
        for r in payment.get("installments") or []
    )


def _ensure_tab(sheets, tab):
    """Creates the tab when it is missing, so a fresh sheet needs no setup and a
    renamed tab does not silently 400."""
    meta = sheets.get(spreadsheetId=SHEET_ID, fields="sheets.properties.title").execute()
    titles = [s["properties"]["title"] for s in meta.get("sheets", [])]
    if tab not in titles:
        properties = {"title": tab}
        if tab == SUNDAY_TAB:
            properties["gridProperties"] = {"columnCount": len(SUNDAY_HEADERS)}
        sheets.batchUpdate(
            spreadsheetId=SHEET_ID,
            body={"requests": [{"addSheet": {"properties": properties}}]},
        ).execute()
        logger.info("Sheets: created tab %s", tab)


def _ensure_headers(sheets, tab, headers):
    got = sheets.values().get(
        spreadsheetId=SHEET_ID, range=f"'{tab}'!A1:A1"
    ).execute()
    if not got.get("values"):
        sheets.values().update(
            spreadsheetId=SHEET_ID,
            range=f"'{tab}'!A1",
            valueInputOption="RAW",
            body={"values": [headers]},
        ).execute()


def _append(sheets, tab, headers, rows, *, raw=False):
    _ensure_tab(sheets, tab)
    _ensure_headers(sheets, tab, headers)
    sheets.values().append(
        spreadsheetId=SHEET_ID,
        range=f"'{tab}'!A1",
        valueInputOption="RAW" if raw else "USER_ENTERED",
        insertDataOption="INSERT_ROWS",
        body={"values": rows},
    ).execute()


def _append_sunday_and_event(sheets, rows, event_row, key):
    """Append both sets of rows in one atomic Sheets batch, rather than risk
    recording tuition but losing the accompanying family RSVP."""
    for tab, headers in ((SUNDAY_TAB, SUNDAY_HEADERS), (EVENT_TAB, EVENT_HEADERS)):
        _ensure_tab(sheets, tab)
        _ensure_headers(sheets, tab, headers)

    def status():
        meta = sheets.get(
            spreadsheetId=SHEET_ID,
            fields="sheets(properties(sheetId,title)),namedRanges(namedRangeId,name)",
        ).execute()
        ids = {s["properties"]["title"]: s["properties"]["sheetId"] for s in meta["sheets"]}
        saved = next((r["name"] for r in meta.get("namedRanges", [])
                      if r["namedRangeId"] == key), None)
        return ids, saved

    ids, existing = status()
    if existing:
        return False

    def cell(value):
        if isinstance(value, (int, float)) and not isinstance(value, bool):
            return {"userEnteredValue": {"numberValue": value}}
        return {"userEnteredValue": {"stringValue": "" if value is None else str(value)}}
    requests = [
        {"appendCells": {"sheetId": ids[tab],
                         "rows": [{"values": [cell(v) for v in row]} for row in tab_rows],
                         "fields": "userEnteredValue"}}
        for tab, tab_rows in ((SUNDAY_TAB, rows), (EVENT_TAB, [event_row]))
    ]
    # The unique retry marker and both sets of rows are one atomic commit.
    reference = "HC_SUNDAY_" + secrets.token_hex(12)
    requests.append({"addNamedRange": {"namedRange": {
        "namedRangeId": key, "name": reference,
        "range": {"sheetId": ids[SUNDAY_TAB], "startRowIndex": 0, "endRowIndex": 1,
                  "startColumnIndex": 0, "endColumnIndex": 1},
    }}})
    try:
        sheets.batchUpdate(spreadsheetId=SHEET_ID, body={"requests": requests}).execute()
    except Exception:
        # A concurrent submission may have won, or only our response was lost.
        _, saved = status()
        if not saved:
            raise
        return saved == reference
    return True


def append_event_registration(payload):
    """Save one standalone RSVP. An existing Yes needs staff review, not an overwrite."""
    sheets = _sheets()
    if not sheets:
        raise RuntimeError("Google Sheets credentials or spreadsheet ID missing.")
    _ensure_tab(sheets, EVENT_TAB)
    values = sheets.values()
    headers, responses = values.batchGet(
        spreadsheetId=SHEET_ID, ranges=[f"'{EVENT_TAB}'!A1:N1", f"'{EVENT_TAB}'!C2:F"],
    ).execute()["valueRanges"]

    parent = payload["parent"]
    for row in responses.get("values", []):
        if (len(row) == 4 and row[2] == payload["eventDate"] and row[3] == "Yes"
                and str(row[0]).strip().casefold() == parent["name"].casefold()
                and str(row[1]).strip().casefold() == parent["email"].casefold()):
            return False

    # Sunday enrollment uses columns A–I. Extend the existing sheet in place,
    # preserving historical rows and refusing to overwrite unrelated columns.
    current = (headers.get("values") or [[]])[0]
    expected = EVENT_HEADERS + EVENT_FORM_HEADERS
    if current not in ([], EVENT_HEADERS, expected):
        raise RuntimeError("Unexpected event RSVP column headers.")
    if current != expected:
        start = "J1" if current else "A1"
        values.update(
            spreadsheetId=SHEET_ID, range=f"'{EVENT_TAB}'!{start}",
            valueInputOption="RAW", body={"values": [expected[len(current):]]},
        ).execute()

    children = payload["children"]
    details = "\n".join(f"{i}. {c['name']} | {c['grade']} | {c['age']}"
                        for i, c in enumerate(children, 1))
    row = [
        datetime.now(timezone.utc).isoformat(), payload["term"], parent["name"],
        parent["email"], payload["eventDate"], "Yes", payload["adults"],
        len(children), payload["adults"] + len(children), parent["phone"], details,
        "Yes" if payload["enrolled"] else "No", payload["admissionDue"], "Event form",
    ]
    values.append(
        spreadsheetId=SHEET_ID, range=f"'{EVENT_TAB}'!A:N", valueInputOption="RAW",
        insertDataOption="INSERT_ROWS", body={"values": [row]},
    ).execute()
    return True


def append_sunday_registration(payload):
    """One row per child; parent, household and payment repeat on every row so
    a single row reads on its own."""
    sheets = _sheets()
    if not sheets:
        raise RuntimeError("Google Sheets credentials or spreadsheet ID missing.")

    parent = payload.get("parent") or {}
    payment = payload.get("payment") or {}
    privacy = payload.get("privacy") or {}
    children = payload.get("children") or []
    if not children:
        return

    household = [
        _num(payload.get("householdSubtotal")),
        _num(payload.get("packageSavings")),
        _num(payload.get("siblingDiscount")),
        # Keep the three retired columns aligned with historical rows.
        0, "", 0,
        _num(payload.get("householdTotal")),
        _num(payload.get("householdSavings")),
        payment.get("method", ""),
        _installments(payment),
        "Yes" if privacy.get("mediaConsent") else "No",
        "Yes" if payload.get("termsAccepted") else "No",
        payload.get("termsVersion") or "",
    ]

    rows = []
    for i, child in enumerate(children, start=1):
        student = child.get("student") or {}
        dates = child.get("sessionDates") or []
        pricing = child.get("pricing") or {}
        background = student.get("background") or ""
        rows.append([
            payload.get("submittedAt", ""),
            payload.get("language", ""),
            parent.get("name", ""),
            parent.get("email", ""),
            parent.get("phone", ""),
            parent.get("notes", ""),
            i,
            len(children),
            student.get("name", ""),
            student.get("dob", ""),
            student.get("age", ""),
            student.get("grade", ""),
            student.get("school", ""),
            BACKGROUND_LABELS.get(background, background),
            child.get("levelName", ""),
            child.get("placementStatus") or "Pending Review",
            child.get("enrollmentLabel") or child.get("planName") or "",
            _schedule(child.get("schedule")),
            len(dates),
            ", ".join(dates),
            _num(pricing.get("total")),
        ] + household)

    event = payload["eventRsvp"]
    event_row = [payload.get("submittedAt", ""), payload.get("term", ""),
                 parent.get("name", ""), parent.get("email", ""),
                 event["eventDate"], "Yes" if event["attending"] else "No",
                 event["adults"], event["children"], event["total"]]
    # The same draft can be retried in a different language. Use ISO due
    # dates rather than translated labels, keeping financial choices distinct.
    attempt = dict(payload)
    attempt.pop("language", None)
    if payment.get("method") == "plan":
        attempt["payment"] = {"method": "plan", "installments": [
            [item.get("iso") or item.get("due"), item["amount"]]
            for item in payment["installments"]
        ]}
    receipt = json.dumps(attempt, sort_keys=True, separators=(",", ":")).encode()
    key = "hc_sunday_" + hashlib.sha256(receipt).hexdigest()
    return _append_sunday_and_event(sheets, rows, event_row, key)


def append_saturday_interest(payload):
    """One row per interest-list submission."""
    sheets = _sheets()
    if not sheets:
        return

    row = [
        payload.get("submittedAt", ""),
        payload.get("parentName", ""),
        payload.get("email", ""),
        payload.get("childAgeGrade", ""),
        payload.get("programInterest", ""),
        payload.get("preferredTime") or "No preference given",
        payload.get("comments") or "",
    ]
    _append(sheets, SATURDAY_TAB, SATURDAY_HEADERS, [row])
    logger.info("Sheets: Saturday interest row for %s", payload.get("email"))


def append_private_lessons(payload):
    """One row per inquiry."""
    sheets = _sheets()
    if not sheets:
        return

    days = payload.get("preferredDays") or []
    row = [
        payload.get("submittedAt", ""),
        payload.get("parentName", ""),
        payload.get("email", ""),
        payload.get("phone", ""),
        payload.get("childName", ""),
        payload.get("dob", ""),
        payload.get("age", ""),
        payload.get("currentlyEnrolled") or "",
        payload.get("currentClass") or "",
        payload.get("lessonType", ""),
        payload.get("lessonLength", ""),
        payload.get("format") or "",
        ", ".join(days) if isinstance(days, list) else (days or ""),
        payload.get("preferredTime") or "",
        payload.get("specificTimes") or "",
        payload.get("experience") or "",
        payload.get("goals") or "",
    ]
    _append(sheets, PRIVATE_TAB, PRIVATE_HEADERS, [row])
    logger.info("Sheets: private lesson row for %s", payload.get("email"))


def _read_trial_cells(values, cells):
    return values.get(
        spreadsheetId=SHEET_ID, range=f"'{FREE_TRIAL_TAB}'!{cells}",
        valueRenderOption="FORMULA",
    ).execute().get("values", [])


def _trial_headers(sheets, values, discovery):
    if not discovery:
        _ensure_tab(sheets, FREE_TRIAL_TAB)
        return (_read_trial_cells(values, "A1:N1") or [[]])[0]
    # A successful header read also confirms the tab exists. Only a missing
    # range needs the slower metadata check. Never retry a write here.
    try:
        headers = _read_trial_cells(values, "A1:Q1")
    except HttpError as exc:
        if exc.resp.status != 400:
            raise
        _ensure_tab(sheets, FREE_TRIAL_TAB)
        headers = _read_trial_cells(values, "A1:Q1")
    return (headers or [[]])[0]


def _ensure_trial_headers(values, current):
    """Only extend the known A–K layout. Do not relabel existing staff data."""
    # A combined read pads empty L–N cells when staff have filled O–Q.
    while current and current[-1] == "":
        current.pop()
    if current == FREE_TRIAL_HEADERS:
        return
    if current not in ([], LEGACY_TRIAL_HEADERS):
        raise RuntimeError("Unexpected free trial headers.")
    start = "L" if current else "A"
    if _read_trial_cells(values, f"{start}2:N"):
        raise RuntimeError("Free trial columns already contain unlabelled data.")
    values.update(
        spreadsheetId=SHEET_ID, range=f"'{FREE_TRIAL_TAB}'!{start}1:N1",
        valueInputOption="RAW", body={"values": [FREE_TRIAL_HEADERS[len(current):]]},
    ).execute()


def _append_discovery(values, row, discovery, header):
    # These columns are appended only after checking for conflicting staff data.
    fields = [SOURCES[discovery["source"]], discovery.get("referrerName", ""), discovery.get("other", "")]
    if header != DISCOVERY_HEADERS:
        if header or _read_trial_cells(values, "O2:Q"):
            # Preserve the source as text for manual review in a customized workbook.
            row[10] = "[Staff review] Trial source: " + " | ".join(fields) + "\n[Parent] " + row[10]
            return "N"
        values.update(
            spreadsheetId=SHEET_ID, range=f"'{FREE_TRIAL_TAB}'!O1:Q1",
            valueInputOption="RAW", body={"values": [DISCOVERY_HEADERS]},
        ).execute()
    row.extend(fields)
    return "Q"


def append_free_trial(payload):
    """One row per trial request. This form sends no submittedAt, so the row is
    stamped on arrival."""
    sheets = _sheets()
    if not sheets:
        raise RuntimeError("No trial spreadsheet connection.")

    parent = payload.get("parent") or {}
    child = payload.get("child") or {}
    row = [
        payload.get("submittedAt") or datetime.now(timezone.utc).isoformat(),
        parent.get("name", ""),
        parent.get("email", ""),
        parent.get("phone", ""),
        child.get("name", ""),
        child.get("age", ""),
        child.get("experience") or "",
        payload.get("trialPreference") or "",
        payload.get("mathInterest") or "",
        payload.get("trialDateLabel") or payload.get("trialDate") or "",
        payload.get("notes") or "",
    ]
    undated = payload["type"] == "trial-interest"
    if undated and not payload.get("discovery"):
        # Legacy undated clients still write only A–K.
        _append(sheets, FREE_TRIAL_TAB, LEGACY_TRIAL_HEADERS, [row], raw=True)
        return

    row.extend(["", "", ""] if undated else [
        child["grade"], consent_label(payload["chinesePlacementConsent"]),
        consent_label(payload["mathPlacementConsent"] if payload["mathInterest"] == "Yes" else None),
    ])
    values = sheets.values()
    discovery = payload.get("discovery")
    headers = _trial_headers(sheets, values, discovery)
    split = len(FREE_TRIAL_HEADERS)
    _ensure_trial_headers(values, headers[:split])
    end = _append_discovery(values, row, discovery, headers[split:]) if discovery else "N"
    values.append(
        spreadsheetId=SHEET_ID, range=f"'{FREE_TRIAL_TAB}'!A:{end}", valueInputOption="RAW",
        insertDataOption="INSERT_ROWS", body={"values": [row]},
    ).execute()
