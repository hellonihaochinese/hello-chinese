"""Placement API and storage contract. Sheets and Resend are always mocked."""
import os
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

with patch.dict(os.environ, {"RESEND_API_KEY": "local-test"}):
    from api import app

from services.placement import PlacementClosed, normalize_placement
from services.placement_sheet import HEADERS, TAB

NOW = datetime(2026, 12, 24, 12, tzinfo=timezone.utc)
ENDPOINT = "/placement-rsvp"


def family(**changes):
    return {
        "date": "2027-01-10", "slot": "09:00", "language": "en",
        "parentName": "Test Adult", "email": "family@example.org",
        "childName": "Test Child", "age": 6.5, "familyType": "new",
        "school": "DC School", "grade": "Grade 1", "studiedChinese": True,
        "chineseYears": "1-2", "math": True, "mathGrade": "Grade 2",
    } | changes


def snapshot(*markers):
    return {"sheets": [{"properties": {"title": TAB, "sheetId": 7}}],
            "namedRanges": list(markers)}


class PlacementTest(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        self.enterContext(patch.dict(os.environ, {
            "APP_ENV": "testing", "FRONTEND_URL": "", "PLACEMENT_ENABLED": "true",
        }))
        self.enterContext(patch("api.normalize_placement", side_effect=lambda d: normalize_placement(d, NOW)))
        self.delivery = self.enterContext(patch("resend.Emails.send"))
        self.provider = self.enterContext(patch("services.sheets_service._sheets"))
        self.sleep = self.enterContext(patch("services.placement_sheet.sleep"))
        self.sheet = self.provider.return_value
        self.lookup = self.sheet.get.return_value.execute
        self.lookup.return_value = snapshot()
        self.headers = self.sheet.values.return_value.get.return_value.execute
        self.headers.return_value = {"values": [HEADERS]}
        self.batch = self.sheet.batchUpdate

    def post(self, **changes):
        return self.client.post(ENDPOINT, json=family(**changes))

    def requests(self):
        return self.batch.call_args.kwargs["body"]["requests"]

    def row(self):
        cells = self.requests()[-1]["appendCells"]["rows"][0]["values"]
        return [next(iter(c["userEnteredValue"].values())) for c in cells]

    def test_five_slots_close_at_eastern_start(self):
        for day, hours in ((10, (9, 10, 11)), (17, (9, 10))):
            for hour in hours:
                data = family(date=f"2027-01-{day}", slot=f"{hour:02}:00")
                start = datetime(2027, 1, day, hour + 5, tzinfo=timezone.utc)
                normalize_placement(data, start - timedelta(seconds=1))
                with self.assertRaises(PlacementClosed):
                    normalize_placement(data, start)
        with patch.dict(os.environ, {"PLACEMENT_ENABLED": "false"}):
            self.assertEqual(self.post().status_code, 410)
        self.provider.assert_not_called()
        self.delivery.assert_not_called()

    def test_invalid_requests_do_not_write(self):
        for key in family():
            data = family()
            del data[key]
            with self.subTest(missing=key):
                self.assertEqual(self.client.post(ENDPOINT, json=data).status_code, 400)
        for fields in [
            {"date": "2027-01-17", "slot": "11:00"}, {"date": []}, {"slot": "9:00"},
            {"language": "fr"}, {"age": 1}, {"age": 14}, {"age": True}, {"age": float("nan")},
            {"parentName": "  "}, {"email": "a..b@example.org"}, {"email": "bad@host"},
            {"email": "bad\nbcc@example.com"}, {"school": "x" * 101}, {"grade": "K"},
            {"studiedChinese": "yes"}, {"chineseYears": []}, {"math": 0}, {"mathGrade": "Grade 7"},
            {"familyType": "returning"}, {"familyType": "returning", "program": "Step-In 2"},
        ]:
            with self.subTest(fields=fields):
                self.assertEqual(self.post(**fields).status_code, 400)
        self.assertEqual(self.client.post(ENDPOINT, json=[]).status_code, 400)
        self.provider.assert_not_called()
        self.delivery.assert_not_called()

    def test_active_fields_only_and_separate_math_grade(self):
        data = normalize_placement(family(program="Step-Up", submittedAt="forged"), NOW)
        self.assertNotIn("program", data)
        self.assertEqual(data["submittedAt"], NOW.isoformat())
        self.assertNotIn("chineseYears", normalize_placement(family(studiedChinese=False), NOW))
        for program in ("Step-In", "Step-Up", "Step-Beyond"):
            data = normalize_placement(family(familyType="returning", program=program, math=False), NOW)
            for key in ("school", "grade", "studiedChinese", "chineseYears", "mathGrade"):
                self.assertNotIn(key, data)
        self.post(familyType="returning", program="Step-In")
        self.assertEqual(self.row()[7:15], ["returning", "", "", "", "", "Step-In", "Yes", "Grade 2"])

    def test_new_tab_filter_and_raw_values(self):
        self.lookup.return_value = {"sheets": []}
        self.headers.return_value = {}
        self.batch.return_value.execute.return_value = {
            "replies": [{"addSheet": {"properties": {"sheetId": 7}}}],
        }
        result = self.post(parentName="=1+2", program="Step-In")
        self.assertEqual(result.json, {
            "success": True, "duplicate": False, "emailSent": True, "teamNotified": True,
        })
        self.assertEqual(self.delivery.call_count, 2)
        marker, header, filters, append = self.requests()
        self.assertEqual(header["updateCells"]["start"]["sheetId"], 7)
        self.assertIn("setBasicFilter", filters)
        self.assertEqual(self.row()[:16], [
            NOW.isoformat(), "2027-01-10", "9:00–10:00 AM", "=1+2", "family@example.org",
            "Test Child", 6.5, "new", "DC School", "Grade 1", "Yes", "1–2 years",
            "", "Yes", "Grade 2", "en",
        ])
        self.assertEqual(self.row()[16], marker["addNamedRange"]["namedRange"]["name"])
        cell = append["appendCells"]["rows"][0]["values"][3]
        self.assertEqual(cell["userEnteredValue"], {"stringValue": "=1+2"})

    def test_normalized_duplicate_across_workers_distinct_sibling_and_session(self):
        self.post()
        marker = self.requests()[0]["addNamedRange"]["namedRange"]
        self.lookup.return_value = snapshot(marker)
        repeat = self.post(email="FAMILY@example.org", childName=" Test\u3000  CHILD ", math=False)
        self.assertEqual(repeat.json, {
            "success": True, "duplicate": True, "emailSent": False, "teamNotified": False,
        })
        self.assertEqual(self.batch.call_count, 1)
        self.assertEqual(self.delivery.call_count, 2)
        for change in ({"childName": "Sibling"}, {"date": "2027-01-17"}, {"slot": "10:00"}):
            self.assertFalse(self.post(**change).json["duplicate"])

    def test_parallel_first_submissions_preserve_staff_columns(self):
        self.lookup.side_effect = [{"sheets": []}, snapshot()]
        self.batch.return_value.execute.side_effect = [RuntimeError("Tab already created"), {}]
        self.headers.return_value = {"values": [HEADERS + ["Staff notes"]]}
        self.assertEqual(self.post().status_code, 200)
        self.assertEqual(self.batch.call_count, 2)
        self.assertEqual([list(r) for r in self.requests()], [["addNamedRange"], ["appendCells"]])

    def test_concurrent_writer_or_timeout_after_commit(self):
        # Simulate a collision after the initial metadata lookup. The response to
        # an ambiguous failure depends on who owns the saved reference.
        for owner in ("HC_RSVP_ours", "HC_RSVP_theirs"):
            self.delivery.reset_mock()
            self.lookup.side_effect = None
            self.lookup.return_value = snapshot()
            def ambiguous():
                marker = self.requests()[0]["addNamedRange"]["namedRange"]
                self.lookup.return_value = snapshot(marker | {"name": owner})
                raise TimeoutError()
            self.batch.return_value.execute.side_effect = ambiguous
            with patch("services.placement_sheet.secrets.token_hex", return_value="ours"):
                result = self.post()
            self.assertEqual(result.json["duplicate"], owner == "HC_RSVP_theirs")
            self.assertEqual(self.delivery.call_count, 2 if owner == "HC_RSVP_ours" else 0)

    def test_staging_destination_checked_before_first_write(self):
        with patch.dict(os.environ, {
            "APP_ENV": "staging", "STAGING_EMAIL_ENABLED": "true",
            "STAGING_TEST_EMAIL": "safe@example.org", "STAGING_TEST_SHEET_ID": "trial", "SHEET_ID": "trial",
        }):
            with self.assertLogs("api", "WARNING") as captured:
                result = self.post()
            self.assertEqual((result.status_code, result.json["code"]), (403, "placement_test_email"))
            self.assertNotIn("example.org", str(captured.output) + result.text)
            with patch.dict(os.environ, {"STAGING_TEST_EMAIL": ""}), self.assertLogs("api", "ERROR"):
                result = self.post()
                self.assertEqual((result.status_code, result.json["code"]), (503, "placement_unavailable"))
            self.provider.assert_not_called()
            self.assertEqual(self.post(email="safe@example.org").status_code, 200)
            for call in self.delivery.call_args_list:
                self.assertEqual(call.args[0]["to"], ["safe@example.org"])

    def test_temporary_read_outage_retries_once_for_kindergarten(self):
        self.lookup.side_effect = [ConnectionError(), snapshot()]
        result = self.post(date="2027-01-17", grade="Kindergarten", mathGrade="Kindergarten")
        self.assertEqual(result.status_code, 200)
        self.assertEqual(self.row()[9], "Kindergarten")
        self.assertEqual(self.row()[14], "Kindergarten")
        self.sleep.assert_called_once()
        self.assertEqual(self.batch.call_count, 1)
        self.assertEqual(self.delivery.call_count, 2)

    def test_one_retry_preserves_same_reference_and_prevents_duplicate_mail(self):
        # The write committed, but both its response and the immediate check were lost.
        def lookup():
            if self.lookup.call_count == 1:
                return snapshot()
            if self.lookup.call_count == 2:
                raise TimeoutError()
            return snapshot(self.requests()[0]["addNamedRange"]["namedRange"])
        self.lookup.side_effect = lookup
        self.batch.return_value.execute.side_effect = TimeoutError()
        self.assertTrue(self.post().json["emailSent"])
        self.assertTrue(self.post().json["duplicate"])
        self.assertEqual(self.batch.call_count, 1)
        self.assertEqual(self.delivery.call_count, 2)

    def test_temporary_write_failure_rechecks_before_retry(self):
        self.batch.return_value.execute.side_effect = [TimeoutError(), {}]
        self.assertTrue(self.post().json["emailSent"])
        self.assertEqual(self.batch.call_count, 2)
        self.assertEqual(self.batch.call_args_list[0], self.batch.call_args_list[1])
        self.assertEqual(self.delivery.call_count, 2)

    def test_failure_is_bounded_and_anonymous(self):
        self.headers.side_effect = TimeoutError("private family@example.org")
        with self.assertLogs("api", "ERROR") as captured:
            result = self.post()
        self.assertEqual((result.status_code, result.json["code"]), (503, "placement_busy"))
        self.assertEqual(self.headers.call_count, 2)
        self.assertIn("step=read_header", str(captured.output))
        self.assertNotIn("example.org", str(captured.output) + result.text)
        self.batch.assert_not_called()
        self.delivery.assert_not_called()

    def test_storage_failure_blocks_delivery_mail_failure_preserves_booking(self):
        self.headers.return_value = {"values": [["Staff notes"]]}
        with self.assertLogs("api", "ERROR") as captured:
            result = self.post()
        self.assertEqual((result.status_code, result.json["code"]), (503, "placement_storage"))
        self.assertIn("step=header_mismatch", str(captured.output))
        self.sleep.assert_not_called()
        self.batch.assert_not_called()
        self.headers.return_value = {"values": [HEADERS]}
        self.batch.return_value.execute.side_effect = RuntimeError("private provider details")
        with self.assertLogs("api", "ERROR") as captured:
            self.assertEqual(self.post().status_code, 503)
        self.assertNotIn("private provider details", str(captured.output))
        self.delivery.assert_not_called()
        self.batch.return_value.execute.side_effect = None
        self.delivery.side_effect = [RuntimeError("email failure"), {}, {}, RuntimeError("mail failure")]
        with self.assertLogs("api", "ERROR"):
            parent_failed, team_failed = self.post(), self.post(childName="Sibling")
        self.assertEqual(parent_failed.json, {
            "success": True, "duplicate": False, "emailSent": False, "teamNotified": True,
        })
        self.assertEqual(team_failed.json, {
            "success": True, "duplicate": False, "emailSent": True, "teamNotified": False,
        })
