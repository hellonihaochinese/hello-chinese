"""A trial source must never trigger a lookup, discount or note on an enrollment."""
import os
import unittest
from unittest.mock import patch
from uuid import uuid4

with patch.dict(os.environ, {"RESEND_API_KEY": "local-test"}):
    from api import app

from services import campus_application, personalized_application, sheets_service as store
from test_sunday_registration import form

STALE = {"discovery": {"source": "family", "referrerName": "Referrer Test", "credit": 30}}


class TrialIsolation(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        self.enterContext(patch.dict(os.environ, {"APP_ENV": "testing", "FRONTEND_URL": ""}))
        self.enterContext(patch("services.spring_registration.today_et", return_value="2026-12-27"))
        self.enterContext(patch("services.email_service.NOTIFY", "team@example.org"))
        self.send = self.enterContext(patch("resend.Emails.send"))
        self.sheet = self.enterContext(patch.object(store, "_sheets")).return_value
        self.book = {"sheets": [{"properties": {"title": t, "sheetId": i}} for i, t in enumerate(
            [store.SUNDAY_TAB, store.EVENT_TAB, store.FREE_TRIAL_TAB,
             campus_application.TAB, personalized_application.TAB])], "namedRanges": []}
        self.sheet.get.return_value.execute.return_value = self.book
        self.values = self.sheet.values.return_value

    def assert_isolated(self):
        self.values.batchGet.assert_not_called()
        for call in self.values.get.call_args_list:
            self.assertNotIn(store.FREE_TRIAL_TAB, call.kwargs["range"])
        self.assertNotIn("Referrer Test", str(self.sheet.mock_calls) + str(self.send.call_args_list))
        self.assertNotIn("Referral review", str(self.sheet.batchUpdate.call_args_list))

    def test_sunday_ignores_discovery_for_whole_household_and_retries(self):
        self.values.get.return_value.execute.return_value = {"values": [store.SUNDAY_HEADERS]}
        body = form()
        path = "/sunday-registration-email"
        self.assertTrue(self.client.post(path, json=body | STALE).json["emailSent"])
        requests = self.sheet.batchUpdate.call_args.kwargs["body"]["requests"]
        self.assertEqual(len(requests), 3)
        rows = requests[0]["appendCells"]["rows"]
        self.assertEqual(len(rows), 2)
        for item in rows:
            row = [next(iter(c["userEnteredValue"].values())) for c in item["values"]]
            self.assertEqual(len(row), len(store.SUNDAY_HEADERS))
            self.assertEqual(row[store.SUNDAY_HEADERS.index("Household Total")], body["householdTotal"])
            self.assertEqual(row[store.SUNDAY_HEADERS.index("Parent Notes")], "")
        self.book["namedRanges"].append(requests[-1]["addNamedRange"]["namedRange"])
        self.assertTrue(self.client.post(path, json=body).json["duplicate"])
        self.sheet.batchUpdate.assert_called_once()
        self.assertEqual(self.client.post(path, json=body | STALE | {
            "householdTotal": body["householdTotal"] - 30,
        }).status_code, 400)
        self.assert_isolated()

    def test_applications_do_not_consult_trials_or_fill_follow_up(self):
        for service, path, fields in (
            (personalized_application, "/personalized-application",
             {"course": "group", "plan": "package", "payment": "full", "day": "tuesday", "age": 7}),
            (campus_application, "/campus-application", {"campus": "georgetown", "age": 7}),
            (campus_application, "/campus-application", {"campus": "silver-spring", "ageMonths": 12}),
        ):
            body = {"parentName": "Test Parent", "email": "parent@example.org", "studentName": "Student",
                    "lang": "en", "requestId": str(uuid4()), **fields}
            headers = [*service.HEADERS, "Staff notes", "Follow-up"]
            self.values.get.return_value.execute.return_value = {"values": [headers]}
            self.assertEqual(self.client.post(path, json=body).json, {"success": True})
            requests = self.sheet.batchUpdate.call_args.kwargs["body"]["requests"]
            self.assertEqual(len(requests), 2)
            row = requests[-1]["appendCells"]["rows"][0]["values"]
            self.assertEqual(len(row), len(service.HEADERS))
            if service is personalized_application:
                self.assertEqual(row[headers.index("Tuition (USD)")]["userEnteredValue"], {"numberValue": 350})
            self.book["namedRanges"].append(requests[0]["addNamedRange"]["namedRange"])
            self.assertEqual(self.client.post(path, json=body | STALE).json, {"success": True})
            self.sheet.batchUpdate.assert_called_once()
            self.assertEqual(self.send.call_count, 2)
            self.assert_isolated()
            self.send.reset_mock()
            self.sheet.reset_mock()
