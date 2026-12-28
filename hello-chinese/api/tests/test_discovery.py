"""Trial attribution only. Never contact parents or Google."""
import os
import unittest
from unittest.mock import patch

from googleapiclient.errors import HttpError
from httplib2 import Response

with patch.dict(os.environ, {"RESEND_API_KEY": "local-test"}):
    from api import app

from services import sheets_service as store
from services.discovery import SOURCES, discovery_fields

FAMILY = {"source": "family", "referrerName": "顾小明"}
CONTACT = {"parentName": "Test Parent", "email": "parent@example.org", "age": "7"}
UNDATED = {**CONTACT, "program": "online-group", "childName": "Student"}
DATED = {
    "type": "free-trial",
    "parent": {"name": "Test Parent", "email": CONTACT["email"], "phone": "2025550100"},
    "child": {"name": "Student", "age": "7", "grade": "Grade 2", "experience": "lt1"},
    "trialPreference": "Chinese Class Trial", "chinesePlacementConsent": False,
    "mathInterest": "No", "trialDate": "2027-01-24",
}

class DiscoveryTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        self.enterContext(patch.dict(os.environ, {"APP_ENV": "testing", "FRONTEND_URL": ""}))
        self.enterContext(patch("services.spring_registration.today_et", return_value="2026-12-27"))
        self.send = self.enterContext(patch("resend.Emails.send"))
        self.sheet = self.enterContext(patch.object(store, "_sheets")).return_value
        self.sheet.get.return_value.execute.return_value = {
            "sheets": [{"properties": {"title": store.FREE_TRIAL_TAB, "sheetId": 8}}],
        }
        self.values = self.sheet.values.return_value
        self.read = self.values.get.return_value.execute

    def test_strict_and_optional(self):
        self.assertEqual(discovery_fields({}), {})
        for value in (None, [], {}, {"source": []}, {"source": "family"}, FAMILY | {"amount": 30},
                      FAMILY | {"referrerName": "\u3000"}, FAMILY | {"referrerName": 5},
                      FAMILY | {"referrerName": "A" * 101}, FAMILY | {"referrerName": "A\nB"},
                      {"source": "none"}, {"source": "other"}, {"source": "school", "referrerName": "Test"}):
            with self.subTest(value=value), self.assertRaises(ValueError):
                discovery_fields({"discovery": value})
        for source in ("friend", "school", "search", "social", "wechat", "event", "unknown"):
            body = {"discovery": {"source": source}}
            self.assertEqual(discovery_fields(body), body)
        self.assertEqual(discovery_fields({"discovery": {"source": "other", "other": " Flyer "}})["discovery"]["other"], "Flyer")

    def test_trial_name_is_internal_and_invalid_sources_never_deliver(self):
        with patch("api.append_free_trial") as save:
            for path, body in (("/trial-email", DATED), ("/trial-interest-email", UNDATED)):
                invalid = body | {"discovery": FAMILY | {"credit": 30}}
                self.assertEqual(self.client.post(path, json=invalid).status_code, 400)
                save.assert_not_called()
                self.send.assert_not_called()
                form = body | {"discovery": FAMILY | {"referrerName": " 顾小明\u3000"}}
                response = self.client.post(path, json=form)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(save.call_args.args[0]["discovery"], FAMILY)
                self.assertNotIn(FAMILY["referrerName"], str([response.json, self.send.call_args_list]))
                self.send.reset_mock()
                save.reset_mock()

    def test_source_columns_for_both_trials_and_raw_strings(self):
        for path, body in [("/trial-email", DATED), ("/trial-interest-email", UNDATED)]:
            self.read.side_effect = [{"values": [store.FREE_TRIAL_HEADERS]}, {}]
            request = body | {"discovery": {"source": "family", "referrerName": "=FAKE()"}}
            response = self.client.post(path, json=request)
            self.assertTrue(response.json["sheetSaved"])
            update = self.values.update.call_args.kwargs
            self.assertEqual(update["body"]["values"], [store.DISCOVERY_HEADERS])
            write = self.values.append.call_args.kwargs
            self.assertEqual(write["valueInputOption"], "RAW")
            row = write["body"]["values"][0]
            self.assertEqual(row[14:], [SOURCES["family"], "=FAKE()", ""])
            if body is UNDATED:
                self.assertEqual(row[11:14], ["", "", ""])
            self.assertNotIn("=FAKE()", str(self.send.call_args_list))
            self.assertNotIn("=FAKE()", str(response.json))
            self.values.batchGet.assert_not_called()

    def test_ready_sheet_needs_one_header_read_and_one_append_per_request(self):
        self.read.return_value = {"values": [store.FREE_TRIAL_HEADERS + store.DISCOVERY_HEADERS]}
        for path, body in [("/trial-email", DATED), ("/trial-interest-email", UNDATED)]:
            with self.subTest(path=path):
                self.sheet.reset_mock()
                result = self.client.post(path, json=body | {"discovery": FAMILY})
                self.assertTrue(result.json["sheetSaved"])
                self.sheet.get.assert_not_called()
                self.values.get.assert_called_once_with(
                    spreadsheetId=store.SHEET_ID, range="'Free Trial Requests'!A1:Q1",
                    valueRenderOption="FORMULA",
                )
                self.read.assert_called_once()
                self.values.update.assert_not_called()
                self.values.append.return_value.execute.assert_called_once()
                write = self.values.append.call_args.kwargs
                self.assertEqual(write["range"], "'Free Trial Requests'!A:Q")
                self.assertEqual(write["body"]["values"][0][14:], [SOURCES["family"], FAMILY["referrerName"], ""])

    def test_missing_tab_is_created_before_rechecking_headers(self):
        self.sheet.get.return_value.execute.return_value = {"sheets": []}
        self.read.side_effect = [HttpError(Response({"status": 400}), b"Unable to parse range"), {}, {}, {}]
        r = self.client.post("/trial-interest-email", json=UNDATED | {"discovery": FAMILY})
        self.assertTrue(r.json["sheetSaved"])
        self.sheet.batchUpdate.assert_called_once()
        self.assertEqual([call.kwargs["range"] for call in self.values.update.call_args_list],
                         ["'Free Trial Requests'!A1:N1", "'Free Trial Requests'!O1:Q1"])
        self.values.append.return_value.execute.assert_called_once()

    def test_append_error_never_repeats_writes(self):
        self.read.return_value = {"values": [store.FREE_TRIAL_HEADERS + store.DISCOVERY_HEADERS]}
        self.values.append.return_value.execute.side_effect = HttpError(Response({"status": 400}), b"append failed")
        with self.assertLogs(app.logger, level="ERROR"):
            r = self.client.post("/trial-email", json=DATED | {"discovery": FAMILY})
        self.assertFalse(r.json["sheetSaved"])
        self.sheet.get.assert_not_called()
        self.values.append.return_value.execute.assert_called_once()
        self.send.assert_called_once()

    def test_read_error_is_not_treated_as_an_empty_sheet(self):
        self.read.side_effect = HttpError(Response({"status": 403}), b"forbidden")
        with self.assertLogs(app.logger, level="ERROR"):
            r = self.client.post("/trial-email", json=DATED | {"discovery": FAMILY})
        self.assertFalse(r.json["sheetSaved"])
        self.read.assert_called_once()
        self.sheet.get.assert_not_called()
        self.sheet.batchUpdate.assert_not_called()
        self.values.update.assert_not_called()
        self.values.append.assert_not_called()

    def test_legacy_headers_with_staff_data_after_gap(self):
        self.read.side_effect = [{"values": [store.LEGACY_TRIAL_HEADERS + ["", "", "", "Staff"]]}, {}]
        r = self.client.post("/trial-email", json=DATED | {"discovery": FAMILY})
        self.assertTrue(r.json["sheetSaved"])
        self.assertEqual(self.values.get.call_args.kwargs["range"], "'Free Trial Requests'!L2:N")
        self.values.update.assert_called_once()
        self.assertEqual(self.values.update.call_args.kwargs["range"], "'Free Trial Requests'!L1:N1")
        self.assertEqual(self.values.append.call_args.kwargs["range"], "'Free Trial Requests'!A:N")

    def test_dont_overwrite_staff_columns(self):
        for reads in ([{"values": [store.FREE_TRIAL_HEADERS + ["Manual tracking"]]}],
                      [{"values": [store.FREE_TRIAL_HEADERS]}, {"values": [["=STAFF()"]]}]):
            self.read.side_effect = reads
            r = self.client.post("/trial-email", json=DATED | {"discovery": FAMILY})
            self.assertTrue(r.json["sheetSaved"])
            self.values.update.assert_not_called()
            row = self.values.append.call_args.kwargs["body"]["values"][0]
            self.assertEqual(len(row), 14)
            self.assertIn("顾小明", row[10])
            self.assertNotIn("顾小明", str(self.send.call_args_list))

    def test_other_sources_do_not_record_referrers(self):
        self.read.return_value = {"values": [store.FREE_TRIAL_HEADERS + store.DISCOVERY_HEADERS]}
        r = self.client.post("/trial-interest-email",
                             json=UNDATED | {"discovery": {"source": "other", "other": "Neighborhood flyer"}})
        self.assertTrue(r.json["sheetSaved"])
        self.values.update.assert_not_called()
        row = self.values.append.call_args.kwargs["body"]["values"][0]
        self.assertEqual(row[14:], ["Other", "", "Neighborhood flyer"])
