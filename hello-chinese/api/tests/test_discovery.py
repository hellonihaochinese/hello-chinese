"""Trial attribution only. Never contact parents or Google."""
import os
import unittest
from unittest.mock import patch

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
            self.read.side_effect = [{"values": [store.FREE_TRIAL_HEADERS]}, {}, {}]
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

    def test_dont_overwrite_staff_columns(self):
        self.read.side_effect = [{"values": [store.FREE_TRIAL_HEADERS]}, {"values": [["Manual tracking"]]}]
        r = self.client.post("/trial-email", json=DATED | {"discovery": FAMILY})
        self.assertTrue(r.json["sheetSaved"])
        self.values.update.assert_not_called()
        row = self.values.append.call_args.kwargs["body"]["values"][0]
        self.assertEqual(len(row), 14)
        self.assertIn("顾小明", row[10])
        self.assertNotIn("顾小明", str(self.send.call_args_list))

    def test_other_sources_do_not_record_referrers(self):
        self.read.side_effect = [{"values": [store.FREE_TRIAL_HEADERS]}, {"values": [store.DISCOVERY_HEADERS]}]
        r = self.client.post("/trial-interest-email",
                             json=UNDATED | {"discovery": {"source": "other", "other": "Neighborhood flyer"}})
        self.assertTrue(r.json["sheetSaved"])
        self.values.update.assert_not_called()
        row = self.values.append.call_args.kwargs["body"]["values"][0]
        self.assertEqual(row[14:], ["Other", "", "Neighborhood flyer"])
