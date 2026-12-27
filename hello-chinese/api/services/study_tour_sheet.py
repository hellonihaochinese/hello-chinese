"""One entry per contact email in the Summer 2027 interest list."""
from hashlib import sha256
from secrets import token_hex

from services import sheets_service

TAB = "China Study Tour 2027"
HEADERS = ["Submitted At (UTC)", "Contact Name", "Email", "Adults", "Children", "Notes", "Language"]


def _row(values):
    # Text, including a leading '=' in a question, is never interpreted as a formula.
    return {"values": [{"userEnteredValue": {"numberValue": v} if type(v) is int
                        else {"stringValue": v}} for v in values]}


def save_tour_interest(contact):
    sheet = sheets_service._sheets()
    if not sheet:
        raise RuntimeError("Study tour storage unavailable.")
    workbook = sheets_service.SHEET_ID
    key = "hc_tour_2027_" + sha256(contact["email"].casefold().encode()).hexdigest()

    def status():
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
        return False
    if tab_id is None:
        try:
            result = sheet.batchUpdate(spreadsheetId=workbook, body={"requests": [
                {"addSheet": {"properties": {"title": TAB, "gridProperties": {"frozenRowCount": 1}}}}
            ]}).execute()
            tab_id = result["replies"][0]["addSheet"]["properties"]["sheetId"]
        except Exception:
            # A concurrent first inquiry may already have created this tab.
            tab_id, existing = status()
            if tab_id is None:
                raise
            if existing:
                return False

    rows = sheet.values().get(spreadsheetId=workbook, range=f"'{TAB}'!A1:H1").execute().get("values")
    if rows and rows[0][:len(HEADERS)] != HEADERS:
        raise RuntimeError("Unexpected study tour sheet columns.")

    # Sheets commits the unique named range and row atomically. Concurrent
    # requests for one email cannot both append or both trigger notifications.
    reference = "HC_TOUR_" + token_hex(12)
    requests = [{"addNamedRange": {"namedRange": {
        "namedRangeId": key, "name": reference,
        "range": {"sheetId": tab_id, "startRowIndex": 0, "endRowIndex": 1,
                  "startColumnIndex": 0, "endColumnIndex": 1},
    }}}]
    if not rows:
        requests.append({"updateCells": {
            "start": {"sheetId": tab_id, "rowIndex": 0, "columnIndex": 0},
            "rows": [_row(HEADERS + ["Follow-up"])], "fields": "userEnteredValue",
        }})
    row = _row([contact[k] for k in ("submittedAt", "name", "email", "adults", "children", "notes", "language")])
    requests.append({"appendCells": {"sheetId": tab_id, "rows": [row], "fields": "userEnteredValue"}})
    try:
        sheet.batchUpdate(spreadsheetId=workbook, body={"requests": requests}).execute()
    except Exception:
        # Resolve a competing write or a timeout after our own successful save.
        _, saved = status()
        if not saved:
            raise
        return saved == reference
    return True
