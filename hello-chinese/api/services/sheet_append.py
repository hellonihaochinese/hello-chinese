"""Append one form submission and its retry marker in a single Sheets batch."""
from secrets import token_hex

from services import sheets_service


class RequestConflict(ValueError):
    """A previous submission used the same request ID with different data."""


def _row(values):
    # Text, including a leading '=' in a question, is never interpreted as a formula.
    return {"values": [{"userEnteredValue": {"numberValue": v} if type(v) in (int, float)
                        else {"stringValue": v}} for v in values]}


def append_once(*, tab, headers, values, key, prefix, fingerprint=None):
    """Return True for a new entry, False for an acknowledged retry."""
    if len(values) != len(headers):
        raise ValueError("Incorrect number of columns.")
    sheet = sheets_service._sheets()
    if not sheet:
        raise RuntimeError("Sheet storage unavailable.")
    workbook = sheets_service.SHEET_ID
    if fingerprint:
        prefix += fingerprint + "_"

    def status():
        meta = sheet.get(
            spreadsheetId=workbook,
            fields="sheets(properties(sheetId,title)),namedRanges(namedRangeId,name)",
        ).execute()
        tab_id = next((s["properties"]["sheetId"] for s in meta["sheets"]
                       if s["properties"]["title"] == tab), None)
        saved = next((r["name"] for r in meta.get("namedRanges", [])
                      if r["namedRangeId"] == key), None)
        if saved and fingerprint and not saved.startswith(prefix):
            raise RequestConflict("Request ID already used.")
        return tab_id, saved

    tab_id, existing = status()
    if existing:
        return False
    if tab_id is None:
        try:
            result = sheet.batchUpdate(spreadsheetId=workbook, body={"requests": [
                {"addSheet": {"properties": {"title": tab, "gridProperties": {"frozenRowCount": 1}}}}
            ]}).execute()
            tab_id = result["replies"][0]["addSheet"]["properties"]["sheetId"]
        except Exception:
            # A concurrent first inquiry may already have created this tab.
            tab_id, existing = status()
            if tab_id is None:
                raise
            if existing:
                return False

    rows = sheet.values().get(spreadsheetId=workbook, range=f"'{tab}'!1:1").execute().get("values")
    if rows and rows[0][:len(headers)] != headers:
        raise RuntimeError("Unexpected sheet columns.")

    # Sheets commits the unique named range and row atomically. Concurrent
    # requests with one key cannot both append or both trigger notifications.
    reference = prefix + token_hex(12)
    requests = [{"addNamedRange": {"namedRange": {
        "namedRangeId": key, "name": reference,
        "range": {"sheetId": tab_id, "startRowIndex": 0, "endRowIndex": 1,
                  "startColumnIndex": 0, "endColumnIndex": 1},
    }}}]
    if not rows:
        requests.append({"updateCells": {
            "start": {"sheetId": tab_id, "rowIndex": 0, "columnIndex": 0},
            "rows": [_row(headers + ["Follow-up"])], "fields": "userEnteredValue",
        }})
    row = _row(values)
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
