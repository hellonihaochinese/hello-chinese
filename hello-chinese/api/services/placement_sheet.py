"""Save one Spring Placement RSVP per child and session in the shared workbook."""
import hashlib
import secrets
import unicodedata
from contextlib import contextmanager
from time import sleep

from services import sheets_service
from services.placement import SLOT_LABELS, YEARS_LABELS

TAB = "Spring Placement 2027"
HEADERS = [
    "Submitted At (UTC)", "Date", "Session (ET)", "Parent Name", "Email", "Child Name",
    "Age", "Family Type", "School", "Grade", "Studied Chinese", "Chinese Learning",
    "Current Program", "Math Placement", "Math Grade", "Language", "RSVP Reference",
]
STAFF_COLUMNS = ["Checked In", "Chinese Placement", "Math Placement Result"]


class PlacementStorageError(RuntimeError):
    """Only expose a fixed step and numeric provider status to the log."""

    def __init__(self, step, cause=None):
        super().__init__(step)
        self.step = step
        status = getattr(getattr(cause, "resp", None), "status", None)
        self.status = status if isinstance(status, int) else None
        self.transient = (isinstance(cause, (TimeoutError, ConnectionError)) or
                          self.status in (408, 429, 500, 502, 503, 504))


@contextmanager
def _step(name):
    try:
        yield
    except Exception as exc:
        raise PlacementStorageError(name, exc) from exc


def _reservation_id(data):
    # Stable across workers and deploys. The workbook's range IDs contain no names or emails.
    child = " ".join(unicodedata.normalize("NFKC", data["childName"]).casefold().split())
    values = (data["date"], data["slot"], data["email"].casefold(), child)
    return "hc_placement_" + hashlib.sha256("\n".join(values).encode()).hexdigest()


def _cells(values):
    # Explicit stringValue keeps names and schools starting with =, +, etc. as text.
    return {"values": [{"userEnteredValue": {"numberValue": v} if type(v) in (int, float)
                        else {"stringValue": v}} for v in values]}


def _placement_row(data, reference):
    yes_no = {True: "Yes", False: "No", None: ""}
    return _cells([
        data["submittedAt"], data["date"], SLOT_LABELS[data["slot"]],
        data["parentName"], data["email"], data["childName"], data["age"],
        data["familyType"], data.get("school", ""), data.get("grade", ""),
        yes_no[data.get("studiedChinese")], YEARS_LABELS.get(data.get("chineseYears"), ""),
        data.get("program", ""), yes_no[data["math"]], data.get("mathGrade", ""),
        data["language"], reference,
    ])


def append_placement_registration(data):
    """True for a new save, False for a duplicate. Errors never imply success."""
    # Reuse BOTH identifiers across one transient retry. The second attempt
    # checks for a committed row first, even if the first response was lost.
    key = _reservation_id(data)
    reference = "HC_RSVP_" + secrets.token_hex(12)
    try:
        return _save(data, key, reference)
    except PlacementStorageError as exc:
        if not exc.transient:
            raise
    sleep(1)
    return _save(data, key, reference)


def _save(data, key, reference):
    with _step("connect"):
        sheet = sheets_service._sheets()
        if not sheet:
            raise RuntimeError("Placement storage unavailable.")
    workbook = sheets_service.SHEET_ID

    def status():
        with _step("lookup"):
            meta = sheet.get(
                spreadsheetId=workbook,
                fields="sheets(properties(sheetId,title)),namedRanges(namedRangeId,name)",
            ).execute()
            tab_id = next((s["properties"]["sheetId"] for s in meta["sheets"]
                           if s["properties"]["title"] == TAB), None)
            saved = next((r["name"] for r in meta.get("namedRanges", [])
                          if r["namedRangeId"] == key), None)
            return tab_id, saved

    tab_id, existing = status()
    if existing:
        return existing == reference
    if tab_id is None:
        try:
            result = sheet.batchUpdate(spreadsheetId=workbook, body={"requests": [
                {"addSheet": {"properties": {"title": TAB, "gridProperties": {"frozenRowCount": 1}}}}
            ]}).execute()
            tab_id = result["replies"][0]["addSheet"]["properties"]["sheetId"]
        except Exception as exc:
            # A second worker may have created the tab between GET and addSheet.
            tab_id, existing = status()
            if existing:
                return existing == reference
            if tab_id is None:
                raise PlacementStorageError("create_tab", exc) from exc

    with _step("read_header"):
        rows = sheet.values().get(spreadsheetId=workbook, range=f"'{TAB}'!A1:T1").execute().get("values")
    if rows and rows[0][:len(HEADERS)] != HEADERS:
        raise PlacementStorageError("header_mismatch")

    # A deterministic namedRangeId is unique across the workbook. Sheets rejects
    # an existing ID and commits the marker and row atomically, even for two
    # simultaneous submissions. The name identifies this particular write.
    requests = [{"addNamedRange": {"namedRange": {
        "namedRangeId": key, "name": reference,
        "range": {"sheetId": tab_id, "startRowIndex": 0, "endRowIndex": 1,
                  "startColumnIndex": 0, "endColumnIndex": 1},
    }}}]
    if not rows:
        requests += [
            {"updateCells": {
                "start": {"sheetId": tab_id, "rowIndex": 0, "columnIndex": 0},
                "rows": [_cells(HEADERS + STAFF_COLUMNS)], "fields": "userEnteredValue",
            }},
            {"setBasicFilter": {"filter": {"range": {
                "sheetId": tab_id, "startRowIndex": 0, "startColumnIndex": 0,
                "endColumnIndex": len(HEADERS + STAFF_COLUMNS),
            }}}},
        ]
    requests.append({"appendCells": {
        "sheetId": tab_id, "rows": [_placement_row(data, reference)], "fields": "userEnteredValue",
    }})
    try:
        sheet.batchUpdate(spreadsheetId=workbook, body={"requests": requests}).execute()
    except Exception as exc:
        # Distinguish a racing duplicate from our own successful but timed-out
        # request. Only the owner of the saved reference sends the two emails.
        _, saved = status()
        if not saved:
            raise PlacementStorageError("write", exc) from exc
        return saved == reference
    return True
